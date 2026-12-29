import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail } from '@/lib/validation'
import { checkEmailQuality } from '@/lib/email-quality'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Email step of /quantum/apply: refuses temporary, fake and mistyped addresses
   before the visitor goes on. Only checks; saves nothing and sends nothing.
   confirmed: true means the visitor has seen the "did you mean" hint. */
export async function POST(req: NextRequest) {
  const rl = await limit(`quantum-email:ip:${clientIp(req)}`, 40, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a moment.' }, { status: 429 })

  const body = await req.json().catch(() => null)
  if (!isValidEmail(body?.email)) return NextResponse.json({ ok: false, reason: 'fake' })
  const verdict = await checkEmailQuality(body.email)
  if (!verdict.ok && verdict.reason === 'check' && body.confirmed === true) return NextResponse.json({ ok: true })
  return NextResponse.json(verdict)
}
