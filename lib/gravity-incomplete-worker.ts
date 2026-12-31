/* Runs every few minutes: updates Brevo and Beehiiv, then sends the reminders that are due.
   Right before each email it asks Cal.com if the person has booked or cancelled. If Cal.com,
   Brevo or the database cannot answer, the email waits. It is never sent on a guess. */
import { addGravityReader } from '@/lib/beehiiv'
import { brevoOptedOut, brevoReady, sendBrevo, syncBrevo } from '@/lib/brevo-gravity'
import { calBookingsSince, type CalBooking } from '@/lib/calcom'
import { isUnsubscribedStrict, unsubscribe, unsubscribeUrl } from '@/lib/comm/unsubscribe'
import { logActivity } from '@/lib/crm'
import { audience, finishToken, stopIncomplete } from '@/lib/gravity-incomplete'
import { reminderEmail } from '@/lib/gravity-incomplete-emails'
import { handleQuantumBooking } from '@/lib/quantum-booking'
import { getSupabaseAdmin } from '@/lib/supabase'

const MIN = 60000, SITE = 'https://the5thglobal.consulting'
type Job = { id: string; step: number; attempts: number; application_id: string; email: string; name: string | null; phone: string | null; started_at: string }
type App = { id: string; email: string; name: string | null; phone: string | null; qualification: string | null; source: string | null; started_at: string; status: string; run: number; brevo_sync_at: string | null; beehiiv_sync_at: string | null; newsletter_text: string | null; sync_attempts: number; updated_at: string }

const digits = (p?: string | null) => String(p || '').replace(/\D/g, '')
/* A booking counts by email, or by phone when they typed another email in the calendar. */
export function bookingState(all: (CalBooking & { phone?: string })[], who: { email: string; phone: string | null }): { state: 'none' | 'booked' | 'cancelled'; booking?: CalBooking } {
  const mine = all.filter((b) => b.email === who.email || (digits(who.phone).length > 7 && digits(b.phone) === digits(who.phone)))
  const live = mine.find((b) => b.status !== 'cancelled' && b.status !== 'rejected')
  return live ? { state: 'booked', booking: live } : mine.length ? { state: 'cancelled', booking: mine[0] } : { state: 'none' }
}

async function syncContacts(only: string[] | null, out: Record<string, number>) {
  const db = getSupabaseAdmin(), now = new Date().toISOString()
  let q = db.from('gravity_applications').select('*').or(`brevo_sync_at.lte.${now},beehiiv_sync_at.lte.${now}`).order('updated_at').limit(20)
  if (only) q = q.in('email', only)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  for (const a of (data || []) as App[]) {
    const done: Record<string, unknown> = {}, errors: string[] = []
    const due = (t: string | null) => !!t && +new Date(t) <= Date.now()
    try {
      const optedOut = await isUnsubscribedStrict(a.email)
      if (due(a.brevo_sync_at) && brevoReady()) try { await syncBrevo({ ...a, optedOut }); done.brevo_sync_at = null; out.brevo++ } catch (e) { errors.push((e as Error).message) }
      if (due(a.beehiiv_sync_at)) {
        if (optedOut || !a.newsletter_text) done.beehiiv_sync_at = null
        else { const r = await addGravityReader(a.email, a.status === 'booked'); if (r.ok) { done.beehiiv_sync_at = null; out.beehiiv++ } else errors.push(r.error || 'Beehiiv failed') }
      }
    } catch (e) { errors.push((e as Error).message) }
    // Try again later, a little later each time. Without a key, look again in half an hour.
    const wait = errors.length ? Math.min(24 * 60, 5 * 2 ** a.sync_attempts) : 30, later = new Date(Date.now() + wait * MIN).toISOString()
    for (const k of ['brevo_sync_at', 'beehiiv_sync_at'] as const) if (due(a[k]) && !(k in done)) done[k] = later
    // Only if nothing changed meanwhile, so a booking made during this update is not lost.
    await db.from('gravity_applications').update({ ...done, sync_attempts: errors.length ? a.sync_attempts + 1 : 0, sync_error: errors.join('; ').slice(0, 500) || null }).eq('id', a.id).eq('updated_at', a.updated_at)
    if (errors.length) out.syncErrors++
  }
}

export async function runIncomplete(limit = 20) {
  const out = { sent: 0, stopped: 0, waiting: 0, failed: 0, brevo: 0, beehiiv: 0, syncErrors: 0 }
  const who = await audience()
  if (!who.all && !who.only.length) return { ...out, mode: 'off' }
  const only = who.all ? null : who.only, mode = who.all ? 'live' : 'test', db = getSupabaseAdmin()
  await syncContacts(only, out).catch((e) => { console.error('gravity incomplete: sync failed', e); out.syncErrors++ })
  if (!brevoReady()) return { ...out, mode, missing: 'BREVO_API_KEY' }

  const { data, error } = await db.rpc('gravity_reminders_claim', { p_limit: limit, p_only: only })
  if (error) throw new Error(error.message)
  const { data: brand } = await db.from('email_brand').select('footer_address').limit(1).maybeSingle()
  const address = String(brand?.footer_address || '') // the default text is not an address
  for (const j of (data || []) as Job[]) {
    // Every change below needs the row to still be ours.
    const set = (status: string, note?: string, extra: Record<string, unknown> = {}) => db.from('gravity_reminders').update({ status, error: note || null, ...extra }).eq('id', j.id).eq('status', 'sending')
    const again = async (note: string) => { const last = j.attempts >= 5; await set(last ? 'failed' : 'pending', note, last ? {} : { due_at: new Date(Date.now() + 10 * MIN).toISOString() }); out[last ? 'failed' : 'waiting']++ }
    let sending = false
    try {
      const cal = bookingState(await calBookingsSince(j.email, j.started_at), j)
      if (cal.state !== 'none') {
        await stopIncomplete([j.email], cal.state, cal.booking?.uid); await set('cancelled', cal.state); out.stopped++
        // The page never reported this booking, so the owner has not been told yet.
        if (cal.state === 'booked' && cal.booking) await handleQuantumBooking(cal.booking, { appliedAs: j.email, funnel: 'gravity' }).catch((e) => console.error('gravity incomplete: late booking', e))
        continue
      }
      if (await brevoOptedOut(j.email)) { await unsubscribe(j.email, 'brevo', 'brevo'); await set('cancelled', 'unsubscribed'); out.stopped++; continue }
      const token = finishToken(j.application_id)
      const mail = reminderEmail(j.step, { name: j.name, link: `${SITE}/gravity/apply${token ? `#finish=${token}` : ''}`, unsubscribe: unsubscribeUrl(j.email), address: address === 'The5th Consulting' ? '' : address })
      const { data: ready, error: e2 } = await db.rpc('gravity_reminder_ready', { p_id: j.id })
      if (e2) throw new Error(e2.message)
      if (!ready) { await set('cancelled', 'stopped before sending'); out.stopped++; continue }
      sending = true
      const r = await sendBrevo({ to: j.email, ...mail, key: j.id })
      if (r.result === 'sent') {
        await set('sent', undefined, { sent_at: new Date().toISOString(), provider_message_id: r.id }); out.sent++
        await logActivity(j.email, 'email', `Booking reminder ${j.step} of 5 sent`, mail.subject)
      } else if (r.result === 'unknown') { await set('unknown', r.error); out.failed++ } else await again(r.error || 'refused')
    } catch (e) {
      console.error('gravity incomplete: reminder failed', j.step, (e as Error).message)
      // Before the send it is safe to try again. After it, never.
      if (!sending) await again((e as Error).message.slice(0, 300))
    }
  }
  return { ...out, mode }
}
