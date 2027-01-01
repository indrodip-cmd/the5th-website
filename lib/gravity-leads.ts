/* Emails to the owner about the /gravity and /quantum forms: one for every person it turns away or
   leaves for a manual review,
   and a daily or weekly count that stays off until it is switched on.
   The switch is vanguard_config, key gravity_report: "off", "daily" or "weekly". */
import { createHash } from 'crypto'
import { Resend } from 'resend'
import { addNote, logActivity, normPhone, resolveContact, resolveOrCreateContact, updateContact } from '@/lib/crm'
import { getSupabaseAdmin } from '@/lib/supabase'
import { DONE, FROM, GRAVITY_TITLE, OWNER_TZ, SITE, ownerEmail, parseAnswers, parseOutcome, recipients, when } from '@/lib/quantum-booking'

const REJECTED = 'gravity_rejection_notified'
const DAY = 86400000
const WHY: Record<string, string> = {
  income: 'Coaching business earns less than $2,000 a month',
  invest: 'Will not invest in their growth',
  urgent: 'Fixing this is not important to them right now',
  offer: 'No offer yet',
  price: 'No offer yet',
  clients: 'No paying clients yet',
  ready: 'Not ready to start in the next 30 days',
  // The form for people with a job who want to coach (lib/gravity-qualify.ts)
  not_coaching: 'Wants extra income, not a coaching business',
  budget: 'Cannot pay for The Collective right now',
  curious: 'Just curious, no plan yet',
  no_income: 'No income from work right now',
  no_job: 'No job right now, retired or runs their own business',
  time: 'Has less than 2 hours a week',
  smaller_step: 'Would need a smaller first step',
  decision: 'Someone else is part of the decision',
  partner: 'Needs to talk with their partner first, and they decide together',
  later: 'Wants to start later, still researching',
  guarantee: 'Wrote about a guarantee in their own words',
  incomplete: 'An answer is missing',
}
const why = (reason: string) => WHY[reason] || reason || 'Unknown'

/* Marks a person in the CRM as accepted or rejected, with the reason, the phone number and
   every answer. The latest result replaces the earlier one. Their other tags stay. */
export async function saveApplication(x: { email: string; name: string; message: string; utm?: Record<string, string>; funnel?: 'gravity' | 'quantum' }): Promise<void> {
  const f = x.funnel || 'gravity', F = f === 'quantum' ? 'Quantum' : 'Gravity'
  const out = parseOutcome(x.message), { phone, answers } = parseAnswers(x.message)
  const before = await resolveContact({ email: x.email })
  const kept = ((before?.tags as string[]) || []).filter((t) => !t.startsWith(`${f}-`) && !t.startsWith('rejected-'))
  const tags = [`${f}-apply`, ...(out ? [`${f}-${out.status}`] : []), ...(out?.status === 'rejected' ? [`rejected-${out.reason}`] : [])]
  const contact = await resolveOrCreateContact({ email: x.email, name: x.name || undefined, ...x.utm, tags: [...tags, ...kept] }, { source: `${f}-apply` })
  const id = contact?.id as string | undefined
  if (!id) throw new Error('contact not saved')
  // Never move a number that already belongs to another contact, and never lower a stage someone has reached.
  const patch: Record<string, unknown> = {}, p = normPhone(phone)
  if (p && !contact?.phone) {
    const { data: taken } = await getSupabaseAdmin().from('crm_contacts').select('id').eq('phone', p).limit(1)
    if (!taken?.length) patch.phone = p
  }
  if (out?.status === 'accepted' && (!contact?.pipeline_stage || contact.pipeline_stage === 'new')) patch.pipeline_stage = 'qualified'
  if (Object.keys(patch).length) await updateContact(id, patch, 'system')
  const head = out?.status === 'rejected' ? `${F} form: REJECTED\nWhy: ${why(out.reason)}` : out?.status === 'review' ? `${F} form: MANUAL REVIEW\nWhy: ${why(out.reason)}` : `${F} form: ${out ? 'ACCEPTED' : 'saved'}`
  await addNote(id, [head, when(new Date().toISOString(), OWNER_TZ), phone ? `Phone: ${phone}` : '', '', ...answers.map(([q, a]) => `${q}\n${a}\n`)].join('\n').trim(), { author: 'system' })
}

async function send(mail: { subject: string; html: string; text: string }, key: string, replyTo?: string): Promise<void> {
  const api = process.env.RESEND_API_KEY
  if (!api) throw new Error('RESEND_API_KEY missing')
  const { error } = await new Resend(api).emails.send({ from: FROM, to: await recipients(), ...(replyTo ? { replyTo } : {}), ...mail }, { idempotencyKey: key })
  // A repeat of an email that was already accepted is not a failure.
  if (error && !/idempoten/i.test(`${error.name} ${error.message}`)) throw new Error(error.message)
}

export function rejectionEmail(x: { email: string; name: string; message: string; at: string }) {
  const { phone, answers } = parseAnswers(x.message), out = parseOutcome(x.message), reason = why(out?.reason || ''), review = out?.status === 'review'
  const title = review ? 'Please review this application' : 'Application Rejected'
  return {
    subject: `${title}: ${x.name || x.email} (${reason})`,
    ...ownerEmail({
      title,
      top: [['Why', reason], ['Date and time', when(x.at, OWNER_TZ)], ['Name', x.name || '-'], ['Email', x.email], ['Phone', phone || '-'], ['What happened', review ? 'They were told that you will read their application and email them. They did not see your calendar. Reply to this email to write to them.' : 'They were sent to the book checkout (/gravity/disqualification). They did not see your calendar.']],
      buttons: [['Open in CRM', `${SITE}/admin/crm?q=${encodeURIComponent(x.email)}`, '#EAF6B5']],
      listTitle: 'Their answers', list: answers, none: 'No answers were saved.',
    }),
  }
}

/* Does nothing for people who qualified. One email per person, reason and day. */
export async function notifyRejection(x: { email: string; name: string; message: string; at?: string }): Promise<boolean> {
  const out = parseOutcome(x.message)
  if (out?.status !== 'rejected' && out?.status !== 'review') return false
  const at = x.at || new Date().toISOString()
  const id = createHash('sha256').update(`${x.email}|${out.reason}|${at.slice(0, 10)}`).digest('hex').slice(0, 40)
  await send(rejectionEmail({ ...x, at }), `gravity-rejected/${id}`, x.email)
  await logActivity(x.email, REJECTED, 'Rejection email sent', out.reason)
  return true
}

type Act = { contact_email: string; type: string; title: string | null; detail: string | null; data: Record<string, unknown> | null; created_at: string }
async function activities(col: 'title' | 'type', value: string, from: string, to?: string): Promise<Act[]> {
  const all: Act[] = []
  for (let n = 0; n < 50; n++) {
    let q = getSupabaseAdmin().from('crm_activities').select('contact_email,type,title,detail,data,created_at').eq(col, value).gte('created_at', from)
    if (to) q = q.lt('created_at', to)
    const { data, error } = await q.order('created_at', { ascending: true }).range(n * 500, n * 500 + 499)
    if (error) throw new Error(error.message)
    all.push(...((data || []) as Act[]))
    if ((data || []).length < 500) break
  }
  return all
}

/* Safety net: rejections from the last three days whose email did not go out. */
export async function sweepRejections(): Promise<{ sent: number }> {
  const from = new Date(Date.now() - 3 * DAY).toISOString()
  const [leads, told] = await Promise.all([activities('title', GRAVITY_TITLE, from), activities('type', REJECTED, from)])
  let sent = 0
  for (const l of leads) {
    const out = parseOutcome(l.detail || '')
    if ((out?.status !== 'rejected' && out?.status !== 'review') || told.some((t) => t.contact_email === l.contact_email && t.detail === out.reason)) continue
    const { data: c } = await getSupabaseAdmin().from('crm_contacts').select('name').eq('email', l.contact_email).limit(1).maybeSingle()
    if (await notifyRejection({ email: l.contact_email, name: String(c?.name || ''), message: l.detail || '', at: l.created_at })) { sent++; told.push({ ...l, type: REJECTED, detail: out.reason }) }
  }
  return { sent }
}

/* Each person counts once, by the last result the form gave them. */
export function countLeads(leads: Pick<Act, 'contact_email' | 'detail'>[], booked: Pick<Act, 'contact_email' | 'data'>[]) {
  const last = new Map<string, NonNullable<ReturnType<typeof parseOutcome>>>()
  for (const l of leads) { const o = parseOutcome(l.detail || ''); if (o) last.set(l.contact_email, o) }
  const calls = booked.filter((b) => b.data?.funnel === 'gravity')
  const who = new Set(calls.flatMap((b) => [b.contact_email, String(b.data?.applied_as || '')]))
  const reasons: Record<string, number> = {}
  let accepted = 0, rejected = 0, review = 0, waiting = 0
  for (const [email, o] of last) {
    if (o.status === 'accepted') { accepted++; if (!who.has(email)) waiting++ }
    else if (o.status === 'review') review++
    else { rejected++; reasons[o.reason] = (reasons[o.reason] || 0) + 1 }
  }
  return { total: accepted + rejected + review, accepted, rejected, review, booked: calls.length, waiting, reasons }
}

export function reportEmail(mode: 'daily' | 'weekly', period: string, c: ReturnType<typeof countLeads>) {
  const title = mode === 'weekly' ? 'Your weekly leads' : 'Your daily leads'
  return {
    subject: `${title}: ${c.total} total, ${c.accepted} accepted, ${c.rejected} rejected`,
    ...ownerEmail({
      title,
      top: [['Dates', period], ['Total leads', String(c.total)], ['Accepted', String(c.accepted)], ['Rejected', String(c.rejected)], ['Waiting for your review', String(c.review)], ['Calls booked', String(c.booked)], ['Accepted, but no call booked yet', String(c.waiting)]],
      buttons: [['Open in CRM', `${SITE}/admin/crm`, '#EAF6B5']],
      listTitle: 'Why people were rejected', list: Object.entries(c.reasons).sort((a, b) => b[1] - a[1]).map(([k, n]) => [why(k), String(n)]), none: 'Nobody was rejected.',
    }),
  }
}

/* Whole days in India. Weekly goes out on Monday and covers Monday to Sunday. */
export function reportWindow(mode: 'daily' | 'weekly', now = new Date()): { from: Date; to: Date; period: string } | null {
  const IST = 5.5 * 3600000, local = new Date(now.getTime() + IST)
  if (mode === 'weekly' && local.getUTCDay() !== 1) return null
  const to = new Date(Math.floor(local.getTime() / DAY) * DAY - IST), from = new Date(to.getTime() - (mode === 'weekly' ? 7 : 1) * DAY)
  const d = (x: Date) => x.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: OWNER_TZ })
  return { from, to, period: mode === 'weekly' ? `${d(from)} to ${d(new Date(to.getTime() - 1))}` : d(from) }
}

/* Called once a day. Sends nothing unless the report has been switched on. */
export async function sendLeadReport(): Promise<{ report: string }> {
  const { data } = await getSupabaseAdmin().from('vanguard_config').select('value').eq('key', 'gravity_report').maybeSingle()
  const mode = data?.value
  if (mode !== 'daily' && mode !== 'weekly') return { report: 'off' }
  const w = reportWindow(mode)
  if (!w) return { report: 'not today' }
  const [leads, booked] = await Promise.all([activities('title', GRAVITY_TITLE, w.from.toISOString(), w.to.toISOString()), activities('type', DONE, w.from.toISOString(), w.to.toISOString())])
  await send(reportEmail(mode, w.period, countLeads(leads, booked)), `gravity-report/${mode}/${w.from.toISOString().slice(0, 10)}`)
  return { report: `${mode} sent` }
}
