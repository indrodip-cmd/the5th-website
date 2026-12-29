import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeText } from '@/lib/validation'
import { identify } from '@/lib/identity'
import { checkEmailQuality } from '@/lib/email-quality'

export const dynamic = 'force-dynamic'

/* Public identity link: called by the site when a visitor identifies themselves
   (e.g. after entering an email). Links the anonymous a5_vid → contact and
   merges their journey. Rate-limited; fails soft. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = await limit(`identify:ip:${ip}`, 30, 600)
  if (!rl.ok) return NextResponse.json({ ok: true }) // silently drop

  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const visitorId = sanitizeText(body?.visitor_id, 64)
  // Forms that gate access on a real email (e.g. /quantum) send strict: true.
  // Temporary, placeholder, misspelled or undeliverable addresses are refused
  // so the page can ask for a real one. Free providers (Gmail, Yahoo, etc.) pass.
  if (body?.strict === true) {
    if (!isValidEmail(email)) return NextResponse.json({ ok: false, reason: 'fake' }, { status: 422 })
    const verdict = await checkEmailQuality(email)
    if (!verdict.ok && verdict.reason !== 'check') return NextResponse.json({ ok: false, reason: verdict.reason }, { status: 422 })
    if (!visitorId) return NextResponse.json({ ok: true })
  }
  if (!isValidEmail(email) || !visitorId) return NextResponse.json({ ok: false }, { status: 400 })

  await identify({
    visitorId, email,
    phone: sanitizeText(body?.phone, 40) || undefined,
    name: sanitizeText(body?.name, 120) || undefined,
    source: 'web',
  })
  return NextResponse.json({ ok: true })
}
