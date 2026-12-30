import { createHash, timingSafeEqual } from 'crypto'
import type { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

const same = (a: string, b: string) => { const h = (x: string) => createHash('sha256').update(x).digest(); return !!b && timingSafeEqual(h(a), h(b)) }

/* True for calls from the timers inside the database, which share a key only the
   database and the server can read. */
export async function fromDatabaseTimer(req: NextRequest): Promise<boolean> {
  const given = (req.headers.get('authorization') || '').replace(/^Bearer /, '')
  const { data } = await getSupabaseAdmin().from('vanguard_config').select('value').eq('key', 'gravity_timer_key').maybeSingle()
  return same(given, typeof data?.value === 'string' ? data.value : '')
}
