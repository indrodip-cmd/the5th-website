/* WhatsApp reminder series for the India 1-1 consultation, sent straight through
   the Meta Cloud API (no third-party platform). Each reminder is a scheduled
   comm_messages row (channel whatsapp, source 'wa-reminder'); the queue worker
   at /api/cron/wa-queue delivers them when due. Opt-in is enforced by the comm
   engine (tag wa-optin). Off unless WA_REMINDERS_ENABLED=true. */
import { getSupabaseAdmin } from '@/lib/supabase'
import { sendMessage } from '@/lib/comm/engine'
import { normalizePhone } from '@/lib/whatsapp'

const IST_OFFSET_MS = 5.5 * 3600000
const HOUR = 3600000
export const WA_SOURCE = 'wa-reminder'

export type ReminderKind = 'confirmed' | 'daily' | 'h24' | 'h1' | 'm5' | 'now'
export interface Reminder { kind: ReminderKind; at: Date; template: string }

export function remindersEnabled(): boolean { return process.env.WA_REMINDERS_ENABLED === 'true' }

export function formatIst(d: Date): string {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(d).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase())
}

export function formatIstTime(d: Date): string {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(d).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase())
}

function countdown(ms: number): string {
  const days = Math.round(ms / (24 * HOUR))
  return days <= 1 ? '1 day' : `${days} days`
}

/* Pure schedule: which reminders fire, and when. Past times are dropped (except
   the confirmation, which is always immediate). Daily reminders go at 09:00 IST
   on each day after booking and before the call, only when the call is still
   more than 30 hours away, capped at 6. */
export function computeSchedule(start: Date, now = new Date()): Reminder[] {
  const out: Reminder[] = [{ kind: 'confirmed', at: now, template: 'consult_confirmed' }]
  const s = start.getTime()
  const add = (kind: ReminderKind, at: number, template: string) => { if (at > now.getTime() + 30000) out.push({ kind, at: new Date(at), template }) }
  add('h24', s - 24 * HOUR, 'consult_24h')
  add('h1', s - HOUR, 'consult_1h')
  add('m5', s - 5 * 60000, 'consult_5m')
  add('now', s, 'consult_now')
  // Daily 09:00 IST slots, strictly between booking and (start - 30h).
  const istNow = new Date(now.getTime() + IST_OFFSET_MS)
  let dayStart = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) - IST_OFFSET_MS  // 00:00 IST today in UTC ms
  let n = 0
  for (let i = 0; i < 40 && n < 6; i++, dayStart += 24 * HOUR) {
    const at = dayStart + 9 * HOUR
    if (at <= now.getTime() + 60000) continue
    if (at > s - 30 * HOUR) break
    out.push({ kind: 'daily', at: new Date(at), template: 'consult_daily' }); n++
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime())
}

function paramsFor(r: Reminder, name: string, start: Date, link: string): string[] {
  const first = (name || '').trim().split(/\s+/)[0] || 'there'
  const when = formatIst(start)
  switch (r.kind) {
    case 'confirmed': return [first, when, link]
    case 'daily': return [first, when, countdown(start.getTime() - r.at.getTime()), link]
    case 'h24': return [first, formatIstTime(start), link]
    case 'h1': return [first, formatIstTime(start), link]
    case 'm5': return [first, link]
    case 'now': return [first, link]
  }
}

export function joinLink(uid?: string | null): string {
  return uid ? `https://cal.com/booking/${uid}` : 'https://cal.com/indrodip-ghosh-ut1vxh/1-1-consultation'
}

/** Schedule the series for one booking. Replaces any pending reminders for the same uid. */
export async function scheduleReminders(i: { email: string; name: string; phone: string; start: string; uid?: string | null }): Promise<{ scheduled: number; skipped?: string }> {
  if (!remindersEnabled()) return { scheduled: 0, skipped: 'WA_REMINDERS_ENABLED is not true' }
  const phone = normalizePhone(i.phone)
  const start = new Date(i.start)
  if (phone.length < 10 || phone.length > 15 || Number.isNaN(start.getTime())) return { scheduled: 0, skipped: 'invalid phone or start' }
  if (start.getTime() <= Date.now()) return { scheduled: 0, skipped: 'start in the past' }
  const uid = i.uid || `start-${start.getTime()}`
  await cancelReminders({ uid })
  const link = joinLink(i.uid)
  let n = 0
  for (const r of computeSchedule(start)) {
    const immediate = r.kind === 'confirmed'
    const res = await sendMessage({
      channel: 'whatsapp', to: `+${phone}`, contactEmail: i.email, source: WA_SOURCE, priority: immediate ? 10 : 50,
      text: `[${r.template}]`, scheduledAt: immediate ? undefined : r.at.toISOString(),
      metadata: { booking_uid: uid, kind: r.kind, call_start: start.toISOString(), wa_template: { name: r.template, language: 'en', params: paramsFor(r, i.name, start, link) } },
    }).catch(() => null)
    if (res?.id) n++
  }
  return { scheduled: n }
}

/** Cancel every not-yet-sent reminder for a booking uid. Returns the first row's phone/name for re-scheduling. */
export async function cancelReminders(i: { uid: string }): Promise<{ cancelled: number; to?: string; email?: string }> {
  const db = getSupabaseAdmin()
  const { data } = await db.from('comm_messages').select('id,to_addr,contact_email').eq('source', WA_SOURCE).in('status', ['scheduled', 'queued']).filter('metadata->>booking_uid', 'eq', i.uid)
  const ids = (data || []).map((r) => r.id as string)
  if (ids.length) await db.from('comm_messages').update({ status: 'cancelled', updated_at: new Date().toISOString() }).in('id', ids)
  const first = data?.[0]
  return { cancelled: ids.length, to: first ? String(first.to_addr).replace(/^whatsapp:/, '') : undefined, email: (first?.contact_email as string) || undefined }
}

/** Time-critical reminders that are too late to be useful are cancelled instead of sent. */
export async function expireStaleReminders(maxLateMin = 12): Promise<number> {
  const db = getSupabaseAdmin()
  const cutoff = new Date(Date.now() - maxLateMin * 60000).toISOString()
  const { data } = await db.from('comm_messages').update({ status: 'cancelled', error: 'stale: missed its send window', updated_at: new Date().toISOString() })
    .eq('source', WA_SOURCE).in('status', ['scheduled', 'queued']).lt('scheduled_at', cutoff).select('id')
  return data?.length || 0
}
