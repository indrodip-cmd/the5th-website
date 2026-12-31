import crypto from 'crypto'
import { gravityVerdict } from '@/lib/gravity-qualify'

/* Meta Conversions API for the Gravity funnel (pixel 1232038699341968).

   Server-side only. The access token is read from META_CAPI_TOKEN and is never
   sent to the browser, logged or stored. Without the token every call is a
   no-op, so the site keeps working while it is being set up.

   Each browser event on the Gravity pages carries an event ID, and the server
   sends the same event here with the same ID, so Meta counts it once.
   Email, phone, name, country and the visitor id only leave this server as
   SHA-256 hashes, which is the form Meta requires for matching.

   META_TEST_EVENT_CODE (from Events Manager > Test events) routes events to the
   Test events tab. It is read only on Vercel Preview deployments (VERCEL_ENV
   "preview"), so it can never hide live conversions.

   The pixel id is fixed here and in public/gravity/track-gravity.js, on purpose:
   no setting can point the server at a different pixel from the browser. */

export const GRAVITY_PIXEL_ID = '1232038699341968'
const GRAPH_VERSION = 'v24.0'

// Contact is not used: no Gravity page has an email, phone or chat link to click.
export type CapiEventName = 'PageView' | 'ViewContent' | 'Lead' | 'CompleteRegistration' | 'Schedule' | 'Purchase'

export interface CapiUser {
  email?: string
  phone?: string // E.164, e.g. +15551234567
  firstName?: string
  lastName?: string
  externalId?: string
  country?: string // ISO 3166-1 alpha-2
  ip?: string
  ua?: string
  fbp?: string
  fbc?: string
}

export interface CapiEvent {
  name: CapiEventName
  id: string
  url?: string
  time?: number // unix seconds
  source?: 'website' | 'system_generated'
  user: CapiUser
  custom?: Record<string, unknown>
}

export interface BrowserMeta { fbp?: string; fbc?: string; url?: string; gpc?: boolean; ids?: Record<string, string> }

export const capiConfigured = () => Boolean(process.env.META_CAPI_TOKEN)

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex')
const clean = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/* Meta's normalisation rules: lower case, no spaces; phone is digits only with country code. */
export function hashUser(u: CapiUser): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const em = clean(u.email).toLowerCase()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) out.em = [sha(em)]
  const ph = clean(u.phone).replace(/\D/g, '')
  if (ph.length >= 8 && ph.length <= 15) out.ph = [sha(ph)]
  const fn = clean(u.firstName).toLowerCase().replace(/[^\p{L}]/gu, '')
  if (fn) out.fn = [sha(fn)]
  const ln = clean(u.lastName).toLowerCase().replace(/[^\p{L}]/gu, '')
  if (ln) out.ln = [sha(ln)]
  const ex = clean(u.externalId)
  if (ex) out.external_id = [sha(ex)]
  const ct = clean(u.country).toLowerCase()
  if (/^[a-z]{2}$/.test(ct)) out.country = [sha(ct)]
  const ip = clean(u.ip, 64)
  if (ip && ip !== 'unknown') out.client_ip_address = ip
  const ua = clean(u.ua, 500)
  if (ua) out.client_user_agent = ua
  if (validFbp(u.fbp)) out.fbp = u.fbp
  if (validFbc(u.fbc)) out.fbc = u.fbc
  return out
}

export const validFbp = (v: unknown): v is string => typeof v === 'string' && /^fb\.\d\.\d{10,13}\.\d{1,25}$/.test(v)
export const validFbc = (v: unknown): v is string => typeof v === 'string' && v.length <= 600 && /^fb\.\d\.\d{10,13}\.[\w-]+$/.test(v)
export const validEventId = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9._-]{6,100}$/.test(v)

export function splitName(name: string | null | undefined): { firstName?: string; lastName?: string } {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return {}
  return { firstName: parts[0], lastName: parts.length > 1 ? parts[parts.length - 1] : undefined }
}

/* What the browser sends with a Gravity event, checked. Never trusted for anything but matching. */
export function readBrowserMeta(v: unknown): BrowserMeta | null {
  if (!v || typeof v !== 'object') return null
  const m = v as Record<string, unknown>
  const ids: Record<string, string> = {}
  if (m.ids && typeof m.ids === 'object') for (const [k, id] of Object.entries(m.ids as Record<string, unknown>)) if (/^[a-z]{2,10}$/.test(k) && validEventId(id)) ids[k] = id
  const url = clean(m.url, 1000)
  return {
    fbp: validFbp(m.fbp) ? m.fbp : undefined,
    fbc: validFbc(m.fbc) ? m.fbc : undefined,
    url: /^https:\/\//.test(url) ? url : undefined,
    gpc: m.gpc === true,
    ids,
  }
}

/* The request context Meta uses for matching. Works with any Request (route handlers). */
export function requestContext(req: Request): Pick<CapiUser, 'ip' | 'ua' | 'country'> {
  const xff = req.headers.get('x-forwarded-for') || ''
  return {
    ip: (xff.split(',')[0] || req.headers.get('x-real-ip') || '').trim() || undefined,
    ua: req.headers.get('user-agent') || undefined,
    country: req.headers.get('x-vercel-ip-country') || undefined,
  }
}

export function buildPayload(events: CapiEvent[], testCode?: string): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000)
  const data = events.map((e) => {
    const row: Record<string, unknown> = {
      event_name: e.name,
      event_time: e.time && e.time > now - 7 * 86400 && e.time <= now + 60 ? Math.floor(e.time) : now,
      event_id: e.id,
      action_source: e.source || 'website',
      user_data: hashUser(e.user),
    }
    if (e.url) row.event_source_url = e.url
    if (e.custom && Object.keys(e.custom).length) row.custom_data = e.custom
    return row
  })
  return testCode ? { data, test_event_code: testCode } : { data }
}

/* Sends events to Meta. Never throws; returns what happened so callers can log it. */
export async function sendCapi(events: CapiEvent[], opts: { timeoutMs?: number } = {}): Promise<{ ok: boolean; status?: number; skipped?: string; error?: string }> {
  const token = process.env.META_CAPI_TOKEN
  if (!token) return { ok: false, skipped: 'no_token' }
  // Website events without a browser cannot be matched and Meta rejects them.
  const usable = events.filter((e) => validEventId(e.id) && (e.source === 'system_generated' || e.user.ua))
  if (!usable.length) return { ok: false, skipped: 'nothing_to_send' }
  const testCode = process.env.VERCEL_ENV === 'preview' ? process.env.META_TEST_EVENT_CODE || undefined : undefined
  const body = { ...buildPayload(usable, testCode), access_token: token }
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 4000)
  try {
    const r = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${GRAVITY_PIXEL_ID}/events`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal,
    })
    if (!r.ok) {
      // Meta's error text never contains the token; keep it short.
      const text = (await r.text().catch(() => '')).slice(0, 300)
      console.error('meta capi rejected', r.status, usable.map((e) => e.name).join(','), text)
      return { ok: false, status: r.status, error: text }
    }
    return { ok: true, status: r.status }
  } catch (e) {
    console.error('meta capi failed', usable.map((x) => x.name).join(','), String(e).slice(0, 200))
    return { ok: false, error: String(e).slice(0, 200) }
  } finally {
    clearTimeout(timer)
  }
}

/* Lead is the event the ads optimise on, so the server checks the answers itself before sending it.
   GRAVITY_STOP is for applications from the form before the $5K version. The new form has its own
   rules in lib/gravity-qualify.ts. */
const GRAVITY_STOP: Record<string, string[]> = {
  'Paying clients': ['No, nobody has paid me yet'],
  'Business income each month': ['Nothing yet', 'Less than $1,000', '$1,000 to $1,999'],
  Ready: ['No, not yet'],
  Invest: ['No, I will not invest right now'],
}
export function gravityQualifies(message: string): boolean {
  if (!/\| Result: qualified for a call\s*$/.test(message)) return false
  const got: Record<string, string> = {}
  for (const part of message.split(' | ')) {
    const at = part.indexOf(': ')
    if (at > 0) got[part.slice(0, at).trim()] = part.slice(at + 2).trim()
  }
  if (got['Stage']) return gravityVerdict(got).result === 'qualified'
  return Object.entries(GRAVITY_STOP).every(([q, stop]) => Boolean(got[q]) && !stop.includes(got[q]))
}
