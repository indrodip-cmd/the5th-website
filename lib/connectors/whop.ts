/* Whop connector — first payment provider in the integration platform.
   Credential-gated (WHOP_API_KEY + WHOP_BUSINESS_ID + WHOP_WEBHOOK_SECRET);
   dormant + "not connected" until set. Normalizes into revenue_events /
   revenue_balances so the dashboard never talks to Whop directly.

   Webhooks use Svix (secret starts with whsec_): signed content is
   `${svix-id}.${svix-timestamp}.${rawBody}`, key = base64-decode(secret after
   whsec_), signature = base64 HMAC-SHA256 (space-delimited `v1,<sig>` list). */
import crypto from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'
import { recordRevenueEvent, type RevenueEvent } from '@/lib/revenue'
import { resolveOrCreateContact } from '@/lib/crm'

type Row = Record<string, unknown>

const BASE = 'https://api.whop.com'

export function whopConfigured(): boolean {
  return !!(process.env.WHOP_API_KEY && process.env.WHOP_BUSINESS_ID)
}

async function whopApi(path: string): Promise<Record<string, unknown> | null> {
  if (!process.env.WHOP_API_KEY) return null
  try {
    const r = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${process.env.WHOP_API_KEY}` }, cache: 'no-store' })
    if (!r.ok) { console.error('whop api', path, r.status); return null }
    return await r.json()
  } catch (e) { console.error('whop api error', e); return null }
}

function num(v: unknown): number { const n = Number(v); return Number.isFinite(n) ? n : 0 }

/* Whop's v1 webhooks send money as an object ({ amount: "50.00", currency: "usd" }); older
   payloads and the REST API send a plain number. This reads both. */
export function whopMoney(v: unknown): { amount: number; currency?: string } {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return { amount: num(o.amount), currency: typeof o.currency === 'string' ? o.currency.toUpperCase() : undefined }
  }
  return { amount: num(v) }
}

/* The buyer's email: v1 webhooks put it in customer_email; older ones in user.email or email. */
export function whopEmail(d: Record<string, unknown>): string {
  const user = (d.user as Record<string, unknown>) || {}
  return String(user.email || d.customer_email || d.email || '').trim().toLowerCase()
}

/* The product's title: older payloads have product.title, v1 has line_items[].product_title. */
function whopProductTitle(d: Record<string, unknown>): string {
  const li = Array.isArray(d.line_items) ? (d.line_items[0] as Record<string, unknown> | undefined) : undefined
  return String((d.product as Record<string, unknown>)?.title || li?.product_title || (typeof d.product === 'string' ? d.product : '') || 'Whop')
}

/* Balances — GET /api/v1/ledger_accounts/{business_id} → one snapshot per currency. */
export async function whopSyncBalances(): Promise<{ records: number; log: string[] }> {
  if (!whopConfigured()) return { records: 0, log: ['whop not configured'] }
  const data = await whopApi(`/api/v1/ledger_accounts/${process.env.WHOP_BUSINESS_ID}`)
  if (!data) return { records: 0, log: ['whop ledger fetch failed'] }
  const balances = (data.balances as Array<Record<string, unknown>>) || []
  const db = getSupabaseAdmin()
  let records = 0
  for (const b of balances) {
    await db.from('revenue_balances').insert({
      provider: 'whop',
      available: num(b.balance),
      pending: num(b.pending_balance),
      reserve: num(b.reserve_balance),
      currency: String(b.currency || 'usd').toUpperCase(),
    })
    records++
  }
  // Treasury: a USD-normalized combined total across everything (if present).
  const treasury = data.treasury_balance as Record<string, unknown> | undefined
  if (treasury && treasury.balance_usd != null) {
    await db.from('revenue_balances').insert({ provider: 'whop', available: num(treasury.balance_usd), pending: 0, reserve: 0, currency: 'TREASURY' })
    records++
  }
  const usd = balances.find((b) => String(b.currency).toLowerCase() === 'usd')
  return { records, log: [`whop balances synced (${balances.length} currencies)${usd ? ` · USD available ${num(usd.balance)}` : ''}`] }
}

// ── Products ──
export async function whopSyncProducts(maxPages = 20): Promise<{ records: number; log: string[] }> {
  if (!whopConfigured()) return { records: 0, log: ['whop not configured'] }
  const db = getSupabaseAdmin()
  let after: string | null = null, records = 0
  for (let i = 0; i < maxPages; i++) {
    const data = await whopApi(`/api/v1/products?company_id=${process.env.WHOP_BUSINESS_ID}&first=100${after ? `&after=${encodeURIComponent(after)}` : ''}`)
    if (!data) break
    const list = ((data.data as Row[]) || (data.products as Row[]) || []) as Row[]
    for (const p of list) {
      await db.from('whop_products').upsert({
        id: String(p.id), title: (p.title as string) || null, description: (p.description as string) || null,
        headline: (p.headline as string) || null, custom_cta: (p.custom_cta as string) || null,
        gallery_images: (p.gallery_images as unknown[]) || [],
        global_affiliate_percentage: p.global_affiliate_percentage != null ? num(p.global_affiliate_percentage) : null,
        member_affiliate_percentage: p.member_affiliate_percentage != null ? num(p.member_affiliate_percentage) : null,
        product_created_at: whopDate(p.created_at), product_updated_at: whopDate(p.updated_at),
        raw: p, synced_at: new Date().toISOString(),
      }, { onConflict: 'id' })
      records++
    }
    const pi = (data.page_info as Row) || {}
    after = (pi.end_cursor as string) || null
    if (!after || !pi.has_next_page || list.length === 0) break
  }
  return { records, log: [`whop products synced: ${records}`] }
}

// ── Members ──
function deriveMemberStatus(status: string, mra: string): string {
  if (mra === 'past_due') return 'Past Due'
  if (mra === 'canceling') return 'Canceling'
  if (mra === 'churned' || status === 'left') return 'Churned'
  if (status === 'joined' && ['paid_subscriber', 'renewing', 'trialing'].includes(mra)) return 'Active'
  return 'Other'
}

function mapMember(m: Row): Row {
  const u = (m.user as Row) || {}
  const status = String(m.status || ''), mra = String(m.most_recent_action || '')
  return {
    id: String(m.id), user_id: (u.id as string) || (m.user_id as string) || null,
    email: (String(u.email || '') || '').toLowerCase() || null, name: (u.name as string) || null, username: (u.username as string) || null,
    phone: (m.phone as string) || (u.phone as string) || null, status, access_level: (m.access_level as string) || null,
    most_recent_action: mra, derived_status: deriveMemberStatus(status, mra),
    usd_total_spent: num(m.usd_total_spent), company_token_balance: m.company_token_balance != null ? num(m.company_token_balance) : null,
    joined_at: whopDate(m.joined_at), member_created_at: whopDate(m.created_at), raw: m,
  }
}

/* Bulk members sync — fast so it never times out: upsert all member rows, then
   link the ones whose email already matches a CRM contact and push LTV onto it.
   (Per-member contact CREATION happens lazily via the webhook, not in bulk.) */
export async function whopSyncMembers(maxPages = 60): Promise<{ records: number; log: string[] }> {
  if (!whopConfigured()) return { records: 0, log: ['whop not configured'] }
  const db = getSupabaseAdmin()
  let after: string | null = null, records = 0
  for (let i = 0; i < maxPages; i++) {
    const data = await whopApi(`/api/v1/members?company_id=${process.env.WHOP_BUSINESS_ID}&first=100${after ? `&after=${encodeURIComponent(after)}` : ''}`)
    if (!data) break
    const list = ((data.data as Row[]) || (data.members as Row[]) || []) as Row[]
    const rows = list.map(mapMember)
    if (rows.length) {
      await db.from('whop_members').upsert(rows.map((r) => ({ ...r, synced_at: new Date().toISOString() })), { onConflict: 'id' })
      records += rows.length
      // Link existing contacts + set LTV (one lookup per page).
      const emails = rows.map((r) => r.email as string).filter(Boolean)
      if (emails.length) {
        const { data: contacts } = await db.from('crm_contacts').select('id,email').in('email', emails)
        const byEmail = new Map((contacts || []).map((c) => [c.email as string, c.id as string]))
        for (const r of rows) {
          const cid = r.email ? byEmail.get(r.email as string) : null
          if (cid) {
            await db.from('whop_members').update({ contact_id: cid }).eq('id', r.id as string)
            await db.from('crm_contacts').update({ ltv: r.usd_total_spent }).eq('id', cid)
          }
        }
      }
    }
    const pi = (data.page_info as Row) || {}
    after = (pi.end_cursor as string) || null
    if (!after || !pi.has_next_page || list.length === 0) break
  }
  return { records, log: [`whop members synced: ${records}`] }
}

/* Re-fetch a single member (after a webhook). Creates the CRM contact if needed
   and sets its LTV — affordable since it's one member at a time. */
export async function whopRefreshMember(userId: string): Promise<void> {
  if (!whopConfigured() || !userId) return
  const data = await whopApi(`/api/v1/members?company_id=${process.env.WHOP_BUSINESS_ID}&user_ids[]=${encodeURIComponent(userId)}&first=1`)
  const list = ((data?.data as Row[]) || (data?.members as Row[]) || []) as Row[]
  if (!list[0]) return
  const row = mapMember(list[0])
  const db = getSupabaseAdmin()
  let contactId: string | null = null
  if (row.email) {
    const contact = await resolveOrCreateContact({ email: row.email, name: row.name, phone: row.phone }, { source: 'whop' })
    contactId = (contact?.id as string) || null
    if (contactId) await db.from('crm_contacts').update({ ltv: row.usd_total_spent, lifecycle_stage: row.derived_status === 'Active' ? 'customer' : (contact?.lifecycle_stage as string) || 'lead' }).eq('id', contactId)
  }
  await db.from('whop_members').upsert({ ...row, contact_id: contactId, synced_at: new Date().toISOString() }, { onConflict: 'id' })
}

/* Live server-side member search (query param searches name/username/email). */
export async function whopSearchMembers(query: string): Promise<Row[]> {
  if (!whopConfigured()) return []
  const data = await whopApi(`/api/v1/members?company_id=${process.env.WHOP_BUSINESS_ID}&query=${encodeURIComponent(query)}&first=25`)
  const list = ((data?.data as Row[]) || (data?.members as Row[]) || []) as Row[]
  return list.map(mapMember)
}

/* One-time historical seed — cursor-paginate GET /api/v1/payments. */
export async function whopBackfillPayments(maxPages = 30): Promise<{ imported: number; pages: number; log: string[] }> {
  if (!whopConfigured()) return { imported: 0, pages: 0, log: ['whop not configured'] }
  let after: string | null = null
  let imported = 0
  let pages = 0
  for (let i = 0; i < maxPages; i++) {
    const q = `/api/v1/payments?company_id=${process.env.WHOP_BUSINESS_ID}&first=100${after ? `&after=${encodeURIComponent(after)}` : ''}`
    const data = await whopApi(q)
    if (!data) break
    pages++
    const list = ((data.data as Array<Record<string, unknown>>) || (data.payments as Array<Record<string, unknown>>) || []) as Array<Record<string, unknown>>
    for (const p of list) {
      const evt = paymentToRevenue(p)
      if (evt) { const r = await recordRevenueEvent(evt); if (r.ok && !r.duplicate) imported++ }
    }
    const pageInfo = (data.page_info as Record<string, unknown>) || {}
    const hasNext = !!pageInfo.has_next_page
    after = (pageInfo.end_cursor as string) || null
    if (!after || !hasNext || list.length === 0) break
  }
  return { imported, pages, log: [`whop backfill: imported ${imported} payments across ${pages} pages`] }
}

/* Map a Whop payment object → a canonical sale RevenueEvent (settled only). */
const NON_SALE_STATUS = ['failed', 'refunded', 'disputed', 'voided', 'canceled', 'cancelled', 'pending', 'open', 'draft', 'incomplete', 'processing']
function paymentToRevenue(p: Record<string, unknown>): RevenueEvent | null {
  // Accept any settled payment with a positive amount; only skip clearly
  // non-sale statuses (Whop status vocab varies, so allow-list is too brittle).
  const status = String(p.status || '').toLowerCase()
  if (NON_SALE_STATUS.includes(status)) return null
  const user = (p.user as Record<string, unknown>) || {}
  const usd = whopMoney(p.usd_total).amount
  const total = whopMoney(p.total)
  const amount = usd || total.amount
  if (amount <= 0) return null
  return {
    provider: 'whop',
    external_id: String(p.id || ''),
    type: 'sale',
    email: whopEmail(p) || undefined,
    product: whopProductTitle(p) === 'Whop' ? 'Whop purchase' : whopProductTitle(p),
    amount,
    currency: usd ? 'USD' : (total.currency || String(p.currency || 'usd').toUpperCase()),
    occurred_at: whopDate(p.paid_at || p.created_at),
    meta: { plan: (p.plan as Record<string, unknown>)?.id, membership: (p.membership as Record<string, unknown>)?.id, name: user.name },
  }
}

function whopDate(v: unknown): string | undefined {
  if (v == null) return undefined
  if (typeof v === 'string' && v.includes('-')) return v // ISO
  const n = num(v)
  if (!n) return undefined
  return new Date(n < 1e12 ? n * 1000 : n).toISOString() // unix (s or ms)
}

// ── Svix webhook verification ──
export interface SvixHeaders { id: string | null; timestamp: string | null; signature: string | null }

export function verifyWhopWebhook(raw: string, h: SvixHeaders): boolean {
  const secret = process.env.WHOP_WEBHOOK_SECRET
  if (!secret || !h.id || !h.timestamp || !h.signature) return false
  const tsSec = Number(h.timestamp)
  if (Number.isFinite(tsSec) && Math.abs(Date.now() / 1000 - tsSec) > 300) return false // replay guard
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const signedContent = `${h.id}.${h.timestamp}.${raw}`
  const expected = crypto.createHmac('sha256', key).update(signedContent).digest('base64')
  const provided = h.signature.split(' ').map((s) => (s.includes(',') ? s.split(',')[1] : s))
  return provided.some((sig) => { try { return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) } catch { return false } })
}

function eqStr(a: string, b: string): boolean {
  try { const ab = Buffer.from(a), bb = Buffer.from(b); return ab.length === bb.length && crypto.timingSafeEqual(ab, bb) } catch { return false }
}

/* Robust, scheme-agnostic Whop webhook verification. Whop has shipped two
   signing formats over time: legacy Svix (svix- or webhook- headers, whsec_
   secret, base64 HMAC of id.timestamp.body) and its own x-whop-signature
   (Stripe-style t=,v1= hex, or a bare hmac). Rather than guess, we try every
   realistic combination with the CONFIGURED secret and accept only a genuine
   HMAC match, so it is robust to Whop's format while remaining cryptographically
   secure (an attacker still cannot forge without the secret). Replay protection
   is handled by the caller's unique(external_id) dedup, so there is no brittle
   clock-skew guard. Returns which headers were present so failures diagnose. */
export function verifyWhopRequest(raw: string, headers: Headers): { ok: boolean; scheme: string | null; present: string[] } {
  const secret = process.env.WHOP_WEBHOOK_SECRET || ''
  const HDRS = ['svix-id', 'svix-timestamp', 'svix-signature', 'webhook-id', 'webhook-timestamp', 'webhook-signature', 'x-whop-signature', 'whop-signature']
  const present = HDRS.filter((h) => headers.get(h))
  if (!secret) return { ok: false, scheme: null, present }

  // Candidate keys: raw secret as utf8, and (for whsec_) its base64-decoded form.
  const stripped = secret.replace(/^whsec_/, '')
  const keys: Buffer[] = [Buffer.from(secret, 'utf8'), Buffer.from(stripped, 'utf8')]
  try { const d = Buffer.from(stripped, 'base64'); if (d.length) keys.push(d) } catch { /* ignore */ }
  const hmac = (k: Buffer, data: string, enc: 'hex' | 'base64') => crypto.createHmac('sha256', k).update(data).digest(enc)

  // ── Svix scheme ──
  const svId = headers.get('svix-id') || headers.get('webhook-id')
  const svTs = headers.get('svix-timestamp') || headers.get('webhook-timestamp')
  const svSig = headers.get('svix-signature') || headers.get('webhook-signature')
  if (svId && svTs && svSig) {
    const content = `${svId}.${svTs}.${raw}`
    const sigs = svSig.split(' ').map((s) => (s.includes(',') ? s.split(',')[1] : s)).filter(Boolean)
    for (const k of keys) { const exp = hmac(k, content, 'base64'); if (sigs.some((s) => eqStr(s, exp))) return { ok: true, scheme: 'svix', present } }
  }

  // ── Whop native x-whop-signature ──
  const wh = headers.get('x-whop-signature') || headers.get('whop-signature')
  if (wh) {
    const parts: Record<string, string> = {}
    for (const seg of wh.split(',')) { const i = seg.indexOf('='); if (i > 0) parts[seg.slice(0, i).trim()] = seg.slice(i + 1).trim() }
    const ts = parts['t']
    const provided = [parts['v1'], parts['sha256'], wh.replace(/^sha256=/, '').trim()].filter(Boolean) as string[]
    const contents = ts ? [`${ts}.${raw}`, raw] : [raw]
    for (const content of contents) for (const k of keys) {
      const hex = hmac(k, content, 'hex'), b64 = hmac(k, content, 'base64')
      if (provided.some((s) => eqStr(s, hex) || eqStr(s, b64))) return { ok: true, scheme: 'whop', present }
    }
  }
  return { ok: false, scheme: null, present }
}

/* Revenue-affecting events → RevenueEvent; other events return null and are
   handled (notify / subscriber count) by the webhook route. */
const REVENUE_MAP: Record<string, RevenueEvent['type']> = {
  'payment.succeeded': 'sale',
  'refund.created': 'refund',
  'refund.updated': 'refund',
  'membership.activated': 'membership_created',
  'membership.deactivated': 'membership_cancelled',
}
export function normalizeWhopEvent(body: Record<string, unknown>): RevenueEvent | null {
  const action = String(body.action || body.event || body.type || '')
  const type = REVENUE_MAP[action]
  if (!type) return null
  const d = (body.data as Record<string, unknown>) || {}
  const user = (d.user as Record<string, unknown>) || {}
  const usd = whopMoney(d.usd_total).amount
  const total = whopMoney(d.total)
  const amount = usd || total.amount
  return {
    provider: 'whop',
    external_id: String(d.id || (d.membership as Record<string, unknown>)?.id || d.membership_id || ''),
    type,
    email: whopEmail(d) || undefined,
    product: whopProductTitle(d),
    amount,
    currency: usd ? 'USD' : (total.currency || String(d.currency || 'usd').toUpperCase()),
    occurred_at: whopDate(d.paid_at || d.created_at),
    meta: { action, name: user.name, billing_reason: typeof d.billing_reason === 'string' ? d.billing_reason : undefined, plan_id: String((d.plan as Record<string, unknown>)?.id || d.plan_id || '') || undefined, checkout_meta: (d.metadata && typeof d.metadata === 'object') ? d.metadata : undefined },
  }
}
