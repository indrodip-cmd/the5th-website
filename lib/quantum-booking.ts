/* Booking follow-through for the /quantum and /gravity funnels. When an applicant books, the
   booking, their phone and every application answer go on their CRM record, and
   the owner gets one "New appointment Booked" email with all of it.
   Safe to call repeatedly for the same booking: the page calls it right after
   booking and again on the thank-you page, and the daily sync covers the rest. */
import { Resend } from 'resend'
import { getBookingByUid, getBookingsOverview, type CalBooking } from '@/lib/calcom'
import { addNote, logActivity, normPhone, resolveOrCreateContact, updateContact } from '@/lib/crm'
import { upsertMeeting } from '@/lib/meetings'
import { notify } from '@/lib/notifications'
import { getSupabaseAdmin } from '@/lib/supabase'
import { stopIncomplete } from '@/lib/gravity-incomplete'
import { scheduleCallTexts, sendDueTexts } from '@/lib/gravity-texts'
import { sendCapi, splitName, type CapiUser } from '@/lib/meta-capi'

export const FROM = 'The5th Global Consulting <indrodip@10kroadmap.org>'
export const OWNER_TZ = 'Asia/Kolkata'
export const SITE = 'https://the5thglobal.consulting'
export const DONE = 'quantum_booking_notified'
export type Funnel = 'quantum' | 'gravity'
export const LEAD_TITLE = 'New lead — quantum-apply'
export const GRAVITY_TITLE = 'New lead — gravity-apply'
const LEAD_TITLES = [LEAD_TITLE, GRAVITY_TITLE]

/* This repository is public, so the recipient list lives in the database: vanguard_config,
   key booking_notify_emails, comma separated. (platform_settings is readable by anyone.) */
export async function recipients(): Promise<string[]> {
  const { data } = await getSupabaseAdmin().from('vanguard_config').select('value').eq('key', 'booking_notify_emails').maybeSingle()
  const raw = (typeof data?.value === 'string' && data.value) || process.env.ADMIN_EMAIL || 'indrodip@10kroadmap.org'
  return Array.from(new Set(raw.split(',').map((x) => x.trim().toLowerCase()).filter((x) => x.includes('@'))))
}

/* The form stores short labels; the email shows the question as it was asked. */
const QUESTIONS: Record<string, string> = {
  'Work': 'What do you do?',
  'Sells': 'What do you sell?',
  'In their words': 'In their own words: what they sell and who it is for',
  'Clients come from': 'How do clients find you right now?',
  'Country': 'Which country is your business in?',
  'Monthly income (USD)': 'How much money is your business making each month?',
  'Paying clients': 'Do you have paying clients right now?',
  'Monthly goal (USD)': 'How much do you want to make each month?',
  'Price per client (USD)': 'What is the price of your main offer?',
  'Can invest': 'Could you invest $3,000 in your business without stress?',
  'Obstacle': 'Which of these feels most like you right now?',
  'Start': 'Are you ready to start in January or February?',
  'Readiness (1-10)': 'From 1 to 10, how ready are you to change how your business runs?',
  'Heard via': 'Where did you first hear about us?',
  // Gravity form, the 14 questions in order
  'Stage': 'What best describes you right now?',
  'In their words, stage': 'In their own words',
  'Clients in 12 months': 'How many paying coaching clients have you had in the last 12 months?',
  'Coaching income': 'In a typical recent month, what does coaching bring in?',
  'Offer in their words': 'What do you help people with, and who is it for?',
  'How people find them': 'Where do people find you now, and what happens?',
  'Paid for help before': 'Have you paid for coaching, programs or done-for-you help before?',
  'What was missing': 'What did you try, and what was missing?',
  'Biggest block': 'What feels like the biggest block right now?',
  'Next 6 months': 'What would a good next 6 months look like for you?',
  'What would change': 'In your words, what changes if this works?',
  'Timeline': 'When do you want to fix this?',
  'Investment': 'The Collective is $1,197 for 3 months, $1,597 for 6 or $1,997 for 12. Could you invest at that level without stressing your household?',
  'Decision': 'Who else is part of this decision?',
  'Newsletter': 'Did they ask for the newsletter?',
  // Gravity form, the version before that
  'What they do': 'What do you do?',
  'Main problem': 'What is the biggest problem in your business right now?',
  'What it hurts': 'What is this problem hurting?',
  'How long': 'How long have you had this problem?',
  'Already tried': 'What have you already tried to fix it?',
  'Why it did not work': 'Why do you think it did not work?',
  'Importance (1-10)': 'How important is it to fix this in the next 30 to 90 days? (1 to 10)',
  'Their note': 'Is there anything I should know before our call?',
  'Business income each month': 'How much does your coaching business earn each month?',
  // Gravity form, earlier versions
  'Offer': 'What is your offer?',
  'Has clients': 'Do you have paying clients?',
  'Income range': 'How much does your business make each month right now?',
  'Monthly income (business, job, household)': 'How much money do you have coming in each month? (business, job and household income)',
  'Offer price': 'What does one client pay you?',
  'Invest': 'If it is the right fit for you, will you invest in your growth?',
  'Ready': 'Are you ready to start in the next 30 days?',
  'Texts': 'Can we text them?',
  'Came from': 'Which ad or link did they come from?',
  'Will show up': 'If you book a call, will you show up at the time you choose?',
}

export function parseAnswers(message: string): { phone: string; answers: [string, string][] } {
  let phone = ''
  const answers: [string, string][] = []
  for (const part of message.split(' | ')) {
    const at = part.indexOf(': ')
    if (at < 1) continue
    const k = part.slice(0, at).trim(), v = part.slice(at + 2).trim()
    if (k === 'Mobile') phone = v
    else if (QUESTIONS[k]) answers.push([QUESTIONS[k], v])
  }
  return { phone, answers }
}

/* How the Gravity form ended, read from the saved application. */
export type Outcome = { status: 'accepted' | 'rejected' | 'review'; reason: string } | null
export function parseOutcome(message: string): Outcome {
  const m = message.match(/\| Result: (?:(qualified for a call)|sent to the (?:quiz|free tools) \((\w+)\)|manual review \((\w+)\))\s*$/)
  return m ? { status: m[1] ? 'accepted' : m[3] ? 'review' : 'rejected', reason: m[2] || m[3] || '' } : null
}

export function when(iso: string, timeZone: string): string {
  const opts: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }
  try { return new Date(iso).toLocaleString('en-US', { ...opts, timeZone }) } catch { return new Date(iso).toLocaleString('en-US', { ...opts, timeZone: 'UTC' }) }
}
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/* One simple layout for every email to the owner: facts, buttons, then a second list. */
export function ownerEmail(o: { title: string; top: [string, string][]; buttons?: [string, string, string][]; listTitle: string; list: [string, string][]; none: string }) {
  const row = ([k, v]: [string, string]) => `<tr><td style="padding:12px 0;border-bottom:1px solid #E6E3DF"><div style="font-size:14px;color:#4F4B47">${esc(k)}</div><div style="font-size:17px;font-weight:600;color:#0A0A0A">${esc(v)}</div></td></tr>`
  const table = (rows: [string, string][]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(row).join('')}</table>`
  const btn = ([label, href, bg]: [string, string, string]) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 10px 0;padding:14px 22px;border-radius:8px;background:${bg};color:#0A0A0A;font-weight:700;text-decoration:none">${label}</a>`
  const buttons = o.buttons || []
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#F8F7F5;font-family:Arial,Helvetica,sans-serif;line-height:1.45"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 14px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:12px"><tr><td style="padding:28px 26px">
<h1 style="margin:0 0 14px;font-size:28px;line-height:1.2;color:#0A0A0A">${esc(o.title)}</h1>${table(o.top)}
<div style="margin:22px 0 14px">${buttons.map(btn).join('')}</div>
<h2 style="margin:18px 0 4px;font-size:21px;color:#0A0A0A">${esc(o.listTitle)}</h2>${o.list.length ? table(o.list) : `<p>${esc(o.none)}</p>`}
</td></tr></table></td></tr></table></body></html>`
  const text = [o.title, '', ...o.top.map(([k, v]) => `${k}: ${v}`), ...buttons.map(([l, h]) => `${l}: ${h}`), '', o.listTitle, '', ...(o.list.length ? o.list.map(([q, a]) => `${q}\n${a}\n`) : [o.none])].join('\n')
  return { html, text }
}

export function bookingEmail(b: CalBooking, phone: string, answers: [string, string][], crmUrl: string, funnel: Funnel = 'quantum', result = '') {
  const mine = when(b.start, OWNER_TZ), theirs = when(b.start, b.timeZone)
  const join = b.meetingUrl && /^https:\/\//.test(b.meetingUrl) ? b.meetingUrl : ''
  const top: [string, string][] = [['Your time', mine], [`Their time (${b.timeZone.replace(/_/g, ' ')})`, theirs], ['Name', b.name || '-'], ['Email', b.email || '-'], ['Phone', phone || '-']]
  if (result) top.push(['Form result', result])
  // Gravity adds the name and time to the subject, so each booking is its own email in the inbox.
  const subject = funnel === 'gravity' ? `New appointment Booked: ${b.name || b.email}, ${mine}` : 'New appointment Booked'
  return { subject, ...ownerEmail({ title: 'New appointment Booked', top, buttons: [...(join ? [['Join the call', join, '#FD7D52'] as [string, string, string]] : []), ['Open in CRM', crmUrl, '#EAF6B5']], listTitle: 'Their answers', list: answers, none: 'No application answers were found for this person.' }) }
}

/* What the Gravity form said about this person, including an earlier rejection they then changed. */
async function formResult(emails: string[]): Promise<string> {
  const { data } = await getSupabaseAdmin().from('crm_activities').select('detail').in('contact_email', emails.filter(Boolean)).eq('title', GRAVITY_TITLE)
    .gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString()).order('created_at', { ascending: false }).limit(20)
  const all = (data || []).map((x) => parseOutcome(String(x.detail || ''))).filter((x) => !!x)
  if (!all.length) return ''
  if (all[0].status === 'rejected') return `Rejected by the form (${all[0].reason}), but booked with a direct calendar link`
  if (all[0].status === 'review') return `Manual review (${all[0].reason}), booked with a calendar link`
  const before = all.find((x) => x.status === 'rejected')
  return before ? `Accepted, but only after changing an answer. First rejected for: ${before.reason}` : 'Accepted'
}

async function latestApplication(email: string): Promise<{ text: string; funnel?: Funnel }> {
  const { data } = await getSupabaseAdmin().from('crm_activities').select('detail,title')
    .eq('contact_email', email).in('title', LEAD_TITLES).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return { text: typeof data?.detail === 'string' ? data.detail : '', funnel: data ? (data.title === GRAVITY_TITLE ? 'gravity' : 'quantum') : undefined }
}
async function alreadyDone(uid: string): Promise<boolean> {
  const { data } = await getSupabaseAdmin().from('crm_activities').select('id').eq('type', DONE).eq('detail', uid).limit(1)
  return !!data?.length
}

/* appliedAs / answersText come from the visitor's browser. They only matter when
   Cal.com was given a different email or the form's own save did not get through. */
export async function handleQuantumBooking(b: CalBooking, opts: { appliedAs?: string; answersText?: string; funnel?: Funnel; capi?: CapiUser & { url?: string } } = {}): Promise<{ ok: boolean; status: string }> {
  if (!b.uid || !b.email) return { ok: false, status: 'incomplete_booking' }
  // First of all, the "finish your booking" emails stop.
  const off = b.status === 'cancelled' || b.status === 'rejected'
  await stopIncomplete([b.email, opts.appliedAs], off ? 'cancelled' : 'booked', b.uid)
  if (off || +new Date(b.start) < Date.now()) return { ok: false, status: 'not_upcoming' }
  // Meta Conversions API (Gravity pixel): only when a browser on the Gravity pages reported the
  // booking, never from the daily sweep. The event ID matches the thank-you page's pixel event.
  if (opts.capi && opts.funnel === 'gravity') {
    const { url, ...ctx } = opts.capi
    await sendCapi([{ name: 'Schedule', id: `sched.${b.uid}`, url, user: { ...ctx, ...splitName(b.name), email: b.email }, custom: { content_name: 'Gravity call' } }])
  }
  if (await alreadyDone(b.uid)) return { ok: true, status: 'already_sent' }

  let stored = await latestApplication(b.email)
  if (!stored.text && opts.appliedAs && opts.appliedAs !== b.email) stored = await latestApplication(opts.appliedAs)
  const funnel: Funnel = stored.funnel || opts.funnel || 'quantum'
  const { phone, answers } = parseAnswers(stored.text || opts.answersText || '')
  const contact = await resolveOrCreateContact({ email: b.email, name: b.name, source: `${funnel}-apply`, call_booked: true, booking_start: b.start })
  const contactId = (contact?.id as string) || ''

  // The email goes first, so a CRM problem can never hide a booking. Resend drops
  // a repeat with the same key, which covers two calls arriving together.
  const key = process.env.RESEND_API_KEY
  if (!key) { console.error('quantum booking: RESEND_API_KEY missing'); return { ok: false, status: 'email_not_configured' } }
  const mail = bookingEmail(b, phone, answers, contactId ? `${SITE}/admin/crm/${contactId}` : `${SITE}/admin/crm?q=${encodeURIComponent(b.email)}`, funnel, funnel === 'gravity' ? await formResult([b.email, opts.appliedAs || '']).catch(() => '') : '')
  const { error } = await new Resend(key).emails.send({ from: FROM, to: await recipients(), replyTo: b.email, ...mail }, { idempotencyKey: `quantum-booked/${b.uid}` })
  if (error) {
    // Same key, already handled by a parallel call: that call also writes the CRM records.
    if (/idempoten/i.test(`${error.name} ${error.message}`)) return { ok: true, status: 'already_sent' }
    console.error('quantum booking email failed', error); return { ok: false, status: 'email_failed' }
  }
  if (await alreadyDone(b.uid)) return { ok: true, status: 'already_sent' }
  await logActivity(b.email, DONE, 'Booking email sent', b.uid, { answers: Object.fromEntries(answers), start: b.start, funnel, applied_as: opts.appliedAs || b.email })

  // Independent steps: one failing must not lose the others. Answers first.
  const step = async (name: string, run: () => Promise<unknown>) => { try { await run() } catch (e) { console.error(`quantum booking: ${name} failed`, e) } }
  if (contactId) {
    await step('note', () => addNote(contactId, [`${funnel === 'gravity' ? 'Gravity' : 'Quantum'} call booked: ${when(b.start, OWNER_TZ)}`, phone ? `Phone: ${phone}` : '', '', ...answers.map(([q, a]) => `${q}\n${a}\n`)].join('\n').trim(), { author: 'system', pinned: true }))
    await step('phone', async () => {
      // Never move a number that already belongs to another contact.
      const p = normPhone(phone)
      if (!p || contact?.phone) return
      const { data: taken } = await getSupabaseAdmin().from('crm_contacts').select('id').eq('phone', p).limit(1)
      if (!taken?.length) await updateContact(contactId, { phone: p }, 'system')
    })
  }
  await step('meeting', () => upsertMeeting({
    provider: 'calcom', external_id: b.uid, contactEmail: b.email, contactName: b.name, title: b.title, starts_at: b.start, ends_at: b.end,
    status: 'upcoming', timezone: b.timeZone, join_url: b.meetingUrl, attendees: [{ name: b.name, email: b.email }], source: funnel, advanceStageKey: 'discovery_scheduled',
  }))
  // Texts go out only to people who gave their number on the Gravity form, which says what it is used for.
  if (funnel === 'gravity') await step('texts', async () => { if (await scheduleCallTexts(b, [b.email, opts.appliedAs || ''])) await sendDueTexts(5) })
  await notify('booking', `New appointment Booked: ${b.name || b.email}`, when(b.start, OWNER_TZ))
  return { ok: true, status: 'sent' }
}

export async function handleQuantumUid(uid: string, opts: { appliedAs?: string; answersText?: string; funnel?: Funnel; capi?: CapiUser & { url?: string } } = {}) {
  let b: CalBooking | null = null
  // A new booking can take a moment to be readable.
  for (let n = 0; n < 4 && !b; n++) { if (n) await new Promise((r) => setTimeout(r, 1500)); b = await getBookingByUid(uid) }
  return b ? handleQuantumBooking(b, opts) : { ok: false, status: 'not_found' }
}

/* Daily safety net: upcoming bookings by people who applied on /quantum or /gravity but
   closed the page before it could report the booking. */
export async function sweepQuantumBookings(): Promise<{ checked: number; sent: number }> {
  const { upcoming } = await getBookingsOverview()
  const since = new Date(Date.now() - 30 * 86400000).toISOString()
  let checked = 0, sent = 0
  for (const b of upcoming) {
    if (!b.email) continue
    const { data } = await getSupabaseAdmin().from('crm_activities').select('id').eq('contact_email', b.email).in('title', LEAD_TITLES).gte('created_at', since).limit(1)
    if (!data?.length) continue
    checked++
    if ((await handleQuantumBooking(b)).status === 'sent') sent++
  }
  return { checked, sent }
}
