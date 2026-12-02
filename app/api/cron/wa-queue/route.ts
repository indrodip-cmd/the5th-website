import { NextRequest, NextResponse } from 'next/server'
import { processQueue } from '@/lib/comm/engine'
import { expireStaleReminders } from '@/lib/wa-reminders'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/* Delivers due scheduled messages (WhatsApp reminders included). Must be hit every
   minute with `Authorization: Bearer $CRON_SECRET` (Vercel Hobby crons are daily,
   so use Supabase pg_cron + pg_net or any external pinger). */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const expired = await expireStaleReminders().catch(() => 0)
  const q = await processQueue(40).catch((e) => ({ processed: 0, error: String(e) }))
  return NextResponse.json({ ok: true, expired, ...q })
}
