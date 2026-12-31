import { NextRequest, NextResponse } from 'next/server'
import { addGravityReader } from '@/lib/beehiiv'
import { checkEmailQuality } from '@/lib/email-quality'
import { clientIp, limit } from '@/lib/rateLimit'
import { isValidEmail } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* "Join The Newsletter" on /gravity/not-yet. The person types or confirms their own email and
   presses the button. Someone who left the newsletter before is not added again. */
export async function POST(req: NextRequest) {
  const rl = await limit(`gravity-news:ip:${clientIp(req)}`, 8, 600)
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 })
  const b = await req.json().catch(() => ({}))
  const email = String(b?.email || '').trim().toLowerCase()
  if (!isValidEmail(email) || !(await checkEmailQuality(email)).ok) return NextResponse.json({ ok: false, reason: 'email' }, { status: 400 })
  const r = await addGravityReader(email, false)
  if (!r.ok) console.error('gravity newsletter failed', r.error)
  return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : 502 })
}
