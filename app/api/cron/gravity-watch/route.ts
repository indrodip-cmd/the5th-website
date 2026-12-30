import { NextRequest, NextResponse } from 'next/server'
import { sweepRejections } from '@/lib/gravity-leads'
import { sweepQuantumBookings } from '@/lib/quantum-booking'
import { fromDatabaseTimer } from '@/lib/timer-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Sends any booking or rejection email that the visitor's page could not trigger,
   for example because it was closed too soon. Called by a timer inside the
   database (pg_cron, job gravity-watch). */
export async function POST(req: NextRequest) {
  if (!(await fromDatabaseTimer(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const rejections = await sweepRejections().catch((e) => ({ error: String(e) }))
  const bookings = await sweepQuantumBookings().catch((e) => ({ error: String(e) }))
  return NextResponse.json({ ok: true, rejections, bookings })
}
