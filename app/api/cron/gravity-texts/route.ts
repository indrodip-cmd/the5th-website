import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'
import { sendDueTexts } from '@/lib/gravity-texts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const same = (a: string, b: string) => { const h = (x: string) => crypto.createHash('sha256').update(x).digest(); return !!b && crypto.timingSafeEqual(h(a), h(b)) }

/* Sends the Gravity texts that are due. Called by a timer inside the database
   (pg_cron, job gravity-texts) with a key only the database and the server can read. */
export async function POST(req: NextRequest) {
  const given = (req.headers.get('authorization') || '').replace(/^Bearer /, '')
  const { data } = await getSupabaseAdmin().from('vanguard_config').select('value').eq('key', 'gravity_timer_key').maybeSingle()
  if (!same(given, typeof data?.value === 'string' ? data.value : '')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ ok: true, ...(await sendDueTexts()) })
}
