/* People who finished the /gravity form but have not booked yet: who is in, and what takes them out.
   The rules live in the database (supabase/migrations/20261231_gravity_incomplete.sql). Sending is in
   lib/gravity-incomplete-worker.ts. Nothing here ever throws, so a problem with
   reminders can never block a form, a booking or an unsubscribe. */
import { createHmac, timingSafeEqual } from 'crypto'
import { addTag, removeTag, resolveContact } from '@/lib/crm'
import { getSupabaseAdmin } from '@/lib/supabase'

export const NOT_BOOKED_TAG = 'Application Started Not Booked'
const BOOKED_TAG = 'Gravity Call Booked'
const DAY = 86400000

/* Who may be recorded and emailed right now: nobody, only the owner's own addresses, or everyone. */
export async function audience(): Promise<{ all: boolean; only: string[] }> {
  const { data, error } = await getSupabaseAdmin().from('vanguard_config').select('key,value').in('key', ['gravity_incomplete', 'booking_notify_emails'])
  if (error) throw new Error(error.message)
  const get = (k: string) => String((data || []).find((x) => x.key === k)?.value || '')
  const mode = get('gravity_incomplete')
  if (mode === 'live' && process.env.VERCEL_ENV !== 'preview') return { all: true, only: [] }
  return { all: false, only: mode === 'live' || mode === 'test' ? get('booking_notify_emails').toLowerCase().split(',').map((x) => x.trim()).filter((x) => x.includes('@')) : [] }
}

async function tag(email: string, add: string, drop: string) {
  const c = await resolveContact({ email })
  if (c?.id) { await removeTag(String(c.id), drop); if (add) await addTag(String(c.id), add) }
}

export async function startIncomplete(x: { email: string; name: string; phone: string; answers: string; qualification: string; source: string; newsletter: string }): Promise<string> {
  try {
    const who = await audience(), email = x.email.trim().toLowerCase()
    if (!who.all && !who.only.includes(email)) return 'off'
    const { data, error } = await getSupabaseAdmin().rpc('gravity_application_start', { p_email: email, p_name: x.name, p_phone: x.phone, p_answers: x.answers, p_qualification: x.qualification, p_source: x.source, p_newsletter: x.newsletter })
    if (error) throw new Error(error.message)
    if (data === 'started') await tag(email, NOT_BOOKED_TAG, BOOKED_TAG)
    return String(data)
  } catch (e) { console.error('gravity incomplete: start failed', e); return 'failed' }
}

/* Safe to call for anyone, any number of times. People who are not in the list are ignored. */
export async function stopIncomplete(emails: (string | undefined | null)[], status: 'booked' | 'cancelled' | 'unsubscribed', uid?: string | null): Promise<number> {
  const list = Array.from(new Set(emails.map((e) => String(e || '').trim().toLowerCase()).filter((e) => e.includes('@'))))
  if (!list.length) return 0
  try {
    const { data, error } = await getSupabaseAdmin().rpc('gravity_application_stop', { p_emails: list, p_status: status, p_uid: uid || null })
    if (error) throw new Error(error.message)
    if (data) for (const e of list) await tag(e, status === 'booked' ? BOOKED_TAG : '', NOT_BOOKED_TAG)
    return Number(data) || 0
  } catch (e) { console.error('gravity incomplete: stop failed', e); return 0 }
}

/* The link in the emails opens the calendar with their details filled in. It is signed, it
   works for 30 days, and it sits after the # so it never reaches server logs. */
const secret = () => process.env.SESSION_SECRET || process.env.CRON_SECRET || ''
const sign = (id: string) => createHmac('sha256', secret()).update(`gravity-finish:${id}`).digest('base64url')
export const finishToken = (id: string) => (secret() ? `${id}.${sign(id)}` : '')
export async function resumeApplication(token: string): Promise<{ booked: boolean; name: string; email: string; phone: string } | null> {
  const [id, sig] = String(token).split('.')
  if (!secret() || !/^[0-9a-f-]{36}$/.test(id || '') || !sig) return null
  const want = Buffer.from(sign(id)), got = Buffer.from(sig)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  const { data: a } = await getSupabaseAdmin().from('gravity_applications').select('email,name,phone,status,started_at').eq('id', id).maybeSingle()
  if (!a || +new Date(a.started_at) < Date.now() - 30 * DAY) return null
  return a.status === 'booked' ? { booked: true, name: '', email: '', phone: '' } : { booked: false, name: a.name || '', email: a.email, phone: a.phone || '' }
}
