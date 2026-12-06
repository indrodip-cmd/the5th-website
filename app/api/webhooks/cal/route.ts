import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { stopSelling, resumeSelling } from '@/lib/quiz/audit-mail'
import { cancelReminders, scheduleReminders } from '@/lib/wa-reminders'
import { upsertMeeting, setMeetingStatusByExternalId } from '@/lib/meetings'
import { getSupabaseAdmin } from '@/lib/supabase'

function logReceipt(eventType: string, status: string, signatureValid: boolean, payload?: unknown) {
  getSupabaseAdmin().from('integration_webhooks').insert({ provider: 'calcom', event_type: eventType, status, signature_valid: signatureValid, payload: payload ?? null, received_at: new Date().toISOString() }).then(() => {}, (e) => console.error('cal webhook log failed', e))
}

export const dynamic = 'force-dynamic'

/* cal.com webhook: stops the audit sales emails the instant someone books, and
   resumes them if that booking is cancelled (and they still have not booked or
   paid). Set up in cal.com: Settings > Developer > Webhooks > subscriber URL
   https://the5thglobal.consulting/api/webhooks/cal, events BOOKING_CREATED,
   BOOKING_RESCHEDULED, BOOKING_CANCELLED, with a secret saved as CAL_WEBHOOK_SECRET.
   Without the secret this endpoint ignores everything; the daily cron still stops
   emails by polling cal.com, so nothing breaks while it is being set up. */
export async function POST(req: NextRequest) {
  const secret = process.env.CAL_WEBHOOK_SECRET
  const raw = await req.text()
  if (!secret) { logReceipt('unknown', 'ignored', false); return NextResponse.json({ ok: true, ignored: 'CAL_WEBHOOK_SECRET not set' }) }
  const sig = req.headers.get('x-cal-signature-256') || ''
  const want = crypto.createHmac('sha256', secret).update(raw).digest('hex')
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) { logReceipt('unknown', 'rejected', false); return NextResponse.json({ error: 'bad signature' }, { status: 401 }) }

  try {
    const j = JSON.parse(raw)
    const ev = String(j?.triggerEvent || '')
    logReceipt(ev || 'unknown', 'processed', true, j)
    const emails: string[] = [...(j?.payload?.attendees || []).map((a: { email?: string }) => a?.email), j?.payload?.responses?.email?.value].filter((x: unknown): x is string => typeof x === 'string' && x.includes('@'))
    for (const e of emails) {
      if (ev === 'BOOKING_CREATED' || ev === 'BOOKING_RESCHEDULED' || ev === 'BOOKING_PAID') await stopSelling(e, 'cal_booking')
      else if (ev === 'BOOKING_CANCELLED' || ev === 'BOOKING_REJECTED') await resumeSelling(e, 'cal_booking')
    }
    // WhatsApp reminders: cancelled bookings stop; rescheduled bookings are re-planned
    // from the new start time (the new booking has a new uid, the old one is rescheduleUid).
    const pl = j?.payload || {}
    try {
      if (ev === 'BOOKING_CANCELLED' || ev === 'BOOKING_REJECTED') { if (pl.uid) await cancelReminders({ uid: String(pl.uid) }) }
      else if (ev === 'BOOKING_RESCHEDULED' && pl.rescheduleUid && pl.startTime) {
        const old = await cancelReminders({ uid: String(pl.rescheduleUid) })
        if (old.cancelled && old.to) await scheduleReminders({ email: old.email || emails[0] || '', name: String(pl.attendees?.[0]?.name || ''), phone: old.to, start: String(pl.startTime), uid: String(pl.uid || '') || null })
      }
    } catch (e) { console.error('wa reminders webhook failed', e) }

    // CRM pipeline: move the booking into the board instantly instead of
    // waiting on the cron poll (lib/meetings.syncCalcomBookings). Dedup by
    // provider+external_id (cal.com uid), so a reschedule just updates the row.
    try {
      if (pl.uid && (ev === 'BOOKING_CREATED' || ev === 'BOOKING_RESCHEDULED')) {
        const attendee = pl.attendees?.[0] || {}
        await upsertMeeting({
          provider: 'calcom', external_id: String(pl.uid),
          contactEmail: attendee.email || pl.responses?.email?.value || emails[0] || undefined,
          contactName: attendee.name || undefined,
          title: pl.title || 'Strategy call', starts_at: pl.startTime || undefined, ends_at: pl.endTime || undefined,
          status: 'upcoming', timezone: attendee.timeZone || undefined,
          attendees: pl.attendees || [], source: 'cal.com', advanceStageKey: 'discovery_scheduled',
        })
      } else if (pl.uid && (ev === 'BOOKING_CANCELLED' || ev === 'BOOKING_REJECTED')) {
        await setMeetingStatusByExternalId('calcom', String(pl.uid), 'cancelled')
      }
    } catch (e) { console.error('cal webhook pipeline sync failed', e) }

    return NextResponse.json({ ok: true, event: ev, emails: emails.length })
  } catch (e) { logReceipt('unknown', 'error', true); console.error('cal webhook parse failed', e); return NextResponse.json({ ok: true }) }
}
