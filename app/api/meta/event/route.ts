import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { sendCapi, readBrowserMeta, requestContext, validEventId, type CapiEventName } from '@/lib/meta-capi'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Server copy of the Gravity pages' browser-only Meta events (PageView, ViewContent), sent to the Conversions API with the browser's event ID so Meta counts
   each one once. Lead, CompleteRegistration and Schedule are sent from the routes
   that save the form and the booking, and Purchase from the Whop webhook, so they
   are not accepted here. Carries no personal details; public and rate-limited. */
const ALLOWED: CapiEventName[] = ['PageView', 'ViewContent']

export async function POST(req: NextRequest) {
  const rl = await limit(`meta-event:ip:${clientIp(req)}`, 60, 600)
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 })
  // The page sends it with sendBeacon as text/plain, so read the text.
  const b = await req.text().then((t) => JSON.parse(t)).catch(() => ({}))
  const name = String(b?.name || '') as CapiEventName
  if (!ALLOWED.includes(name) || !validEventId(b?.id)) return NextResponse.json({ ok: false }, { status: 400 })
  const meta = readBrowserMeta(b)
  if (!meta || meta.gpc) return NextResponse.json({ ok: true, skipped: true })
  // Only events about this site's Gravity pages.
  let path = ''
  try { const u = new URL(meta.url || ''); if (u.host === req.nextUrl.host) path = u.pathname } catch { /* bad url */ }
  if (!/^\/(anti-)?gravity(\/|$)/.test(path)) return NextResponse.json({ ok: false }, { status: 400 })
  const custom = name === 'ViewContent' ? { content_name: 'Gravity application', content_category: 'free audit' } : undefined
  const r = await sendCapi([{ name, id: b.id, url: meta.url, user: { ...requestContext(req), fbp: meta.fbp, fbc: meta.fbc }, custom }])
  return NextResponse.json({ ok: r.ok || Boolean(r.skipped) })
}
