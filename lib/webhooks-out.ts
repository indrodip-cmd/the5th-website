/* Outbound webhooks (3I.9) — the other half of "connect any software": instead
   of external tools polling us, they register a URL + which events they want
   and we push. Every platform event (lib/events.ts emitEvent) already fans
   out here, the same way it fans out to the Automation Studio.
   Delivery is signed (X-The5th-Signature: sha256=<hmac>) so a receiver can
   verify the payload actually came from us, same convention this codebase
   already uses to verify inbound webhooks (cal.com, WhatsApp, Razorpay). */
import crypto from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'

type Row = Record<string, unknown>

export async function createSubscription(name: string, url: string, events: string[], actor?: string): Promise<{ id: string; secret: string }> {
  const secret = crypto.randomBytes(24).toString('hex')
  const { data, error } = await getSupabaseAdmin().from('api_webhook_subscriptions').insert({ name, url, secret, events }).select('id').single()
  if (error || !data) throw new Error(error?.message || 'Could not create webhook subscription')
  void actor
  return { id: data.id as string, secret }
}

export async function listSubscriptions() {
  const { data } = await getSupabaseAdmin().from('api_webhook_subscriptions').select('id,name,url,events,enabled,created_at,last_delivery_at,last_status,fail_count').order('created_at', { ascending: false })
  return data || []
}

export async function deleteSubscription(id: string) {
  await getSupabaseAdmin().from('api_webhook_subscriptions').delete().eq('id', id)
}

export async function setSubscriptionEnabled(id: string, enabled: boolean) {
  await getSupabaseAdmin().from('api_webhook_subscriptions').update({ enabled }).eq('id', id)
}

export async function listDeliveries(subscriptionId?: string, limit = 50) {
  let q = getSupabaseAdmin().from('api_webhook_deliveries').select('*').order('created_at', { ascending: false }).limit(limit)
  if (subscriptionId) q = q.eq('subscription_id', subscriptionId)
  const { data } = await q
  return data || []
}

function sign(secret: string, body: string): string {
  return 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex')
}

async function attempt(url: string, secret: string, body: string): Promise<{ ok: boolean; code?: number; text?: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-The5th-Signature': sign(secret, body), 'X-The5th-Event': 'webhook' },
      body, signal: AbortSignal.timeout(10000),
    })
    const text = await res.text().catch(() => '')
    return { ok: res.ok, code: res.status, text: text.slice(0, 2000) }
  } catch (e) { return { ok: false, text: String(e).slice(0, 2000) } }
}

/* Deliver one event to every enabled subscription that wants it. One retry
   after 1.5s on failure (covers transient network blips); a delivery that
   still fails is logged as failed and visible for manual resend in the admin
   UI — never silently dropped, never blocks the caller (emitEvent is
   fire-and-forget already). */
export async function dispatchWebhooks(type: string, ctx: Row): Promise<void> {
  const db = getSupabaseAdmin()
  const { data: subs } = await db.from('api_webhook_subscriptions').select('*').eq('enabled', true)
  const matching = (subs || []).filter((s) => (s.events as string[])?.includes('*') || (s.events as string[])?.includes(type))
  for (const sub of matching) {
    const body = JSON.stringify({ event: type, data: ctx, sent_at: new Date().toISOString() })
    const { data: delivery } = await db.from('api_webhook_deliveries').insert({ subscription_id: sub.id, event_type: type, payload: ctx, status: 'pending' }).select('id').single()
    let result = await attempt(sub.url as string, sub.secret as string, body)
    let attempts = 1
    if (!result.ok) { await new Promise((r) => setTimeout(r, 1500)); result = await attempt(sub.url as string, sub.secret as string, body); attempts = 2 }
    const status = result.ok ? 'delivered' : 'failed'
    if (delivery?.id) await db.from('api_webhook_deliveries').update({ status, attempts, response_code: result.code ?? null, response_body: result.text ?? null, delivered_at: result.ok ? new Date().toISOString() : null }).eq('id', delivery.id as string)
    await db.from('api_webhook_subscriptions').update({
      last_delivery_at: new Date().toISOString(), last_status: status,
      fail_count: result.ok ? 0 : Number(sub.fail_count || 0) + 1,
    }).eq('id', sub.id as string)
  }
}

/* Manual resend from the admin UI (e.g. after fixing the receiving endpoint). */
export async function resendDelivery(deliveryId: string): Promise<{ ok: boolean }> {
  const db = getSupabaseAdmin()
  const { data: d } = await db.from('api_webhook_deliveries').select('*').eq('id', deliveryId).maybeSingle()
  if (!d) return { ok: false }
  const { data: sub } = await db.from('api_webhook_subscriptions').select('*').eq('id', d.subscription_id as string).maybeSingle()
  if (!sub) return { ok: false }
  const body = JSON.stringify({ event: d.event_type, data: d.payload, sent_at: new Date().toISOString() })
  const result = await attempt(sub.url as string, sub.secret as string, body)
  await db.from('api_webhook_deliveries').update({
    status: result.ok ? 'delivered' : 'failed', attempts: Number(d.attempts || 0) + 1,
    response_code: result.code ?? null, response_body: result.text ?? null, delivered_at: result.ok ? new Date().toISOString() : null,
  }).eq('id', deliveryId)
  return { ok: result.ok }
}
