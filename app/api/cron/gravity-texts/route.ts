import { NextRequest, NextResponse } from 'next/server'
import { sendDueTexts } from '@/lib/gravity-texts'
import { fromDatabaseTimer } from '@/lib/timer-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Sends the Gravity texts that are due. Called by a timer inside the database
   (pg_cron, job gravity-texts). */
export async function POST(req: NextRequest) {
  if (!(await fromDatabaseTimer(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ ok: true, ...(await sendDueTexts()) })
}
