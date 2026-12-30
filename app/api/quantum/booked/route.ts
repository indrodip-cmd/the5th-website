import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeText } from '@/lib/validation'
import { handleQuantumUid } from '@/lib/quantum-booking'
import { readBrowserMeta, requestContext } from '@/lib/meta-capi'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Called by the apply and thank-you pages of /quantum and /gravity once a call is booked. Only
   the uid is trusted: the booking itself is read back from Cal.com, so nobody
   can trigger an email for a call that does not exist. Returns no details. */
export async function POST(req: NextRequest) {
  const rl = await limit(`quantum-booked:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 })
  const b = await req.json().catch(() => ({}))
  const uid = typeof b?.uid === 'string' ? b.uid.trim() : ''
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(uid)) return NextResponse.json({ ok: false }, { status: 400 })
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  try {
    const funnel = b?.funnel === 'gravity' ? 'gravity' : 'quantum'
    const meta = funnel === 'gravity' ? readBrowserMeta(b?.meta) : null
    // The browser's Schedule event fires on the thank-you page, so the server reports that page too.
    let url: string | undefined
    try { url = meta?.url ? new URL('/gravity/thank-you', meta.url).toString() : undefined } catch { url = undefined }
    const capi = meta && !meta.gpc ? { ...requestContext(req), fbp: meta.fbp, fbc: meta.fbc, url } : undefined
    const r = await handleQuantumUid(uid, { appliedAs: isValidEmail(email) ? email : undefined, answersText: sanitizeText(b?.answers, 5000), funnel, capi })
    return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : 202 })
  } catch (e) {
    console.error('quantum booked failed', e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
