/* Universal meeting reminders — email, for every booked meeting regardless of
   source (Cal.com, Zoom, Fathom-matched, manual). WhatsApp stays opportunistic:
   reused as-is from lib/wa-reminders.ts only for contacts who already have a
   phone and the wa-optin tag, so it's safe to call on every meeting (the comm
   engine suppresses anyone not opted in). Delivered via the same scheduled
   comm_messages + /api/cron/wa-queue pipeline wa-reminders already proves.
   Email reminders are on by default; set MEETING_EMAIL_REMINDERS_ENABLED=false
   to turn them off. */
import { getSupabaseAdmin } from '@/lib/supabase'
import { sendMessage } from '@/lib/comm/engine'
import { scheduleReminders as scheduleWaReminders, cancelReminders as cancelWaReminders } from '@/lib/wa-reminders'

const HOUR = 3600000
export const MEETING_REMINDER_SOURCE = 'meeting-reminder'

export function emailRemindersEnabled(): boolean { return process.env.MEETING_EMAIL_REMINDERS_ENABLED !== 'false' }

function fmt(d: Date, tz?: string | null): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(d)
}

/** Cancel any not-yet-sent email reminders for a meeting (dedup before rescheduling). */
export async function cancelEmailReminders(meetingId: string): Promise<number> {
  const db = getSupabaseAdmin()
  const { data } = await db.from('comm_messages').select('id')
    .eq('source', MEETING_REMINDER_SOURCE).in('status', ['scheduled', 'queued']).filter('metadata->>meeting_id', 'eq', meetingId)
  const ids = (data || []).map((r) => r.id as string)
  if (ids.length) await db.from('comm_messages').update({ status: 'cancelled', updated_at: new Date().toISOString() }).in('id', ids)
  return ids.length
}

/** Schedule 24h + 1h email reminders for an upcoming meeting. Replaces any pending ones for the same meeting. */
export async function scheduleEmailReminders(meetingId: string, email: string, name: string | null, title: string, startsAt: string, joinUrl: string | null, tz: string | null): Promise<{ scheduled: number }> {
  await cancelEmailReminders(meetingId)
  if (!emailRemindersEnabled() || !email) return { scheduled: 0 }
  const start = new Date(startsAt)
  if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) return { scheduled: 0 }
  const first = (name || '').trim().split(/\s+/)[0] || 'there'
  const when = fmt(start, tz)
  const slots: Array<{ at: number; label: string }> = [
    { at: start.getTime() - 24 * HOUR, label: 'tomorrow' },
    { at: start.getTime() - HOUR, label: 'in an hour' },
  ]
  let n = 0
  for (const s of slots) {
    if (s.at <= Date.now() + 60000) continue
    const html = `<p>Hi ${first},</p><p>Reminder: your "${title}" is ${s.label} — <strong>${when}</strong>.</p>${joinUrl ? `<p><a href="${joinUrl}">Join here</a></p>` : ''}`
    const res = await sendMessage({
      channel: 'email', to: email, contactEmail: email, source: 'system', priority: 50,
      subject: `Reminder: ${title} ${s.label}`, html, scheduledAt: new Date(s.at).toISOString(),
      metadata: { meeting_id: meetingId, kind: s.label },
    }).catch(() => null)
    if (res?.id) n++
  }
  return { scheduled: n }
}

/** Opportunistic WhatsApp reminders, reusing the existing opted-in reminder engine. */
export async function scheduleWhatsappReminders(meetingId: string, email: string, name: string, phone: string, startsAt: string): Promise<void> {
  await scheduleWaReminders({ email, name, phone, start: startsAt, uid: `meeting-${meetingId}` }).catch(() => {})
}
export async function cancelWhatsappReminders(meetingId: string): Promise<void> {
  await cancelWaReminders({ uid: `meeting-${meetingId}` }).catch(() => {})
}
