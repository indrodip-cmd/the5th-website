'use client'
/* Step 2 (India) — Payment. Whop embedded checkout for the ₹199 refundable
   deposit. Mirrors the parent funnel's $27-deposit pattern exactly, priced
   in INR. On success Whop redirects to the schedule step (?email=…); the
   Whop webhook marks the lead paid via AUDIT_PLAN_ID_INDIA.

   Until a real ₹199 INR plan exists in Whop and NEXT_PUBLIC_WHOP_AUDIT_PLAN_ID_INDIA
   is set, this renders a plain "booking is being set up" fallback straight to
   the free scheduler instead of a broken checkout widget. */
import { useEffect, useRef, useState } from 'react'
import { LANDING, DEPOSIT_INDIA, RAZORPAY_PAY_URL, T } from '../config'

const PAY = LANDING.pay
import { Fonts, Header, Btn, Reveal, StepLegal } from '../../ui'
import { track } from '../../track'

function readEmail(): string {
  if (typeof window === 'undefined') return ''
  try { return (new URLSearchParams(window.location.search).get('email') || '').trim().toLowerCase() || sessionStorage.getItem('audit_email') || '' } catch { return '' }
}

export default function Pay({ planId }: { planId: string }) {
  const [email] = useState(readEmail)

  useEffect(() => { track('checkout_started', { value: DEPOSIT_INDIA.amount, currency: DEPOSIT_INDIA.currency }) }, [])

  return (
    <div style={{ minHeight: '100dvh', background: T.bg, color: T.text, fontFamily: T.sans }}>
      <Fonts />
      <Header homeHref="/10k-roadmap/india" />
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: 'clamp(26px,5vw,48px) clamp(16px,4vw,22px) 80px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(420px,480px)', gap: 40, alignItems: 'start' }} className="pay-grid">
          <Reveal>
            <div className="rm-eyebrow" style={{ marginBottom: 12 }}>{PAY.eyebrow}</div>
            <h1 className="rm-serif" style={{ fontSize: 'clamp(26px,4.2vw,40px)', margin: '0 0 14px', fontWeight: 700, lineHeight: 1.08 }}>{PAY.headline}</h1>
            <p style={{ color: T.text2, fontSize: 16.5, lineHeight: 1.6, marginBottom: 16 }}>{PAY.sub}</p>
            <p style={{ color: T.text, fontSize: 15.5, lineHeight: 1.55, marginBottom: 20, fontWeight: 600 }}>{PAY.notPitch}</p>

            <p style={{ color: T.text, fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>{PAY.coverLead}</p>
            <div style={{ display: 'grid', gap: 11, marginBottom: 20 }}>
              {PAY.points.map((p) => (
                <div key={p} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={T.accentInk} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: 2, flexShrink: 0 }}><polyline points="20 6 9 17 4 12" /></svg>
                  <span style={{ fontSize: 15, lineHeight: 1.5 }}>{p}</span>
                </div>
              ))}
            </div>

            <p style={{ color: T.text2, fontSize: 15, lineHeight: 1.6, marginBottom: 18 }}>{PAY.fit}</p>
            <p style={{ color: T.text2, fontSize: 15, lineHeight: 1.6, marginBottom: 18 }}>{PAY.deposit}</p>

            <p style={{ color: T.text2, fontSize: 13, lineHeight: 1.5, marginTop: 14 }}><a href="/refund#india-roadmap" style={{ color: T.accentInk, fontWeight: 700, textDecoration: 'underline' }}>Read full refund eligibility and terms</a></p>
          </Reveal>

          <Reveal delay={80}>
            <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 20, padding: 'clamp(20px,3vw,28px) clamp(16px,2.5vw,22px)', position: 'sticky', top: 90, boxShadow: '0 30px 70px -50px rgba(0,0,0,.45)' }}>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <span className="rm-serif" style={{ fontSize: 44, color: T.accentInk, fontWeight: 800 }}>{DEPOSIT_INDIA.label}</span>
                <span style={{ color: T.text2, fontSize: 14, marginLeft: 6 }}>business audit</span>
              </div>
              <RazorpayPay />
              <p style={{ textAlign: 'center', fontSize: 11.5, color: T.text3, marginTop: 12, lineHeight: 1.5 }}>{PAY.micro}</p>
            </div>
          </Reveal>
        </div>
      </main>
      <StepLegal />
      <style>{`@media(max-width:1000px){.pay-grid{grid-template-columns:1fr!important;max-width:600px;margin:0 auto}}`}</style>
    </div>
  )
}

/* Shown until NEXT_PUBLIC_WHOP_AUDIT_PLAN_ID_INDIA is configured, so the page
   is never broken in production before that one-time setup step happens. */
function PendingSetup() {
  return (
    <div style={{ textAlign: 'center', padding: '18px 4px' }}>
      <p style={{ fontSize: 14, color: T.text2, lineHeight: 1.6, marginBottom: 16 }}>
        Online payment for this page is being set up. Book your business audit directly and we’ll confirm the ₹199 payment with you personally.
      </p>
      <Btn href="/10k-roadmap/india/schedule" full>Book My Audit Call →</Btn>
    </div>
  )
}

function RazorpayPay() {
  return (
    <div style={{ textAlign: 'center', padding: '6px 4px' }}>
      <Btn href={RAZORPAY_PAY_URL} full>Pay {DEPOSIT_INDIA.label} securely →</Btn>
      <p style={{ fontSize: 13, color: T.text2, lineHeight: 1.55, margin: '14px 0 0' }}>UPI, cards, netbanking and wallets. After payment you will pick your audit time.</p>
      <p style={{ fontSize: 13, color: T.text2, margin: '10px 0 0' }}>Already paid? <a href="/10k-roadmap/india/schedule" style={{ color: T.accentInk, fontWeight: 700, textDecoration: 'underline' }}>Pick your time</a></p>
    </div>
  )
}

function WhopCheckout({ planId, email }: { planId: string; email: string }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [mounted, setMounted] = useState(false)
  const [slow, setSlow] = useState(false)
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://the5thglobal.consulting'
  const redirect = `${origin}/10k-roadmap/india/schedule?email=${encodeURIComponent(email)}`
  const hosted = `https://whop.com/checkout/${planId}?email=${encodeURIComponent(email)}`

  useEffect(() => {
    const SRC = 'https://js.whop.com/static/checkout/loader.js'
    if (!document.querySelector(`script[src="${SRC}"]`)) { const s = document.createElement('script'); s.src = SRC; s.async = true; document.body.appendChild(s) }
  }, [])
  useEffect(() => {
    const el = ref.current; if (!el) return
    const check = () => { if (el.querySelector('iframe')) { setMounted(true); return true } return false }
    if (check()) return
    const obs = new MutationObserver(() => check()); obs.observe(el, { childList: true, subtree: true })
    const t = setTimeout(() => { if (!el.querySelector('iframe')) setSlow(true) }, 7000)
    return () => { obs.disconnect(); clearTimeout(t) }
  }, [planId, email])

  return (
    <div style={{ position: 'relative', minHeight: 110 }}>
      <div ref={ref} key={`${planId}:${email}`}
        data-whop-checkout-plan-id={planId}
        data-whop-checkout-theme="light"
        data-whop-checkout-redirect-url={redirect}
        data-whop-checkout-email={email || undefined}
        style={{ width: '100%', minHeight: 110 }} />
      {!mounted && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: T.surface, borderRadius: 12 }}>
          {!slow ? (
            <>
              <div style={{ width: 26, height: 26, borderRadius: '50%', border: `3px solid ${T.line}`, borderTopColor: T.accent, animation: 'rm-spin .8s linear infinite' }} />
              <p style={{ fontSize: 13, color: T.text2, margin: 0 }}>Loading secure checkout…</p>
            </>
          ) : (
            <>
              <p style={{ fontSize: 13.5, color: T.text, margin: 0, textAlign: 'center', fontWeight: 600 }}>Checkout is taking a moment.</p>
              <Btn href={hosted}>Pay {DEPOSIT_INDIA.label} securely →</Btn>
            </>
          )}
        </div>
      )}
    </div>
  )
}
