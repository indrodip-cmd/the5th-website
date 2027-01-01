import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeText } from '@/lib/validation'
import { upsertContact, logActivity } from '@/lib/crm'
import { emitEvent } from '@/lib/events'
import { identify } from '@/lib/identity'
import { checkEmailQuality } from '@/lib/email-quality'
import { recordGravityLead } from '@/lib/gravity-texts'
import { addGravityReader } from '@/lib/beehiiv'
import { startIncomplete } from '@/lib/gravity-incomplete'
import { parseAnswers, parseOutcome } from '@/lib/quantum-booking'
import { notifyRejection, saveApplication } from '@/lib/gravity-leads'
import { sendCapi, readBrowserMeta, requestContext, splitName, gravityQualifies, type CapiEvent } from '@/lib/meta-capi'

export const dynamic = 'force-dynamic'

/* Universal lead intake — any form or page on the site can POST here and the
   lead lands in the native CRM (crm_contacts, via the contact engine) with a
   source + tags, so every lead is unified in one pipeline. Public + rate-limited. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = await limit(`leadcap:ip:${ip}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many submissions. Please wait a moment.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })

  const b = await req.json().catch(() => ({}))
  const email = String(b?.email || '').trim().toLowerCase()
  if (!isValidEmail(email)) return NextResponse.json({ error: 'A valid email is required.' }, { status: 400 })

  const name = sanitizeText(b?.name, 120) || null
  const source = sanitizeText(b?.source, 40) || 'website'
  // The Quantum and Gravity forms check the email themselves; this catches anyone who got past it.
  if (source === 'quantum-apply' || source === 'gravity-apply') {
    const verdict = await checkEmailQuality(email)
    if (!verdict.ok && verdict.reason !== 'check') return NextResponse.json({ error: 'Please use a real email address.', reason: verdict.reason }, { status: 422 })
  }
  const interest = sanitizeText(b?.interest, 200) || null
  const message = sanitizeText(b?.message, source === 'gravity-apply' ? 5000 : 2000)
  const tags = Array.isArray(b?.tags) ? b.tags.slice(0, 10).map((t: unknown) => sanitizeText(t, 40)).filter(Boolean) : []
  const finalTags = Array.from(new Set([source, ...tags])).filter(Boolean)

  const ad = (source === 'gravity-apply' && b?.ad && typeof b.ad === 'object' ? b.ad : {}) as Record<string, unknown>
  const utm = Object.fromEntries((['utm_source', 'utm_medium', 'utm_campaign'] as const).map((k) => [k, sanitizeText(ad[k], 150)]).filter(([, v]) => v))
  if (source === 'gravity-apply' || source === 'quantum-apply') await saveApplication({ email, name: name || '', message, utm, funnel: source === 'quantum-apply' ? 'quantum' : 'gravity' }).catch((e) => console.error('application contact failed', e))
  else await upsertContact(email, { name, source, interest, tags: finalTags })
  await logActivity(email, 'lead', `New lead — ${source}`, message || interest || undefined)
  // The owner is told about everyone the Gravity or Quantum form turns away. A missed Gravity email is picked up again by the timer.
  if (source === 'gravity-apply' || source === 'quantum-apply') await notifyRejection({ email, name: name || '', message }).catch((e) => console.error('rejection email failed', e))
  // Accepted but not booked yet: starts the "finish your booking" reminders. A booking stops them.
  if (source === 'gravity-apply' && parseOutcome(message || '')?.status === 'accepted' && gravityQualifies(message || '')) {
    const income = (message || '').match(/Business income each month: ([^|]+)/)?.[1].trim()
    await startIncomplete({ email, name: name || '', phone: parseAnswers(message || '').phone, answers: message || '', qualification: `Qualified${income ? `, ${income} a month` : ''}`, source: ['gravity', utm.utm_source, utm.utm_campaign].filter(Boolean).join(' / '), newsletter: sanitizeText(b?.newsletter, 300) || '' })
  }
  // Someone who asked for the newsletter but does not get a call, or stops halfway, joins it here. Accepted people join through the reminders above.
  if (source === 'gravity-apply' && b?.newsletter && tags.some((t: string) => t === 'gravity-not-yet' || t === 'gravity-unfinished')) await addGravityReader(email, false)
  // Permission to text (or its absence) is stored with the exact words shown on the form.
  if (source === 'gravity-apply' && b?.sms && typeof b.sms === 'object') {
    try { await recordGravityLead({ email, name: name || '', phone: String(b.sms.phone || ''), agreed: b.sms.agreed === true, text: sanitizeText(b.sms.text, 800), timezone: sanitizeText(b.sms.timezone, 60), userAgent: sanitizeText(req.headers.get('user-agent') || '', 300) }) }
    catch (e) { console.error('gravity consent failed', e) }
  }
  // Meta Conversions API (Gravity pixel). Same event IDs as the browser pixel, so each counts once.
  // CompleteRegistration and Lead: the form was finished and the person qualified for a call. Nothing at all is sent for people who did not,
  // checked again here from the answers, so nothing but a real qualified application reaches the optimisation event.
  if (source === 'gravity-apply') {
    const meta = readBrowserMeta(b?.meta)
    const qualified = finalTags.includes('gravity-qualified') && gravityQualifies(message || '')
    if (meta && !meta.gpc && qualified) {
      const phone = String(b?.sms?.phone || (message || '').match(/Mobile: (\+\d{8,15})/)?.[1] || '')
      const user = { ...requestContext(req), ...splitName(name), email, phone, externalId: b?.visitor_id ? String(b.visitor_id).slice(0, 100) : undefined, fbp: meta.fbp, fbc: meta.fbc }
      const events: CapiEvent[] = []
      if (meta.ids?.reg) events.push({ name: 'CompleteRegistration', id: meta.ids.reg, url: meta.url, user, custom: { content_name: 'Gravity application', content_category: 'free audit', status: 'qualified' } })
      if (meta.ids?.lead) events.push({ name: 'Lead', id: meta.ids.lead, url: meta.url, user, custom: { content_name: 'Gravity application', content_category: 'free audit' } })
      if (events.length) await sendCapi(events)
    }
  }
  emitEvent('lead_captured', { email, name, source, interest })
  if (b?.visitor_id) identify({ visitorId: String(b.visitor_id), email, name: name || undefined, source }).catch(() => {})

  return NextResponse.json({ ok: true })
}
