/* WhatsApp Cloud API (Meta) helpers. Business-initiated messages MUST be approved
   templates and MUST only go to people who opted in; free-form text is only
   allowed inside the 24-hour window after the customer last messaged us.
   Secrets (env or Communication OS settings):
     WHATSAPP_CLOUD_TOKEN       permanent System User token
     WHATSAPP_PHONE_NUMBER_ID   the sending number's ID (not the phone number)
     WHATSAPP_VERIFY_TOKEN      any string you choose, pasted into Meta's webhook setup
     META_APP_SECRET            App secret, used to verify webhook signatures */
import crypto from 'crypto'
import { getSecret } from '@/lib/comm/config'

export const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || 'v23.0'

/** Phone -> digits with country code, no plus (Cloud API format). Bare 10-digit numbers are treated as Indian. */
export function normalizePhone(raw: string, defaultCountry = '91'): string {
  let d = String(raw || '').replace(/[^\d]/g, '')
  if (!d) return ''
  if (String(raw).trim().startsWith('+')) return d            // explicit country code
  d = d.replace(/^0+/, '')
  if (d.length === 10) return defaultCountry + d              // local number
  if (d.length === 12 && d.startsWith('91')) return d
  return d
}

export const OPT_OUT_RE = /^\s*(stop|unsubscribe|cancel|opt[\s-]?out|end)\s*[.!]*\s*$/i
export const OPT_IN_RE = /^\s*(start|subscribe|yes|opt[\s-]?in)\s*[.!]*\s*$/i

/** Verify Meta's X-Hub-Signature-256 header against the raw body. Fails closed if no app secret. */
export async function verifySignature(raw: string, header: string | null): Promise<boolean> {
  const secret = await getSecret('META_APP_SECRET')
  if (!secret || !header) return false
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(raw, 'utf8').digest('hex')
  try { return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(header)) } catch { return false }
}

export interface WaTemplate {
  name: string
  /** e.g. 'en' or 'en_US'. Must match the language the template was approved in. */
  language?: string
  /** Values for {{1}}, {{2}}... in the template body, in order. */
  params?: string[]
  /** Value for a dynamic URL button ({{1}} in the button URL), if the template has one. */
  buttonUrlParam?: string
}

export async function graphSend(payload: Record<string, unknown>): Promise<{ ok: boolean; id?: string; error?: string; code?: number }> {
  const token = await getSecret('WHATSAPP_CLOUD_TOKEN')
  const phoneId = await getSecret('WHATSAPP_PHONE_NUMBER_ID')
  if (!token || !phoneId) return { ok: false, error: 'WhatsApp Cloud API is not configured' }
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }), signal: AbortSignal.timeout(15000),
    })
    const j = await res.json().catch(() => ({})) as { messages?: { id: string }[]; error?: { message?: string; code?: number; error_data?: { details?: string } } }
    if (!res.ok) return { ok: false, code: j.error?.code, error: `${j.error?.message || 'HTTP ' + res.status}${j.error?.error_data?.details ? ' (' + j.error.error_data.details + ')' : ''}` }
    return { ok: true, id: j.messages?.[0]?.id }
  } catch (e) { return { ok: false, error: String(e) } }
}

export function sendTemplate(to: string, t: WaTemplate) {
  const components: unknown[] = []
  if (t.params?.length) components.push({ type: 'body', parameters: t.params.map((p) => ({ type: 'text', text: String(p).slice(0, 1000) })) })
  if (t.buttonUrlParam) components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: t.buttonUrlParam }] })
  return graphSend({ to: normalizePhone(to), type: 'template', template: { name: t.name, language: { code: t.language || 'en' }, ...(components.length ? { components } : {}) } })
}

/** Free-form text. Only delivered inside the 24h customer-service window. */
export function sendText(to: string, body: string) {
  return graphSend({ to: normalizePhone(to), type: 'text', text: { body: body.slice(0, 4000), preview_url: true } })
}

/** The approved templates this site expects. Create them in Meta Business Manager with these exact names. */
export const WA_TEMPLATES = {
  audit_booked: { category: 'UTILITY', body: 'Hi {{1}}, your The5th Business Audit is booked for {{2}}. Join here: {{3}}. Please keep your last 90 days of revenue and your current offer and price handy. Reply STOP to opt out.' },
  audit_reminder_24h: { category: 'UTILITY', body: 'Hi {{1}}, a reminder that your 60-minute Business Audit with Indrodip and Manisha is tomorrow at {{2}}. Join link: {{3}}. Reply STOP to opt out.' },
  audit_reminder_1h: { category: 'UTILITY', body: 'Hi {{1}}, your Business Audit starts in 1 hour at {{2}}. Join link: {{3}}. Reply STOP to opt out.' },
  audit_book_slot: { category: 'UTILITY', body: 'Hi {{1}}, thank you for your payment. Pick your audit time here: {{2}}. Reply STOP to opt out.' },
  audit_followup: { category: 'MARKETING', body: 'Hi {{1}}, thank you for your audit call. Your written audit and 100-day roadmap are ready: {{2}}. Reply STOP to opt out.' },
  /* India 1-1 consultation reminder series (lib/wa-reminders.ts). {{1}} first name, {{2}} date and time IST, {{N}} join link. */
  consult_confirmed: { category: 'UTILITY', body: 'Hi {{1}}, your 60-minute 1-1 consultation with Indrodip is confirmed for {{2}} IST.\nOn this call you will see what is really stopping you from closing high ticket clients, and leave with a clear next step you have not seen before.\nPlease block this hour and keep it free of other calls and work.\nJoin link: {{3}}\nReply STOP to opt out.' },
  consult_daily: { category: 'UTILITY', body: 'Hi {{1}}, your consultation is on {{2}} IST, {{3}} to go.\nThis call will show you something new about your offer, your buyer and your sales process.\nPlease keep ready: what you sell, your price, your current monthly income, and where clients get stuck.\nJoin link: {{4}}\nReply STOP to opt out.' },
  consult_24h: { category: 'UTILITY', body: 'Hi {{1}}, your consultation is tomorrow at {{2}} IST.\nPlease choose a quiet room where no one will disturb you for the full 60 minutes, and use a laptop with stable internet if possible.\nJoin link: {{3}}' },
  consult_1h: { category: 'UTILITY', body: 'Hi {{1}}, your consultation starts in 1 hour, at {{2}} IST.\nPlease settle in a quiet place, tell family or team not to disturb you, put your phone on silent and close other apps.\nJoin link: {{3}}' },
  consult_5m: { category: 'UTILITY', body: 'Hi {{1}}, your consultation starts in 5 minutes.\nPlease join now with your camera on and your phone on silent so we can use the full hour without interruptions.\nJoin here: {{2}}' },
  consult_now: { category: 'UTILITY', body: 'Hi {{1}}, we are starting now. I am in the room waiting for you.\nJoin here: {{2}}\nIf you are facing any issue joining, reply to this message right away.' },
} as const
