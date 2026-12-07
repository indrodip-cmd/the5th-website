'use client'
/* Step 1 — Pick a Time (India). Embeds the cal.com scheduler. On a successful
   booking we record the appointment (shared /api/10k-roadmap/record-booking —
   which creates/backfills the lead from the qualification answers and emails a
   confirmation) and advance to the deep-questions step. */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Cal, { getCalApi } from '@calcom/embed-react'
import { auditCalUrl, SCHEDULE, T } from '../config'
import { Reveal, loadQualAnswers, getAuditId, useUtm } from '../../ui'
import { track } from '../../track'
import { pixelTrack } from '@/lib/meta-pixel'

function parseCal(url: string): { calLink: string; namespace: string } {
  const calLink = url.replace(/^https?:\/\/(www\.)?cal\.com\//, '').replace(/\/+$/, '')
  const namespace = calLink.split('/').filter(Boolean).pop() || 'audit'
  return { calLink, namespace }
}

export default function Schedule() {
  const router = useRouter()
  const utm = useUtm()
  const { calLink, namespace } = parseCal(auditCalUrl())
  const [me] = useState<{ name: string; email: string }>(() => {
    if (typeof window === 'undefined') return { name: '', email: '' }
    try { return { name: sessionStorage.getItem('audit_name') || '', email: (new URLSearchParams(window.location.search).get('email') || '').toLowerCase() || sessionStorage.getItem('audit_email') || '' } } catch { return { name: '', email: '' } }
  })
  const [calReady, setCalReady] = useState(false)
  const [waConsent, setWaConsent] = useState(false)
  // Meta Pixel: the schedule step is reached after the Razorpay payment, so this is the Purchase event (once per tab session).
  useEffect(() => { pixelTrack('Purchase', { currency: 'INR', value: 199.0 }, 'purchase') }, [])
  const [waPhone, setWaPhone] = useState('')
  const [recordingConsent, setRecordingConsent] = useState(false)
  const [aiTrainingConsent, setAiTrainingConsent] = useState(false)
  const consentRef = useRef({ recording: false, aiTraining: false, wa: false, phone: '' })
  useEffect(() => { consentRef.current = { recording: recordingConsent, aiTraining: aiTrainingConsent, wa: waConsent, phone: waPhone } }, [recordingConsent, aiTrainingConsent, waConsent, waPhone])

  useEffect(() => { track('calendar_viewed') }, [])

  useEffect(() => {
    let cancelled = false
    // Fallback: never leave the skeleton up forever if the embed's ready event
    // doesn't fire (slow network, blocked event, etc.).
    const fallback = setTimeout(() => { if (!cancelled) setCalReady(true) }, 6000)
    ;(async () => {
      try {
        const cal = await getCalApi({ namespace })
        if (cancelled) return
        cal('ui', { hideEventTypeDetails: false, layout: 'month_view' })
        cal('on', { action: 'linkReady', callback: () => { if (!cancelled) setCalReady(true) } })
        cal('on', {
          action: 'bookingSuccessful',
          callback: (e: unknown) => {
            const d = ((e as { detail?: { data?: Record<string, unknown> } })?.detail?.data) || {}
            const b = (d.booking as Record<string, unknown>) || d
            const att = ((b.attendees as Array<Record<string, unknown>>)?.[0]) || {}
            const start = String(b.startTime || d.date || b.start || '')
            const email = String(att.email || me.email || '').toLowerCase()
            const name = String(att.name || me.name || '')
            track('booking_completed')
            if (email && start) {
              // Free funnel: this call also creates/backfills the lead from the
              // qualification answers, then marks it booked + fires the email.
              fetch('/api/10k-roadmap/record-booking', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, name, start, qualification: loadQualAnswers(), audit_id: getAuditId(), utm,
                  whatsapp_consent: consentRef.current.wa && consentRef.current.phone.replace(/\D/g, '').length >= 10, whatsapp_phone: consentRef.current.phone, booking_uid: String(b.uid || ''),
                  india_meeting_consent: { recording: consentRef.current.recording, ai_training: consentRef.current.recording && consentRef.current.aiTraining } }),
              }).catch(() => {})
              try { sessionStorage.setItem('audit_booking_start', start); sessionStorage.setItem('audit_email', email); if (name) sessionStorage.setItem('audit_name', name) } catch { /* noop */ }
            }
            router.push(`/10k-roadmap/india/questions${email ? `?email=${encodeURIComponent(email)}` : ''}`)
          },
        })
      } catch { /* embed will still render; booking sync falls back to email lookup */ }
    })()
    return () => { cancelled = true; clearTimeout(fallback) }
  }, [namespace, me, router, utm])

  return (
    <>
      <Reveal style={{ textAlign: 'center', marginBottom: 20 }}>
        <div className="rm-eyebrow" style={{ marginBottom: 10 }}>{SCHEDULE.eyebrow}</div>
        <h1 className="rm-serif" style={{ fontSize: 'clamp(26px,4vw,38px)', margin: '0 0 10px', fontWeight: 700 }}>{SCHEDULE.headline}</h1>
        <p style={{ color: T.text2, fontSize: 15.5, lineHeight: 1.55, maxWidth: 520, margin: '0 auto' }}>{SCHEDULE.sub}</p>
      </Reveal>
      <Reveal>
        <div role="status" style={{ maxWidth: 760, margin: '0 auto 14px', padding: '14px 18px', border: '1px solid rgba(74,222,128,0.45)', borderRadius: 14, background: 'rgba(74,222,128,0.08)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span aria-hidden="true" style={{ flex: '0 0 auto', width: 28, height: 28, borderRadius: '50%', background: '#22c55e', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800 }}>✓</span>
          <span style={{ fontSize: 15, lineHeight: 1.45, color: T.text }}><strong>Your payment is done.</strong> Your audit is reserved. Pick your time below.</span>
        </div>
        <div style={{ maxWidth: 760, margin: '0 auto 18px', padding: '16px 18px', border: `1px solid ${T.line}`, borderRadius: 14, background: T.surface }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.5, color: T.text }}>
            <input type="checkbox" checked={waConsent} onChange={(e) => setWaConsent(e.target.checked)} style={{ marginTop: 4 }} />
            <span><strong>Send my call confirmation and reminders on WhatsApp.</strong> You will get your join link and reminders before the call. Reply STOP any time to opt out.</span>
          </label>
          {waConsent && (
            <input type="tel" inputMode="tel" autoComplete="tel" value={waPhone} onChange={(e) => setWaPhone(e.target.value)} placeholder="WhatsApp number, e.g. +91 98765 43210" aria-label="WhatsApp number" style={{ marginTop: 10, width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 10, border: `1px solid ${T.line}`, fontSize: 15, background: '#fff', color: '#111' }} />
          )}
        </div>
      </Reveal>
      <Reveal>
        <fieldset style={{ maxWidth: 760, margin: '0 auto 18px', padding: '16px 18px', border: `1px solid ${T.line}`, borderRadius: 14, background: T.surface }}>
          <legend style={{ paddingInline: 6, fontWeight: 700, color: T.text }}>Meeting recording and AI use (optional)</legend>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBlock: 8, fontSize: 14, lineHeight: 1.5, color: T.text }}>
            <input type="checkbox" checked={recordingConsent} onChange={(e) => { setRecordingConsent(e.target.checked); if (!e.target.checked) setAiTrainingConsent(false) }} />
            <span>I agree that The5th may record and transcribe this business audit call to prepare my notes and roadmap and for service quality. If I leave this unchecked, the call will not be recorded or transcribed by The5th.</span>
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBlock: 8, fontSize: 14, lineHeight: 1.5, color: T.text }}>
            <input type="checkbox" checked={aiTrainingConsent} disabled={!recordingConsent} onChange={(e) => setAiTrainingConsent(e.target.checked)} />
            <span>Separately, I agree that The5th may use the recording and transcript to train and improve its AI models. This is optional. Declining will not affect my audit or deliverables. I can withdraw future use by emailing <a href="mailto:indrodip@10kroadmap.org">indrodip@10kroadmap.org</a>.</span>
          </label>
          <p style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.5, color: T.text2 }}>Please avoid sharing sensitive personal information that is not needed for your business review. Read the <a href="/privacy">Privacy Policy</a> for retention, service providers, and your choices.</p>
        </fieldset>
      </Reveal>
      <Reveal>
        <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: `1px solid ${T.line}`, background: T.surface, boxShadow: '0 24px 70px -50px rgba(0,0,0,.45)', minHeight: 560 }}>
          {!calReady && (
            <div aria-hidden style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: T.surface, zIndex: 2 }}>
              <span className="rm-cal-spin" style={{ width: 34, height: 34, borderRadius: '50%', border: `3px solid ${T.line}`, borderTopColor: T.accentInk, display: 'block' }} />
              <span style={{ color: T.text2, fontSize: 14, fontWeight: 600 }}>{SCHEDULE.loading || 'Loading available times…'}</span>
            </div>
          )}
          <Cal namespace={namespace} calLink={calLink} style={{ width: '100%', height: '100%', minHeight: 560, overflow: 'scroll' }} config={{ layout: 'month_view', useSlotsViewOnSmallScreen: 'true', name: me.name, email: me.email }} />
        </div>
      </Reveal>
      <style>{`@keyframes rm-cal-spin{to{transform:rotate(360deg)}}.rm-cal-spin{animation:rm-cal-spin .8s linear infinite}`}</style>
    </>
  )
}
