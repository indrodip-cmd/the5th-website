/* ── cal.com integration helpers for the Carolina concierge ──
   Uses the cal.com v2 API. A single cal.com API key (starts with "cal_")
   authenticates via Bearer. Every function fails soft — on any error it
   returns a safe empty/negative result and logs, so the chat never breaks. */

const CAL_BASE = 'https://api.cal.com/v2'
const SLOTS_API_VERSION = '2024-09-04'
const BOOKINGS_API_VERSION = '2024-08-13'

export const CAL_PUBLIC_LINK = 'https://cal.com/indrodip-ghosh-ut1vxh/60min'

export function calKey(): string | null {
  return (
    process.env.CALCOM_API_KEY ||
    process.env.CAL_COM_API_KEY ||
    process.env.CAL_COM ||
    null
  )
}

function headers(apiVersion: string, key: string) {
  return {
    Authorization: `Bearer ${key}`,
    'cal-api-version': apiVersion,
    'Content-Type': 'application/json',
  }
}

export interface Slot {
  /** ISO 8601 start time, e.g. 2026-07-15T14:00:00.000Z */
  start: string
}

let cachedEventTypeId: number | null = null

/** Resolve the event type id to book against. Prefers an explicit env
    override, otherwise discovers the account's first event type. */
export async function getEventTypeId(): Promise<number | null> {
  const override = process.env.CALCOM_EVENT_TYPE_ID
  if (override && /^\d+$/.test(override)) return Number(override)
  if (cachedEventTypeId) return cachedEventTypeId

  const key = calKey()
  if (!key) return null
  try {
    const r = await fetch(`${CAL_BASE}/event-types`, {
      headers: headers('2024-06-14', key),
      cache: 'no-store',
    })
    if (!r.ok) return null
    const j = await r.json()
    const list: Array<{ id?: number; title?: string; slug?: string; lengthInMinutes?: number; length?: number }> =
      j?.data?.eventTypeGroups?.flatMap((g: { eventTypes?: unknown[] }) => g.eventTypes || []) ||
      j?.data ||
      []
    const matches = (e: { title?: string; slug?: string }, needle: string) =>
      `${e.title || ''} ${e.slug || ''}`.toLowerCase().includes(needle)
    // Prefer the "Free 1:1 Consultation" event, then any consultation, then 60min, then first.
    const chosen =
      list.find((e) => matches(e, 'consultation') && matches(e, 'free')) ||
      list.find((e) => matches(e, 'consultation')) ||
      list.find((e) => (e.lengthInMinutes || e.length) === 60) ||
      list[0]
    if (chosen?.id) {
      cachedEventTypeId = Number(chosen.id)
      return cachedEventTypeId
    }
    return null
  } catch (e) {
    console.error('calcom getEventTypeId failed', e)
    return null
  }
}

/** Fetch bookable slots between two dates for a given timezone.
    Returns up to `maxPerDay` slots per day, flattened and sorted. */
export async function getSlots(
  timeZone: string,
  daysAhead = 10,
  maxPerDay = 4
): Promise<Slot[]> {
  const key = calKey()
  const eventTypeId = await getEventTypeId()
  if (!key || !eventTypeId) return []

  const start = new Date()
  const end = new Date()
  end.setDate(end.getDate() + daysAhead)

  try {
    const url = new URL(`${CAL_BASE}/slots`)
    url.searchParams.set('eventTypeId', String(eventTypeId))
    url.searchParams.set('start', start.toISOString())
    url.searchParams.set('end', end.toISOString())
    url.searchParams.set('timeZone', timeZone || 'UTC')

    const r = await fetch(url.toString(), {
      headers: headers(SLOTS_API_VERSION, key),
      cache: 'no-store',
    })
    if (!r.ok) return []
    const j = await r.json()

    // v2 shape: { data: { "2026-07-15": [{ start }], ... } }
    const byDay: Record<string, Array<{ start: string }>> = j?.data || {}
    const out: Slot[] = []
    for (const day of Object.keys(byDay).sort()) {
      const daySlots = (byDay[day] || []).slice(0, maxPerDay)
      for (const s of daySlots) if (s?.start) out.push({ start: s.start })
    }
    return out
  } catch (e) {
    console.error('calcom getSlots failed', e)
    return []
  }
}

export interface BookingResult {
  ok: boolean
  bookingId?: number | string
  start?: string
  meetingUrl?: string
  error?: string
}

export interface CalBooking {
  uid: string
  title: string
  start: string
  end: string
  status: string
  name: string
  email: string
  timeZone: string
  meetingUrl?: string
  noShow: boolean
}

/* Normalise a raw cal.com v2 booking into our flat shape. */
function normalizeBooking(b: Record<string, unknown>): CalBooking | null {
  const start = (b.start || b.startTime) as string
  if (!start) return null
  const attendees = (b.attendees as Array<Record<string, unknown>>) || []
  const a = attendees[0] || {}
  const noShow = attendees.some((x) => x && ((x as { noShow?: boolean }).noShow === true || (x as { absent?: boolean }).absent === true)) // Cal.com's v2 API calls it "absent"
  return {
    uid: String(b.uid || b.id || ''),
    title: String(b.title || 'Strategy call'),
    start,
    end: String(b.end || b.endTime || start),
    status: String(b.status || 'accepted'),
    name: String(a.name || ''),
    email: String(a.email || '').toLowerCase(),
    timeZone: String(a.timeZone || 'UTC'),
    meetingUrl: (b.meetingUrl as string) || (typeof b.location === 'string' ? b.location : undefined),
    noShow,
  }
}

/* Fetch one page of bookings by status (upcoming | past | cancelled …). */
async function fetchBookings(key: string, status: string, take = 100): Promise<CalBooking[]> {
  try {
    const url = new URL(`${CAL_BASE}/bookings`)
    url.searchParams.set('status', status)
    url.searchParams.set('sortStart', status === 'past' ? 'desc' : 'asc')
    url.searchParams.set('take', String(take))
    const r = await fetch(url.toString(), { headers: headers(BOOKINGS_API_VERSION, key), cache: 'no-store' })
    if (!r.ok) return []
    const j = await r.json()
    const list: Array<Record<string, unknown>> = Array.isArray(j?.data) ? j.data : (j?.data?.bookings || [])
    return list.map(normalizeBooking).filter((x): x is CalBooking => !!x)
  } catch (e) {
    console.error('calcom fetchBookings failed', e)
    return []
  }
}

/* Fetch a single booking by its uid (cal.com appends the uid to its
   post-booking redirect). Returns the normalised booking or null. */
export async function getBookingByUid(uid: string): Promise<CalBooking | null> {
  const key = calKey()
  if (!key || !uid) return null
  try {
    const r = await fetch(`${CAL_BASE}/bookings/${encodeURIComponent(uid)}`, { headers: headers(BOOKINGS_API_VERSION, key), cache: 'no-store' })
    if (!r.ok) return null
    const j = await r.json()
    const data = j?.data || j
    return data ? normalizeBooking(data as Record<string, unknown>) : null
  } catch (e) {
    console.error('calcom getBookingByUid failed', e)
    return null
  }
}

/* Bookings that matter for someone who applied at `since`: any that are still ahead, and any made
   after they applied, cancelled ones too. Unlike the helpers above it throws when Cal.com cannot
   answer, so nobody is treated as "not booked" by mistake. */
export async function calBookingsSince(email: string, since: string): Promise<(CalBooking & { phone: string })[]> {
  const key = calKey()
  if (!key) throw new Error('Cal.com key missing')
  const from = +new Date(since) - 5 * 60000
  const read = async (q: Record<string, string>) => {
    const url = new URL(`${CAL_BASE}/bookings`)
    for (const [k, v] of Object.entries({ ...q, take: '100' })) url.searchParams.set(k, v)
    const r = await fetch(url.toString(), { headers: headers(BOOKINGS_API_VERSION, key), cache: 'no-store', signal: AbortSignal.timeout(12000) })
    if (!r.ok) throw new Error(`Cal.com ${r.status}`)
    const j = await r.json()
    const rows: unknown = Array.isArray(j?.data) ? j.data : j?.data?.bookings
    if (!Array.isArray(rows)) throw new Error('Cal.com sent no list')
    return rows as Record<string, unknown>[]
  }
  // The second read finds people who typed another email in the calendar, by their phone number.
  const rows = (await Promise.all([read({ attendeeEmail: email }), read({ afterCreatedAt: new Date(from).toISOString() })])).flat()
  const out = new Map<string, CalBooking & { phone: string }>()
  for (const r of rows) {
    const b = normalizeBooking(r)
    if (!b) continue
    const off = b.status === 'cancelled' || b.status === 'rejected'
    if (!(+new Date(String(r.createdAt || 0)) >= from || (!off && +new Date(b.end) > Date.now()))) continue
    const f = (r.bookingFieldsResponses || {}) as Record<string, unknown>, a = ((r.attendees as Record<string, unknown>[]) || [])[0] || {}
    out.set(b.uid, { ...b, phone: String(f.smsReminderNumber || f.attendeePhoneNumber || a.phoneNumber || '') })
  }
  return [...out.values()]
}

export interface BookingsOverview {
  configured: boolean
  totalBooked: number
  upcomingCount: number
  pastCount: number
  cancelledCount: number
  noShowCount: number
  upcoming: CalBooking[]
  past: CalBooking[]
  cancelled: CalBooking[]
}

/** Set of attendee emails (lowercased) who have a live booking — upcoming or
    past, excluding cancelled/rejected. Used by the workbook nurture campaign to
    stop nagging people who already booked their call. Empty set if cal.com is
    not configured or the API fails (fail-open: better to nudge than to block). */
export async function getBookedEmails(): Promise<Set<string>> {
  const key = calKey()
  const out = new Set<string>()
  if (!key) return out
  try {
    const [upcoming, past] = await Promise.all([fetchBookings(key, 'upcoming'), fetchBookings(key, 'past')])
    for (const b of [...upcoming, ...past]) {
      if (b.status === 'cancelled' || b.status === 'rejected') continue
      if (b.email) out.add(b.email.toLowerCase())
    }
  } catch { /* fail-open */ }
  return out
}

/** Live overview of the account's real bookings for the CRM dashboard. */
export async function getBookingsOverview(): Promise<BookingsOverview> {
  const key = calKey()
  if (!key) return { configured: false, totalBooked: 0, upcomingCount: 0, pastCount: 0, cancelledCount: 0, noShowCount: 0, upcoming: [], past: [], cancelled: [] }
  const [upcoming, past, cancelled] = await Promise.all([
    fetchBookings(key, 'upcoming'),
    fetchBookings(key, 'past'),
    fetchBookings(key, 'cancelled'),
  ])
  const live = (b: CalBooking) => b.status !== 'cancelled' && b.status !== 'rejected'
  const up = upcoming.filter(live)
  const pa = past.filter(live)
  const noShowCount = pa.filter((b) => b.noShow).length
  return {
    configured: true,
    totalBooked: up.length + pa.length,
    upcomingCount: up.length,
    pastCount: pa.length,
    cancelledCount: cancelled.length,
    noShowCount,
    upcoming: up,
    past: pa.slice(0, 20),
    cancelled: cancelled.slice(0, 20),
  }
}

/** Create a confirmed booking for the given attendee at `startISO`. */
export async function createBooking(opts: {
  startISO: string
  name: string
  email: string
  timeZone: string
  notes?: string
}): Promise<BookingResult> {
  const key = calKey()
  const eventTypeId = await getEventTypeId()
  if (!key || !eventTypeId) return { ok: false, error: 'booking_unavailable' }

  try {
    const r = await fetch(`${CAL_BASE}/bookings`, {
      method: 'POST',
      headers: headers(BOOKINGS_API_VERSION, key),
      body: JSON.stringify({
        start: opts.startISO,
        eventTypeId,
        attendee: {
          name: opts.name,
          email: opts.email,
          timeZone: opts.timeZone || 'UTC',
          language: 'en',
        },
        bookingFieldsResponses: opts.notes ? { notes: opts.notes } : undefined,
        metadata: { source: 'carolina-web-concierge' },
      }),
      cache: 'no-store',
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) {
      console.error('calcom createBooking non-ok', r.status, j)
      return { ok: false, error: j?.error?.message || `status_${r.status}` }
    }
    const data = j?.data || {}
    return {
      ok: true,
      bookingId: data.uid || data.id,
      start: data.start || opts.startISO,
      meetingUrl: data.meetingUrl || data.location,
    }
  } catch (e) {
    console.error('calcom createBooking failed', e)
    return { ok: false, error: 'exception' }
  }
}
