import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { getBookingByUid } from '@/lib/calcom'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1')

/* Calendar file for the /quantum thank-you page. Served from here rather than
   built in the browser because iPhones and in-app browsers often refuse
   generated files. Uses the live booking, so the time always matches Cal.com. */
export async function GET(req: NextRequest) {
  const lim = await limit(`quantum-ics:ip:${clientIp(req)}`, 30, 600)
  if (!lim.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a moment.' }, { status: 429 })

  const uid = (new URL(req.url).searchParams.get('uid') || '').trim()
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(uid)) return NextResponse.json({ error: 'invalid_booking' }, { status: 400 })
  const b = await getBookingByUid(uid)
  if (!b) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const url = b.meetingUrl && /^https:\/\//.test(b.meetingUrl) ? b.meetingUrl : ''
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The5th Global Consulting//Quantum//EN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${uid}@the5thglobal.consulting`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(b.start)}`, `DTEND:${stamp(b.end)}`,
    `SUMMARY:${esc('Your call with Indrodip')}`,
    `DESCRIPTION:${esc(`Your one-to-one call about your 16-page plan.${url ? `\nJoin: ${url}` : ''}`)}`,
    `LOCATION:${esc(url || 'Online')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Your call starts in 30 minutes', 'TRIGGER:-PT30M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
  return new NextResponse(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="call-with-indrodip.ics"',
      'Cache-Control': 'private, no-store',
    },
  })
}
