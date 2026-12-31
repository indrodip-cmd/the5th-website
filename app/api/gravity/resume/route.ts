import { NextRequest, NextResponse } from 'next/server'
import { resumeApplication } from '@/lib/gravity-incomplete'
import { clientIp, limit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* The link in a reminder email: gives the form the details it needs to open the calendar.
   Only a signed link works, and only for the person it was sent to. */
export async function POST(req: NextRequest) {
  const rl = await limit(`gravity-resume:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 })
  const b = await req.json().catch(() => ({}))
  const a = await resumeApplication(typeof b?.t === 'string' ? b.t.slice(0, 200) : '').catch(() => null)
  return NextResponse.json(a ? { ok: true, ...a } : { ok: false }, { status: a ? 200 : 404, headers: { 'Cache-Control': 'no-store' } })
}
