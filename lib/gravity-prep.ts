/* The five questions on /gravity/thank-you. They are asked after the booking, so nobody has to type
   anything to get a time. The answers go on the CRM record and to the owner in one email.
   Whoever sends them only names a booking: who it belongs to is read back from Cal.com. */
import { createHash } from 'node:crypto'
import { Resend } from 'resend'
import { getBookingByUid } from '@/lib/calcom'
import { addNote, logActivity, resolveOrCreateContact } from '@/lib/crm'
import { FROM, OWNER_TZ, SITE, ownerEmail, recipients, when } from '@/lib/quantum-booking'
import { getSupabaseAdmin } from '@/lib/supabase'
import { sanitizeText } from '@/lib/validation'

export const PREP = 'gravity_prep'
const MAX_SAVES = 8
/* Key sent by the page, and the question as it was asked. */
const QUESTIONS: [string, string][] = [
  ['offer', 'Who would you love to help, and with what?'],
  ['clear', 'How clear is your offer right now?'],
  ['why', 'What makes you want this now?'],
  ['change', 'In your words, what would this change for you?'],
  ['fear', 'What scares you most about starting?'],
  ['paid', 'How much have you already spent on courses, coaching or certificates?'],
  ['tried', 'What was missing?'],
]

export function readPrep(raw: unknown): [string, string][] {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return QUESTIONS.map(([k, q]): [string, string] => [q, typeof a[k] === 'string' ? sanitizeText(a[k], 500) : '']).filter(([, v]) => v)
}

export async function savePrep(uid: string, raw: unknown): Promise<{ ok: boolean; status: string }> {
  const answers = readPrep(raw)
  if (!answers.length) return { ok: false, status: 'empty' }
  const b = await getBookingByUid(uid)
  if (!b?.email) return { ok: false, status: 'not_found' }
  if (b.status === 'cancelled' || b.status === 'rejected' || +new Date(b.start) + 3 * 3600000 < Date.now()) return { ok: false, status: 'not_upcoming' }

  const hash = createHash('sha256').update(JSON.stringify(answers)).digest('hex').slice(0, 24)
  const { data: before } = await getSupabaseAdmin().from('crm_activities').select('data').eq('type', PREP).eq('detail', uid).limit(MAX_SAVES)
  if (before?.some((x) => (x.data as { hash?: string } | null)?.hash === hash)) return { ok: true, status: 'already_saved' }
  if ((before?.length || 0) >= MAX_SAVES) return { ok: false, status: 'too_many' }

  const again = !!before?.length
  const title = again ? 'Call prep answers, updated' : 'Call prep answers'
  const time = when(b.start, OWNER_TZ)
  let contactId = '', noted = false, mailed = false
  try {
    contactId = String((await resolveOrCreateContact({ email: b.email, name: b.name }))?.id || '')
    if (contactId) noted = !!(await addNote(contactId, [`${title}: ${time}`, '', ...answers.map(([q, a]) => `${q}\n${a}\n`)].join('\n').trim(), { author: 'system', pinned: true }))
  } catch (e) { console.error('gravity prep: CRM failed', e) }

  const key = process.env.RESEND_API_KEY
  if (key) try {
    const top: [string, string][] = [['Your time', time], ['Name', b.name || '-'], ['Email', b.email]]
    // The page promises no guaranteed income, so this has to be cleared up on the call.
    if (answers.some(([, a]) => /\bguarante/i.test(a))) top.push(['Please note', 'They wrote about a guarantee. Clear this up at the start of the call.'])
    const mail = ownerEmail({ title, top, buttons: [['Open in CRM', contactId ? `${SITE}/admin/crm/${contactId}` : `${SITE}/admin/crm?q=${encodeURIComponent(b.email)}`, '#EAF6B5']], listTitle: 'What they wrote after booking', list: answers, none: '' })
    const { error } = await new Resend(key).emails.send({ from: FROM, to: await recipients(), replyTo: b.email, subject: `${title}: ${b.name || b.email}, ${time}`, ...mail }, { idempotencyKey: `gravity-prep/${uid}/${hash}` })
    if (error) console.error('gravity prep email failed', error)
    mailed = !error
  } catch (e) { console.error('gravity prep email failed', e) }
  if (!noted && !mailed) return { ok: false, status: 'failed' }
  await logActivity(b.email, PREP, title, uid, { hash, answers: Object.fromEntries(answers) })
  return { ok: true, status: 'saved' }
}
