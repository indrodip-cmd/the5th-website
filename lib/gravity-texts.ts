/* Text messages (Twilio) for the /gravity funnel.
   Every message is a row in text_jobs. A database timer calls /api/cron/gravity-texts
   when one is due, and the booking is read again from Cal.com right before sending,
   so nobody is reminded about a call that was moved or cancelled.
   Nothing is sent unless the person gave their number under the notice on the form, has not replied STOP,
   and TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER are set. */
import { getBookingByUid, getBookingsOverview, type CalBooking } from '@/lib/calcom'
import { getProvider } from '@/lib/comm/providers'
import { getSupabaseAdmin } from '@/lib/supabase'

const MIN = 60000, HOUR = 60 * MIN
const SITE = 'https://the5thglobal.consulting'
export type TextKind = 'confirm' | 'h24' | 'h4' | 'h1' | 'noshow' | 'abandon1' | 'abandon2'
/* How late a message may still go out before it stops being useful. */
const LATE: Record<TextKind, number> = { confirm: 2 * HOUR, h24: 2 * HOUR, h4: HOUR, h1: 25 * MIN, noshow: 48 * HOUR, abandon1: 14 * HOUR, abandon2: 14 * HOUR }

type Job = { id: string; kind: TextKind; email: string; name: string | null; phone: string; timezone: string | null; booking_uid: string | null; call_start: string | null; due_at: string; expires_at: string; attempts: number }

export const cleanPhone = (v: string): string => { const d = String(v || '').replace(/^whatsapp:/, '').replace(/\D/g, ''); return d.length >= 8 && d.length <= 15 ? `+${d}` : '' }
const goodZone = (tz?: string | null): string => { try { if (tz) { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz } } catch { /* unknown zone */ } return 'America/New_York' }

export function textKeyword(body: string): 'stop' | 'start' | null {
  const w = body.trim().toUpperCase().replace(/[^A-Z]/g, '')
  if (['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT', 'REVOKE', 'OPTOUT'].includes(w)) return 'stop'
  return ['START', 'UNSTOP'].includes(w) ? 'start' : null
}

/* Fails closed: if the list cannot be read, treat the number as opted out. */
export async function isOptedOut(phone: string): Promise<boolean> {
  const p = cleanPhone(phone)
  if (!p) return false
  const { data, error } = await getSupabaseAdmin().from('text_optouts').select('phone').eq('phone', p).limit(1)
  if (error) { console.error('opt-out list unreadable', error.message); return true }
  return !!data?.length
}
export async function optOut(phone: string, channel: string): Promise<void> {
  const p = cleanPhone(phone)
  if (!p) return
  const db = getSupabaseAdmin()
  const { error } = await db.from('text_optouts').upsert({ phone: p, channel, created_at: new Date().toISOString() }, { onConflict: 'phone' })
  await db.from('text_jobs').update({ status: 'cancelled', error: 'replied STOP' }).eq('phone', p).eq('status', 'pending')
  if (error) throw new Error(error.message)
}
export async function optIn(phone: string): Promise<void> {
  const p = cleanPhone(phone)
  if (p) await getSupabaseAdmin().from('text_optouts').delete().eq('phone', p)
}

/* 8am to 9pm where the person lives. */
export function localHour(at: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(at))
}
export function nextAllowed(at: Date, timeZone: string): Date {
  const d = new Date(at)
  for (let n = 0; n < 96; n++) { const h = localHour(d, timeZone); if (h >= 8 && h < 21) return d; d.setTime(d.getTime() + 15 * MIN) }
  return at
}

function row(kind: TextKind, due: Date, x: { email: string; name: string; phone: string; timezone: string; uid?: string; start?: string; expires?: Date }) {
  return { kind, email: x.email, name: x.name || null, phone: x.phone, timezone: x.timezone, booking_uid: x.uid || null, call_start: x.start || null, due_at: due.toISOString(), expires_at: (x.expires || new Date(due.getTime() + LATE[kind])).toISOString(), status: 'pending', dedupe: `${x.uid || x.email}:${kind}` }
}

/* Called when the form is sent: stores the consent and plans the two "you did not pick a time" texts. */
export async function recordGravityLead(i: { email: string; name: string; phone: string; agreed: boolean; text: string; timezone: string; userAgent: string }): Promise<void> {
  const phone = cleanPhone(i.phone)
  if (!phone) return
  const db = getSupabaseAdmin(), timezone = goodZone(i.timezone)
  const { error } = await db.from('text_consents').insert({ email: i.email, phone, agreed: i.agreed, wording: i.text, page: '/gravity/apply', timezone, user_agent: i.userAgent })
  if (error) throw new Error(error.message)
  // A new form replaces what was planned from an older one.
  await db.from('text_jobs').delete().eq('email', i.email).in('kind', ['abandon1', 'abandon2']).eq('status', 'pending')
  if (!i.agreed) return
  const now = Date.now(), first = nextAllowed(new Date(now + HOUR), timezone), second = nextAllowed(new Date(Math.max(now + 24 * HOUR, first.getTime() + 12 * HOUR)), timezone)
  await db.from('text_jobs').upsert([row('abandon1', first, { ...i, phone, timezone }), row('abandon2', second, { ...i, phone, timezone })], { onConflict: 'dedupe', ignoreDuplicates: true })
}

/* Called once a booking is confirmed by Cal.com. Safe to call again for the same booking. */
export async function scheduleCallTexts(b: CalBooking, emails: string[]): Promise<number> {
  const db = getSupabaseAdmin(), list = Array.from(new Set(emails.map((e) => e.toLowerCase()).filter(Boolean)))
  await db.from('text_jobs').update({ status: 'cancelled', error: 'booked a call' }).in('email', list).in('kind', ['abandon1', 'abandon2']).eq('status', 'pending')
  const { data: c } = await db.from('text_consents').select('phone,agreed,timezone').in('email', list).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (!c?.agreed || await isOptedOut(c.phone as string)) return 0
  const start = new Date(b.start), end = new Date(b.end || b.start), now = Date.now(), timezone = goodZone(b.timeZone || (c.timezone as string))
  const base = { email: b.email, name: b.name, phone: c.phone as string, timezone, uid: b.uid, start: start.toISOString() }
  const rows = [row('confirm', new Date(now), base)]
  for (const [kind, h] of [['h24', 24], ['h4', 4], ['h1', 1]] as [TextKind, number][]) {
    const at = new Date(start.getTime() - h * HOUR), hr = localHour(at, timezone)
    // Not right after the confirmation, and not at night. One hour before an early call is fine from 6am.
    if (at.getTime() > now + 45 * MIN && hr >= (kind === 'h1' ? 6 : 8) && hr < 21) rows.push(row(kind, at, base))
  }
  // Sent only if the call is marked as a no-show in Cal.com within two days.
  rows.push(row('noshow', new Date(end.getTime() + 15 * MIN), base))
  const { error } = await db.from('text_jobs').upsert(rows, { onConflict: 'dedupe', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
  return rows.length
}

export function wording(j: Pick<Job, 'kind' | 'name' | 'booking_uid' | 'timezone'>, start?: Date): string {
  const hi = (j.name || '').trim().split(/\s+/)[0].slice(0, 20), tz = goodZone(j.timezone)
  const day = start ? start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz }) : ''
  const time = start ? start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz, timeZoneName: 'short' }).replace(/\u202f/g, ' ') : ''
  const change = `https://cal.com/booking/${j.booking_uid || ''}`, apply = `${SITE}/gravity/apply`, h = hi ? `Hi ${hi}, ` : 'Hi, '
  const s: Record<TextKind, string> = {
    confirm: `${h}your call with Indrodip is booked: ${day}, ${time}. Change it here: ${change}`,
    h24: `${h}your call with Indrodip is tomorrow, ${time}. Need another time? ${change}`,
    h4: `${h}your call with Indrodip is today, ${time}. Have your prices and last month's numbers near you.`,
    h1: `${h}your call with Indrodip starts in 1 hour. Your join link: ${change}`,
    noshow: `${h}we missed you on your call. No problem. You can pick a new time here: ${apply}`,
    abandon1: `${h}you qualify for the free call with Indrodip, but you have not picked a time yet. Pick one here: ${apply}`,
    abandon2: `${h}your free call and 16-page audit are still open to you. Pick a time here: ${apply} This is our last text about it.`,
  }
  return `The5th Global: ${s[j.kind]} Reply STOP to stop.`
}

/* The database timer calls this only when something is due. */
export async function sendDueTexts(limit = 25): Promise<{ sent: number; skipped: number; waiting: number; off?: boolean }> {
  const db = getSupabaseAdmin(), out = { sent: 0, skipped: 0, waiting: 0 }
  const iso = () => new Date().toISOString()
  await db.from('text_jobs').update({ status: 'missed', error: 'too late to be useful' }).eq('status', 'pending').lt('expires_at', iso())
  const twilio = getProvider('twilio')
  if (!twilio || !(await twilio.isConfigured())) {
    // Not connected yet: look again in half an hour instead of every few minutes.
    await db.from('text_jobs').update({ due_at: new Date(Date.now() + 30 * MIN).toISOString() }).eq('status', 'pending').lte('due_at', iso())
    return { ...out, off: true }
  }
  const { data } = await db.from('text_jobs').select('*').eq('status', 'pending').lte('due_at', iso()).order('due_at').limit(limit)
  let upcoming: CalBooking[] | null = null
  const bookings = async () => (upcoming ??= (await getBookingsOverview()).upcoming)
  for (const j of (data || []) as Job[]) {
    const set = (status: string, error?: string, extra: Record<string, unknown> = {}) => db.from('text_jobs').update({ status, error: error || null, ...extra }).eq('id', j.id)
    try {
      // Claim it, so two runs can never send the same text.
      const { data: mine } = await db.from('text_jobs').update({ status: 'sending', attempts: j.attempts + 1 }).eq('id', j.id).eq('status', 'pending').select('id')
      if (!mine?.length) continue
      if (await isOptedOut(j.phone)) { await set('cancelled', 'replied STOP'); out.skipped++; continue }
      let start: Date | undefined
      if (j.booking_uid) {
        const b = await getBookingByUid(j.booking_uid)
        if (!b) { await set('pending', 'booking not readable yet', { due_at: new Date(Date.now() + 5 * MIN).toISOString() }); out.waiting++; continue }
        start = new Date(b.start)
        const gone = b.status === 'cancelled' || b.status === 'rejected'
        if (gone || (j.call_start && start.getTime() !== +new Date(j.call_start))) {
          await db.from('text_jobs').update({ status: 'cancelled', error: 'call was moved or cancelled' }).eq('booking_uid', j.booking_uid).in('status', ['pending', 'sending'])
          // Moved to a new time: Cal.com makes a new booking, which gets its own reminders.
          const next = (await bookings()).find((x) => x.email === j.email && x.uid !== j.booking_uid)
          if (next) await scheduleCallTexts(next, [j.email])
          out.skipped++; continue
        }
        if (j.kind === 'noshow' && !b.noShow) { await set('pending', undefined, { due_at: new Date(Date.now() + 30 * MIN).toISOString(), attempts: j.attempts }); out.waiting++; continue }
        if (j.kind !== 'noshow' && start.getTime() < Date.now()) { await set('missed', 'call already started'); out.skipped++; continue }
      } else if ((await bookings()).some((x) => x.email === j.email)) { await set('cancelled', 'booked a call'); out.skipped++; continue }
      if (j.kind.startsWith('abandon') || j.kind === 'noshow') {
        const at = nextAllowed(new Date(), goodZone(j.timezone))
        if (at.getTime() > Date.now() + MIN) { await set('pending', undefined, { due_at: at.toISOString(), attempts: j.attempts }); out.waiting++; continue }
      }
      const text = wording(j, start), r = await twilio.send({ to: j.phone, from: '', text })
      if (!r.ok) {
        const again = j.attempts < 2
        await set(again ? 'pending' : 'failed', r.error || 'send failed', again ? { due_at: new Date(Date.now() + 5 * MIN).toISOString() } : {})
        out.waiting++; continue
      }
      await set('sent', undefined, { sent_at: iso() })
      out.sent++
      const { data: c } = await db.from('crm_contacts').select('id').eq('email', j.email).maybeSingle()
      await db.from('comm_messages').insert({ channel: 'sms', provider: 'twilio', provider_message_id: r.id || null, direction: 'outbound', to_addr: j.phone, body: text, status: 'sent', sent_at: iso(), contact_id: (c?.id as string) || null, contact_email: j.email, source: `gravity-${j.kind}` })
    } catch (e) { console.error('gravity text failed', j.kind, e) }
  }
  return out
}
