import { NextRequest, NextResponse } from 'next/server'
import { runIncomplete } from '@/lib/gravity-incomplete-worker'
import { fromDatabaseTimer } from '@/lib/timer-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Sends the "finish your booking" emails that are due and updates Brevo and Beehiiv.
   Called by a timer inside the database (pg_cron, job gravity-incomplete). */
export async function POST(req: NextRequest) {
  if (!(await fromDatabaseTimer(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try { return NextResponse.json({ ok: true, ...(await runIncomplete()) }) }
  catch (e) { console.error('gravity incomplete failed', e); return NextResponse.json({ ok: false }, { status: 500 }) }
}
