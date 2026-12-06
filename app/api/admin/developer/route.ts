import { NextRequest, NextResponse } from 'next/server'
import { adminEmail } from '@/lib/session'
import { sanitizeText } from '@/lib/validation'
import { createApiKey, listApiKeys, revokeApiKey, SCOPES } from '@/lib/api-keys'
import { createSubscription, listSubscriptions, deleteSubscription, setSubscriptionEnabled, listDeliveries, resendDelivery } from '@/lib/webhooks-out'

export const dynamic = 'force-dynamic'

/* GET ?view=keys|webhooks|deliveries&subscription_id= — the Developer API admin surface. */
export async function GET(req: NextRequest) {
  const actor = adminEmail(req)
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const sp = new URL(req.url).searchParams
  const view = sp.get('view') || 'keys'
  if (view === 'webhooks') return NextResponse.json({ subscriptions: await listSubscriptions(), scopes: SCOPES })
  if (view === 'deliveries') return NextResponse.json({ deliveries: await listDeliveries(sp.get('subscription_id') || undefined) })
  return NextResponse.json({ keys: await listApiKeys(), scopes: SCOPES })
}

/* POST { action } */
export async function POST(req: NextRequest) {
  const actor = adminEmail(req)
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await req.json().catch(() => ({}))
  const action = String(b?.action || '')

  if (action === 'create_key') {
    const name = sanitizeText(b?.name, 80) || 'Untitled key'
    const scopes = Array.isArray(b?.scopes) ? b.scopes.map(String) : []
    if (!scopes.length) return NextResponse.json({ error: 'Pick at least one scope.' }, { status: 400 })
    const result = await createApiKey(name, scopes, actor)
    return NextResponse.json({ ok: true, ...result })
  }
  if (action === 'revoke_key') {
    if (!b?.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await revokeApiKey(String(b.id))
    return NextResponse.json({ ok: true })
  }
  if (action === 'create_webhook') {
    const name = sanitizeText(b?.name, 80) || 'Untitled webhook'
    const url = String(b?.url || '')
    if (!/^https:\/\//.test(url)) return NextResponse.json({ error: 'url must be a valid https:// URL.' }, { status: 400 })
    const events = Array.isArray(b?.events) ? b.events.map(String) : []
    if (!events.length) return NextResponse.json({ error: 'Pick at least one event (or "*" for everything).' }, { status: 400 })
    const result = await createSubscription(name, url, events, actor)
    return NextResponse.json({ ok: true, ...result })
  }
  if (action === 'delete_webhook') {
    if (!b?.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await deleteSubscription(String(b.id))
    return NextResponse.json({ ok: true })
  }
  if (action === 'toggle_webhook') {
    if (!b?.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await setSubscriptionEnabled(String(b.id), !!b.enabled)
    return NextResponse.json({ ok: true })
  }
  if (action === 'resend_delivery') {
    if (!b?.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    return NextResponse.json(await resendDelivery(String(b.id)))
  }
  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
