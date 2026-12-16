/* Communication OS — provider adapters + registry. Every provider plugs into the
   same abstraction so the engine never hardcodes a vendor. Add a provider by
   implementing Provider + adding it to PROVIDERS — no engine changes. */
import crypto from 'crypto'
import { Resend } from 'resend'
import { getSecret, hasSecret } from '@/lib/comm/config'
import { sendTemplate, sendText, verifySignature as verifyMetaSignature, type WaTemplate } from '@/lib/whatsapp'

export interface SendInput { to: string; from: string; replyTo?: string; subject?: string; html?: string; text?: string; tags?: string[]; listUnsubscribe?: string; meta?: Record<string, unknown> }
export interface SendResult { ok: boolean; id?: string; error?: string }
export interface WebhookEvent { providerMessageId?: string; event: string; to?: string }
export interface Provider {
  slug: string; name: string; kind: 'email' | 'sms' | 'whatsapp'; capabilities: string[]
  isConfigured(): Promise<boolean>
  requiredSecrets: string[]
  send(i: SendInput): Promise<SendResult>
  verifyWebhook?(headers: Record<string, string>, raw: string, url?: string): boolean | Promise<boolean>
  parseWebhook?(body: unknown): WebhookEvent[]
}

// Normalize provider status events to our canonical message statuses.
const EVENT_MAP: Record<string, string> = {
  'email.sent': 'sent', 'email.delivered': 'delivered', 'email.delivery_delayed': 'sending',
  'email.opened': 'opened', 'email.clicked': 'clicked', 'email.bounced': 'bounced', 'email.complained': 'complained',
  delivered: 'delivered', opened: 'opened', click: 'clicked', clicked: 'clicked', hard_bounce: 'bounced', soft_bounce: 'bounced',
  spam: 'complained', unsubscribed: 'complained', request: 'sent',
  sent: 'sent', failed: 'failed', undelivered: 'failed', queued: 'queued',
}
export const canonicalEvent = (e: string) => EVENT_MAP[e] || e

// Extract the bare email from a "Name <email>" string.
function fromEmail(from: string): string { const m = /<([^>]+)>/.exec(from); return (m ? m[1] : from).trim() }
// Reasonable plain-text fallback from HTML (spam filters penalize HTML-only).
function htmlToText(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n').replace(/<br\s*\/?>(?!\n)/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim().slice(0, 20000)
}

// ── Resend (transactional email) ──
const resend: Provider = {
  slug: 'resend', name: 'Resend', kind: 'email', requiredSecrets: ['RESEND_API_KEY'],
  capabilities: ['transactional', 'templates', 'attachments', 'webhooks', 'scheduling', 'tracking', 'reply_to', 'tags'],
  isConfigured: () => hasSecret('RESEND_API_KEY'),
  async send(i) {
    try {
      const key = await getSecret('RESEND_API_KEY'); if (!key) return { ok: false, error: 'RESEND_API_KEY not set' }
      const client = new Resend(key)
      // Deliverability: always include a plain-text part + a List-Unsubscribe
      // header (Gmail/Yahoo weigh both heavily for inbox placement).
      const html = i.html || i.text || ''
      const text = i.text && i.text !== i.html ? i.text : htmlToText(html)
      const mailto = `mailto:${fromEmail(i.from)}?subject=unsubscribe`
      // RFC-8058 one-click unsubscribe (Gmail/Yahoo bulk requirement): https URL
      // first, plus List-Unsubscribe-Post so providers POST it directly.
      const headers: Record<string, string> = i.listUnsubscribe
        ? { 'List-Unsubscribe': `<${i.listUnsubscribe}>, <${mailto}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
        : { 'List-Unsubscribe': `<${mailto}>` }
      const r = await client.emails.send({
        from: i.from, to: i.to, subject: i.subject || '', html, text, replyTo: i.replyTo, headers,
        tags: (i.tags || []).map((t) => ({ name: 'tag', value: t })),
      })
      if (r.error) return { ok: false, error: r.error.message }
      return { ok: true, id: r.data?.id }
    } catch (e) { return { ok: false, error: String(e) } }
  },
  verifyWebhook(headers, raw) {
    const secret = process.env.RESEND_WEBHOOK_SECRET || ''
    if (!secret) return true // accept when unset (still logged)
    try {
      const id = headers['svix-id'], ts = headers['svix-timestamp'], sig = headers['svix-signature'] || ''
      const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
      const expected = crypto.createHmac('sha256', key).update(`${id}.${ts}.${raw}`).digest('base64')
      return sig.split(' ').some((s) => s.split(',')[1] === expected)
    } catch { return false }
  },
  parseWebhook(body) {
    const b = body as { type?: string; data?: { email_id?: string; to?: string | string[] } }
    if (!b?.type) return []
    const to = Array.isArray(b.data?.to) ? b.data?.to[0] : b.data?.to
    return [{ providerMessageId: b.data?.email_id, event: canonicalEvent(b.type), to }]
  },
}

// ── Brevo (marketing + transactional email) ──
const brevo: Provider = {
  slug: 'brevo', name: 'Brevo', kind: 'email', requiredSecrets: ['BREVO_API_KEY'],
  capabilities: ['campaigns', 'bulk', 'lists', 'tracking', 'templates', 'webhooks', 'scheduling', 'statistics'],
  isConfigured: () => hasSecret('BREVO_API_KEY'),
  async send(i) {
    try {
      const key = await getSecret('BREVO_API_KEY'); if (!key) return { ok: false, error: 'BREVO_API_KEY not set' }
      const m = /<([^>]+)>/.exec(i.from); const email = m ? m[1] : i.from; const name = m ? i.from.replace(/<[^>]+>/, '').trim() : undefined
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', headers: { 'api-key': key, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { email, name }, to: [{ email: i.to }], subject: i.subject || '', htmlContent: i.html || `<p>${i.text || ''}</p>`, replyTo: i.replyTo ? { email: i.replyTo } : undefined, tags: i.tags }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) return { ok: false, error: (j as { message?: string })?.message || `HTTP ${res.status}` }
      return { ok: true, id: (j as { messageId?: string }).messageId }
    } catch (e) { return { ok: false, error: String(e) } }
  },
  // Brevo doesn't sign webhook payloads, so a Svix/HMAC check isn't possible here.
  // Fall back to a shared secret passed as a query param on the webhook URL
  // (configure Brevo's endpoint as .../api/webhooks/comm/brevo?token=<BREVO_WEBHOOK_SECRET>).
  verifyWebhook(_headers, _raw, url = '') {
    const secret = process.env.BREVO_WEBHOOK_SECRET || ''
    if (!secret) return true // accept when unset (still logged)
    try {
      const token = new URL(url).searchParams.get('token') || ''
      return token.length === secret.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(secret))
    } catch { return false }
  },
  parseWebhook(body) {
    const b = body as { event?: string; 'message-id'?: string; email?: string }
    if (!b?.event) return []
    return [{ providerMessageId: b['message-id'], event: canonicalEvent(b.event), to: b.email }]
  },
}

// ── Twilio (SMS via REST) ──
const twilio: Provider = {
  slug: 'twilio', name: 'Twilio', kind: 'sms', requiredSecrets: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'],
  capabilities: ['sms', 'delivery_status', 'scheduled', 'webhooks', 'status'],
  async isConfigured() { return (await hasSecret('TWILIO_ACCOUNT_SID')) && (await hasSecret('TWILIO_AUTH_TOKEN')) && (await hasSecret('TWILIO_FROM_NUMBER')) },
  async send(i) {
    try {
      const sid = await getSecret('TWILIO_ACCOUNT_SID'), token = await getSecret('TWILIO_AUTH_TOKEN')
      let from = await getSecret('TWILIO_FROM_NUMBER')
      if (!sid || !token || !from) return { ok: false, error: 'Twilio not configured' }
      // WhatsApp: both To and From must carry the whatsapp: channel prefix.
      if (i.to.startsWith('whatsapp:') && !from.startsWith('whatsapp:')) from = `whatsapp:${from}`
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ To: i.to, From: from, Body: i.text || i.subject || '' }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) return { ok: false, error: (j as { message?: string })?.message || `HTTP ${res.status}` }
      return { ok: true, id: (j as { sid?: string }).sid }
    } catch (e) { return { ok: false, error: String(e) } }
  },
  // Twilio signs status-callback requests the same way as the "A MESSAGE COMES
  // IN" webhook: base64( HMAC-SHA1( authToken, fullURL + sorted(key+value…) ) ).
  async verifyWebhook(headers, raw, url = '') {
    const authToken = await getSecret('TWILIO_AUTH_TOKEN')
    if (!authToken) return true // accept when unset (still logged)
    try {
      // Twilio signs the exact URL configured in the console, which carries no
      // query string — strip one off if present before hashing.
      const signedUrl = url.split('?')[0]
      const params = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>
      const data = signedUrl + Object.keys(params).sort().map((k) => k + params[k]).join('')
      const expected = crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf-8')).digest('base64')
      const sig = headers['x-twilio-signature'] || ''
      return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
    } catch { return false }
  },
  parseWebhook(body) {
    const b = body as { MessageSid?: string; MessageStatus?: string }
    if (!b?.MessageSid) return []
    return [{ providerMessageId: b.MessageSid, event: canonicalEvent(b.MessageStatus || 'sent') }]
  },
}

// ── WhatsApp Cloud API (Meta, direct) ──
const whatsappCloud: Provider = {
  slug: 'whatsapp_cloud', name: 'WhatsApp Cloud API (Meta)', kind: 'whatsapp',
  requiredSecrets: ['WHATSAPP_CLOUD_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_VERIFY_TOKEN', 'META_APP_SECRET'],
  capabilities: ['whatsapp', 'templates', 'delivery_status', 'webhooks', 'status'],
  async isConfigured() { return (await hasSecret('WHATSAPP_CLOUD_TOKEN')) && (await hasSecret('WHATSAPP_PHONE_NUMBER_ID')) },
  async send(i) {
    const to = i.to.replace(/^whatsapp:/, '')
    const tpl = (i.meta?.wa_template || null) as WaTemplate | null
    const r = tpl ? await sendTemplate(to, tpl) : await sendText(to, i.text || i.subject || '')
    return r.ok ? { ok: true, id: r.id } : { ok: false, error: r.error }
  },
  verifyWebhook(headers, raw) {
    return verifyMetaSignature(raw, headers['x-hub-signature-256'] || null)
  },
  parseWebhook(body) {
    const out: WebhookEvent[] = []
    const b = body as { entry?: { changes?: { value?: { statuses?: { id: string; status: string; recipient_id?: string }[] } }[] }[] }
    for (const e of b?.entry || []) for (const c of e.changes || []) for (const st of c.value?.statuses || []) {
      out.push({ providerMessageId: st.id, event: st.status === 'read' ? 'opened' : canonicalEvent(st.status), to: st.recipient_id })
    }
    return out
  },
}

export const PROVIDERS: Provider[] = [resend, brevo, twilio, whatsappCloud]
export function getProvider(slug: string): Provider | undefined { return PROVIDERS.find((p) => p.slug === slug) }
