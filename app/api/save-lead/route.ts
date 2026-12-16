import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail } from '@/lib/validation'
import { verifyRecaptcha } from '@/lib/recaptcha'
import { upsertContact, logActivity } from '@/lib/crm'
import { emitEvent } from '@/lib/events'
import { identify } from '@/lib/identity'

const getSupabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const BLOCKED_DOMAINS = [
  'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'throwam.com',
  'sharklasers.com', 'guerrillamailblock.com', 'grr.la', 'guerrillamail.info',
  'guerrillamail.biz', 'guerrillamail.de', 'guerrillamail.net', 'guerrillamail.org',
  'spam4.me', 'trashmail.com', 'trashmail.me', 'trashmail.net', 'trashmail.io',
  'yopmail.com', 'yopmail.fr', 'cool.fr.nf', 'jetable.fr.nf', 'nospam.ze.tc',
  'nomail.xl.cx', 'mega.zik.dj', 'speed.1s.fr', 'courriel.fr.nf', 'moncourrier.fr.nf',
  'monemail.fr.nf', 'monmail.fr.nf', 'dispostable.com', 'mailnull.com',
  'spamgourmet.com', 'spamgourmet.net', 'spamgourmet.org', 'maildrop.cc',
  'fakeinbox.com', 'mailnesia.com', 'discard.email', 'spamspot.com',
  'spamthisplease.com', 'fakemail.net', 'tempinbox.com', 'tempinbox.co.uk',
  'spammotel.com', 'obobbo.com', 'tempr.email', 'nwldx.com', 'spamgob.com',
  '10minutemail.com', '10minutemail.net', '10minutemail.org', '10minutemail.de',
  'minutemail.com', 'tempail.com', 'emailondeck.com', 'getairmail.com',
  'filzmail.com', 'tempemail.net', 'spambox.us', 'mytrashmail.com',
  'trashmail.at', 'trashmail.xyz', 'wegwerfmail.de', 'wegwerfmail.net',
  'wegwerfmail.org', 'mohmal.com', 'spamfree24.org',
]

export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const ipLimit = await limit(`lead:ip:${ip}`, 15, 600)
  if (!ipLimit.ok) return NextResponse.json({ error: 'Too many submissions. Please wait a moment.' }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfter) } })

  const supabase = getSupabase()
  try {
    const body = await req.json()
    // NOTE: No Turnstile check here on purpose. save-lead is called from
    // /quiz/results (post-OTP), which renders no Turnstile widget and sends no
    // token; the single-use token was already consumed by send-otp / verify-otp
    // on the quiz email screen. Requiring it here 403'd the lead save (welcome
    // email + CRM sync) silently whenever TURNSTILE_SECRET_KEY was set. Bot
    // protection remains upstream (Turnstile + OTP) plus the per-IP rate limit
    // above and the disposable-domain blocklist below. reCAPTCHA still applies
    // when the client supplies a token.
    // Additional Google reCAPTCHA v3 check when the client provides a token
    // (additive — existing Turnstile-only callers are unaffected).
    if (body?.recaptchaToken) {
      const rc = await verifyRecaptcha(body.recaptchaToken, { action: 'lead', ip })
      if (!rc.ok) return NextResponse.json({ error: 'Verification failed. Please reload and try again.' }, { status: 403 })
    }
    const { name, email, quiz_answers, video_assigned, video_requested, no_video } = body

    const emailDomain = typeof email === 'string' ? email.split('@')[1]?.toLowerCase() : ''
    if (!isValidEmail(email) || !emailDomain || BLOCKED_DOMAINS.includes(emailDomain)) {
      return NextResponse.json({ error: 'Please use a real email address.' }, { status: 400 })
    }

    const q1 = quiz_answers?.q1 || ''
    let sequence_assigned = 'PIONEER'
    if (q1 === 'launched') sequence_assigned = 'PATHFINDER'
    else if (q1 === 'scaling') sequence_assigned = 'BUILDER'
    else if (q1 === 'established') sequence_assigned = 'LUMINARY'
    else sequence_assigned = 'PIONEER'

    const { data, error } = await supabase
      .from('quiz_leads')
      .upsert({
        name,
        email,
        quiz_answers,
        video_assigned,
        video_requested: video_requested || false,
        no_video: no_video || false,
        sequence_assigned,
        last_email_day: -1,
        created_at: new Date().toISOString()
      }, { onConflict: 'email' })
      .select()
      .single()

    if (error) { console.error('save-lead: db error', error); return NextResponse.json({ error: 'Internal server error' }, { status: 500 }) }

    // Mirror every quiz lead into the native CRM so all leads live in one place.
    const stageLabel = q1 || ''
    await upsertContact(email, {
      name: name || null,
      source: 'quiz',
      business_stage: stageLabel || null,
      interest: quiz_answers?.q2 || quiz_answers?.goal || null,
      tags: ['quiz', sequence_assigned.toLowerCase()],
    })
    await logActivity(email, 'lead', 'Completed the quiz', stageLabel ? `Stage: ${stageLabel} · Track: ${sequence_assigned}` : `Track: ${sequence_assigned}`)
    emitEvent('lead_captured', { email, name, source: 'quiz', business_stage: stageLabel })
    if (body?.visitor_id) identify({ visitorId: String(body.visitor_id), email, name, source: 'quiz' }).catch(() => {})

    return NextResponse.json({ success: true, lead: data })
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
