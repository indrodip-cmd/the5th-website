import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { savePrep } from '@/lib/gravity-prep'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/* The questions on /gravity/thank-you, answered after booking. Gives nothing about the booking back. */
export async function POST(req: NextRequest) {
  const rl = await limit(`gravity-prep:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 })
  const b = await req.json().catch(() => ({}))
  const uid = typeof b?.uid === 'string' ? b.uid.trim() : ''
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(uid)) return NextResponse.json({ ok: false }, { status: 400 })
  try {
    const r = await savePrep(uid, b?.answers)
    return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : r.status === 'failed' ? 500 : 422 })
  } catch (e) {
    console.error('gravity prep failed', e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
