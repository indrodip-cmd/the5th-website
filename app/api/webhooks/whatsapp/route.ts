import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSecret } from '@/lib/comm/config'
import { applyWebhookEvents } from '@/lib/comm/engine'
import { getProvider } from '@/lib/comm/providers'
import { addTag, removeTag } from '@/lib/crm'
import { emitEvent } from '@/lib/events'
import { OPT_IN_RE, OPT_OUT_RE, sendText, verifySignature } from '@/lib/whatsapp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Meta WhatsApp Cloud API webhook.
   Callback URL (Meta app > WhatsApp > Configuration):
     https://the5thglobal.consulting/api/webhooks/whatsapp
   Verify token: the value of WHATSAPP_VERIFY_TOKEN. Subscribe to the "messages" field. */

// GET: Meta's one-time verification handshake.
export async function GET(req: NextRequest) {
  const u = new URL(req.url)
  const token = await getSecret('WHATSAPP_VERIFY_TOKEN')
  if (token && u.searchParams.get('hub.mode') === 'subscribe' && u.searchParams.get('hub.verify_token') === token) {
    return new NextResponse(u.searchParams.get('hub.challenge') || '', { status: 200 })
  }
  return new NextResponse('Forbidden', { status: 403 })
}

type WaMsg = { id: string; from: string; type: string; text?: { body?: string }; button?: { text?: string }; interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } } }
type WaValue = { messages?: WaMsg[]; contacts?: { profile?: { name?: string }; wa_id?: string }[] }

export async function POST(req: NextRequest) {
  const raw = await req.text()
  const db = getSupabaseAdmin()
  const valid = await verifySignature(raw, req.headers.get('x-hub-signature-256'))
  let body: unknown = {}
  try { body = JSON.parse(raw) } catch { /* ignore */ }
  try {
    await db.from('integration_webhooks').insert({ provider: 'whatsapp_cloud', event_type: 'webhook', status: valid ? 'processed' : 'rejected', signature_valid: valid, payload: body, received_at: new Date().toISOString() })
  } catch (e) { console.error('whatsapp webhook log failed', e) }
  if (!valid) return NextResponse.json({ ok: false }, { status: 403 })

  // Delivery / read / failed statuses for messages we sent.
  const events = getProvider('whatsapp_cloud')?.parseWebhook?.(body) || []
  if (events.length) await applyWebhookEvents(events).catch(() => 0)

  // Inbound messages.
  const entries = (body as { entry?: { changes?: { value?: WaValue }[] }[] }).entry || []
  for (const e of entries) for (const c of e.changes || []) {
    const v = c.value || {}
    for (const m of v.messages || []) {
      const phone = m.from
      const text = m.text?.body || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || `[${m.type}]`
      const { data: dup } = await db.from('comm_messages').select('id').eq('provider_message_id', m.id).maybeSingle()
      if (dup) continue
      const digits = phone.replace(/[^\d]/g, '').slice(-10)
      let contactId: string | null = null, contactEmail: string | null = null
      if (digits) {
        const { data: ct } = await db.from('crm_contacts').select('id,email').ilike('phone', `%${digits}%`).limit(1).maybeSingle()
        if (ct) { contactId = ct.id as string; contactEmail = (ct.email as string) || null }
      }
      const { data: stored } = await db.from('comm_messages').insert({
        channel: 'whatsapp', provider: 'whatsapp_cloud', direction: 'inbound', to_addr: 'business', from_addr: phone, body: text,
        status: 'received', provider_message_id: m.id, contact_id: contactId, contact_email: contactEmail, source: 'inbound',
        metadata: { type: m.type, profile_name: v.contacts?.[0]?.profile?.name || null },
      }).select('id').single()

      // Opt-out / opt-in keywords. STOP is honoured immediately and confirmed once.
      if (contactId && OPT_OUT_RE.test(text)) {
        await addTag(contactId, 'wa-optout'); await removeTag(contactId, 'wa-optin')
        await sendText(phone, 'You have been unsubscribed from WhatsApp messages from The5th Global Consulting. Reply START to opt back in.').catch(() => null)
      } else if (contactId && OPT_IN_RE.test(text)) {
        await addTag(contactId, 'wa-optin'); await removeTag(contactId, 'wa-optout')
        await sendText(phone, 'You are subscribed to WhatsApp updates from The5th Global Consulting. Reply STOP any time to opt out.').catch(() => null)
      }
      try {
        if (contactId) await db.from('crm_activities').insert({ contact_id: contactId, contact_email: contactEmail, type: 'whatsapp', title: `Inbound WhatsApp: ${text.slice(0, 60)}`, actor: 'whatsapp_cloud' })
        await db.from('notifications').insert({ type: 'message_received', title: `New WhatsApp from +${phone}`, body: text.slice(0, 160) })
      } catch (err) { console.error('whatsapp inbound side-effects failed', err) }
      emitEvent('whatsapp_received', { phone, body: text, message_id: stored?.id, contact_id: contactId, email: contactEmail })
    }
  }
  return NextResponse.json({ ok: true })
}
