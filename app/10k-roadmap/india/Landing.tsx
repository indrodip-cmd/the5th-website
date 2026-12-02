'use client'
/* The $10K Roadmap — landing page.
   2026-11-14 design upgrade: premium dark-forest / acid-lime system, borrowed
   from a reference landing page's visual language (tokens, pill CTAs, stat
   strip and rounded cards) — not its brand, copy or images.

   2026-11-15 reorder (conversion-review priorities): client results and the
   sample audit both moved up, ahead of the problem/process sections, and a
   founder-credibility line now sits right after the hero instead of only
   appearing in the Section-08 editorial at the bottom. Structure:
     Header → Hero (locked: copy/layout/photo/CTA wording unchanged) → all
     client testimonials, written and video → press strip →
     founder-credibility strip (NEW, moved up from Section 08) →
     3 featured client results (NEW, moved up from the full case-studies
     section further down) → proof/stats strip (76 clients · 12 nations ·
     4.8 rating · results) → everything you receive incl. the sample audit
     PDF, now with a prominent "see it before you buy it" banner (MOVED UP
     from after the process section) → Section 03 "more advice vs. actual
     diagnosis" (two contrasting cards) → Section 04 the 60-minute audit
     process (5 numbered steps) → the rest of client results (expandable grid,
     picks up where the top-3 teaser left off) →
     Section 08 founder/credibility
     (two-column editorial, unchanged) → Section 09 FAQ accordion + final
     booking card → footer.
     One page, no /qualify hop. Sticky mobile CTA always visible. */
import { useEffect, useRef, useState } from 'react'
import { LANDING as GLOBAL_LANDING, RATING, PRESS, REAL_PROOF, MANISHA } from '../config'
import { LANDING as INDIA_COPY, LEGAL as INDIA_LEGAL } from './config'
import { Fonts, Header, Footer, Btn, Reveal, PressMark, useUtm } from '../ui'
import { track } from '../track'
import VideoWall from '@/components/VideoWall'


const MAXW = 1180
const PADX = 'clamp(20px,5vw,22px)'
const SECY = 'clamp(30px,6vw,60px)'
const SECY_LG = 'clamp(30px,8vw,90px)'
// Premium dark-forest / acid-lime system.
const ACCENT = '#C9FF48'
const ACCENT_TEXT = '#0B0F08' // dark text used ON lime fills
const INK2 = '#0E130C'
const CARD = '#121810'
const CARD2 = '#182014'
const LINE = 'rgba(255,255,255,0.09)'
const LINE2 = 'rgba(255,255,255,0.18)'
const TEXT2 = '#9AA79A'
const TEXT3 = '#6F7D6F'
const CARD_RADIUS = 18
const CARD_SHADOW = '0 10px 50px -8px rgba(0,0,0,0.4)'
const CARD_PAD = 'clamp(22px,4vw,32px)'
const AUDIT_CHECKOUT_URL = '/10k-roadmap/india/pay'

/* Hero headline split test. A = the original, B = the new copy. Visitors are
   assigned once (cookie `hv`, 30 days) by an inline script that runs before the
   hero paints, so there is no flicker. Both versions are in the HTML; CSS shows
   one. Force a version with ?hv=a or ?hv=b. To send everyone to B, set
   HERO_SPLIT_B to 1 (everyone to A: 0). */
const HERO_SPLIT_B = 0.5
const HERO_B = {
  eyebrow: 'HOW TO CLOSE HIGH TICKET CLIENTS · FOR TRAINERS, COACHES AND CONSULTANTS',
  headline: 'You’ve Tried Every Coach, Course And AI. So Why Are You Still Not Able To Close High Ticket Clients And Reach ₹5–₹10 Lakh Per Month Consistently?',
  sub: 'Before you spend another rupee on coaching, courses or tools, book a 60-minute call with us. We go through your high ticket offer, your buyer and your sales process, and show you what’s actually stopping you from closing high ticket clients.',
}
const CHALLENGES = {
  eyebrow: 'WHAT YOU’RE UP AGAINST',
  heading: 'What Challenges Are You Facing?',
  sub: 'Most trainers, coaches and consultants in India who want to close high ticket clients are stuck on the same few problems. Which of these sound like you?',
  items: [
    { t: 'Income that swings', d: 'A strong month, then a quiet one, then guessing again. Revenue you cannot plan around.' },
    { t: 'A high ticket offer people don’t fully get', d: 'They say it sounds good, but cannot say exactly what they would be buying or why it is worth a high ticket price.' },
    { t: 'Too reliant on referrals', d: 'Most clients come from your own circle. When referrals slow down, so does the business.' },
    { t: 'Sales calls that don’t close', d: 'Enquiries come in, but high ticket conversations stall, go quiet or end with “let me think about it”.' },
    { t: 'Afraid to charge high ticket prices', d: 'You price from doubt, discount early and wonder if anyone will pay a high ticket price for what you do.' },
    { t: 'Tried everything, nothing connected', d: 'Courses, coaches, ChatGPT and ads: plenty of activity, but no clear system tying it together.' },
  ],
  close: 'These are symptoms. The cause is usually one bottleneck in your offer, your buyer or your high ticket sales process. Finding it is exactly what the 60-minute call is for.',
}
const HERO_SPLIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )hv=([ab])/);var v=m&&m[1];var q=new URLSearchParams(location.search).get('hv');if(q==='a'||q==='b')v=q;if(!v){v=Math.random()<${HERO_SPLIT_B}?'b':'a'}document.cookie='hv='+v+';path=/;max-age=2592000;SameSite=Lax';document.documentElement.setAttribute('data-hv',v)}catch(e){}})()`

const LANDING = {
  ...GLOBAL_LANDING,
  eyebrow: 'HOW TO CLOSE HIGH TICKET CLIENTS · FOR BUSINESS OWNERS AND CONSULTANTS IN INDIA',
  headline: 'You’ve Tried Coaches, ChatGPT And Claude. So Why Aren’t You Closing High Ticket Clients Consistently?',
  headlineSub: 'Before you spend another rupee on coaching, courses, or marketing tools, let’s find out what’s actually stopping you from closing high ticket clients.',
  ctaPrimary: 'Apply for a Business Audit — ₹199',
  ctaSecondary: { label: 'See Real Client Results', href: '#proof' },
  ctaMicro: '₹199, fully refundable if it isn’t worth it to you. Credited toward any program booked within 14 days.',
  guarantee: '',
  heroCard: {
    ...GLOBAL_LANDING.heroCard,
    name: 'Indrodip Ghosh',
    role: 'Founder & AI Coach, The5th Global Consulting',
    credential: 'Consumer Psychologist, University of California, Berkeley',
    recruitedBy: 'AI startup founder · ~$6M valuation',
    featuredIn: 'Recruited by Google & Anthropic',
    chips: [
      { t: 'Business Audit', s: '60-minute 1:1 review' },
      { t: '₹199', s: 'One-time audit' },
    ],
  },
  ctaStandard: 'Book My 60-Minute Business Audit — ₹199',
  founderBadge: { ...GLOBAL_LANDING.founderBadge, line: 'Every audit is personally led by Indrodip and Manisha, together on your call.' },
  proof: {
    ...GLOBAL_LANDING.proof,
    eyebrow: 'CLIENT RESULTS',
    heading: 'Real Client Outcomes, Built Through Better Systems.',
    disclaimer: 'Individual client results vary; past results do not guarantee future outcomes.',
  },
  problem: {
    ...GLOBAL_LANDING.problem,
    eyebrow: INDIA_COPY.pain.eyebrow,
    heading: 'More Advice Won’t Fix a Business System.',
    sub: 'Expert input helps turn business data into priorities. Claude can assist; it cannot interpret your business or implement strategy for you.',
    moreAdvice: { title: 'More Information', items: ['Another course', 'Another generic funnel', 'Another AI-generated plan', 'More activity without clear priorities'] },
    diagnosis: { title: 'A Business Audit', items: ['Review your high ticket offer and positioning', 'Understand your buyer and high ticket sales process', 'Find the bottleneck stopping you closing high ticket clients', 'Set practical implementation priorities'] },
    close: 'Get expert input, interpret the signals and put the right systems to work.',
  },
  call: {
    ...GLOBAL_LANDING.call,
    eyebrow: 'THE 60-MINUTE BUSINESS AUDIT',
    heading: 'One Audit. A Clearer Growth Plan.',
    sub: 'Review your offer, positioning and client journey with Indrodip and Manisha.',
    note: 'Your personalized audit and 100-day roadmap arrive within 48 hours.',
    steps: [
      { n: '01', icon: 'search', t: 'Understand your business', d: 'Start with your offer, goals and how clients find you today.' },
      { n: '02', icon: 'tag', t: 'Find the key bottleneck', d: 'Review your positioning, buyer and high ticket sales process with both partners.' },
      { n: '03', icon: 'compass', t: 'Choose what to implement', d: 'Leave with clear priorities and a practical 100-day roadmap to close high ticket clients.' },
    ],
  },
  deliverables: {
    ...GLOBAL_LANDING.deliverables,
    eyebrow: 'WHAT YOU GET',
    heading: 'What You Get In Your 60‑Minute Business Consultation.',
    sub: 'A focused 1:1 call with both founders, then a written plan you can act on. No generic advice, no pitch.',
    onCall: {
      title: 'On the call, we work through',
      items: [
        'Your high ticket offer and positioning: what you sell, who it is for and why it should be an easy yes',
        'Your buyer: who actually pays you and what makes them decide',
        'Your pricing and how to package a high ticket offer',
        'Your high ticket sales process, from first enquiry to signed client',
        'How clients find you today, and what is not working',
        'The one bottleneck stopping you from closing high ticket clients right now',
      ],
    },
    youLeave: {
      title: 'After the call, you receive',
      items: [
        'Your personalised Business Audit PDF, within 48 hours',
        'A 100-day roadmap to close high ticket clients: what to fix first, what to do next and what to stop',
        'The session recording to revisit later (only with your consent)',
        'A Claude setup for your business: your own Claude with your professional context and workflows',
        'A digital copy of Expertise to Income, worth ₹425',
      ],
    },
    protection: '₹199 is fully refundable within 7 days if it isn’t worth it to you, and it is credited toward any program you book within 14 days.',
    sampleCta: 'View the 16-Page Sample Audit',
    sampleNote: 'Illustrative example: a fictional law-of-attraction coach in Pune, with every figure in rupees.',
    note: '₹199 covers your business audit and the deliverables listed above. Ongoing implementation is separate.',
    sampleHighlight: {
      ...GLOBAL_LANDING.deliverables.sampleHighlight,
      eyebrow: 'SEE WHAT YOU WILL GET',
      heading: 'Read a Sample Business Audit.',
      sub: 'A 16-page example built around an Indian coach and shown in rupees. It shows the level of detail in your personalised report.',
    },
  },
  founder: {
    ...GLOBAL_LANDING.founder,
    eyebrow: 'WHO YOU’LL SPEAK WITH',
    heading: 'Business Consultants Who Build and Improve Systems.',
    quote: INDIA_COPY.founder.quote,
    body: INDIA_COPY.founder.body + ' Every audit is run with director Manisha Satpute, not a sales representative.',
    name: 'Indrodip Ghosh',
    role: 'Founder & AI Coach, The5th Global Consulting',
    stat: { value: '₹199', label: '60-Minute Business Audit' },
    creds: ['Consumer Psychologist, University of California, Berkeley', 'AI Startup Founder', '~$6M Startup Valuation'],
    credsNote: INDIA_COPY.founderCredsNote,
  },
  founder2: { ...GLOBAL_LANDING.founder2, role: 'Co-Founder & Life Coach, The5th Global Consulting' },
  faq: {
    ...GLOBAL_LANDING.faq,
    eyebrow: 'BEFORE YOU BOOK',
    heading: 'Questions Before Your Audit.',
    items: [
      { q: 'What happens in the ₹199 business audit?', a: 'Indrodip and Manisha review your high ticket offer, positioning and client journey, then identify practical next steps.' },
      { q: 'Will this help me close high ticket clients?', a: 'That is the focus of the call. We look at your offer, your price, your buyer and your sales process to find what is stopping high ticket clients from saying yes, and give you a roadmap to fix it. We cannot promise results, and your outcomes depend on how you implement.' },
      { q: 'What will I receive?', a: 'A written business audit and 100-day roadmap within 48 hours. A call recording is provided only if you consent.' },
      { q: 'Is this a sales call?', a: 'No. It is a focused business audit. There is no obligation to continue afterward.' },
      { q: 'Can Claude do this for me?', a: 'Claude can assist with tasks. Expert input is still needed to interpret your business, choose priorities and implement the strategy.' },
      { q: 'What does ₹199 cover?', a: 'It covers the 60-minute business audit and listed deliverables. Review the terms before checkout.' },
    ],
  },
  apply: {
    ...GLOBAL_LANDING.apply,
    eyebrow: 'YOUR NEXT STEP',
    heading: 'Get a Clearer Roadmap To Close High Ticket Clients for ₹199.',
    includes: [
      'A private 60-minute business audit with Indrodip and Manisha',
      'Your personalized business audit PDF',
      'A practical 100-day roadmap to close high ticket clients',
      'A Claude implementation toolkit',
    ],
    priceNote: '₹199 one-time payment. No subscription.',
    micro: 'Read the booking and refund terms before checkout.',
  },
}

function Stars() {
  return <span style={{ display: 'inline-flex', gap: 2 }} aria-hidden>{Array.from({ length: 5 }).map((_, i) => <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={ACCENT}><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" /></svg>)}</span>
}
/* Counts up from 0 once scrolled into view — preserves any prefix/suffix
   (e.g. "₹199", "4.8") and decimal precision. Shows the final value instantly
   when the visitor prefers reduced motion. */
function AnimatedStat({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState(value)
  useEffect(() => {
    const el = ref.current
    const m = /^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/.exec(value)
    if (!el || !m) return
    const [, prefix, numStr, suffix] = m
    const target = parseFloat(numStr)
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    let frame = 0
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const dur = 1100
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / dur)
          const eased = 1 - Math.pow(1 - t, 3)
          setDisplay(prefix + (target * eased).toFixed(decimals) + suffix)
          if (t < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      })
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(frame) }
  }, [value])
  return <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>{display}</span>
}
function RatingRow() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <Stars /><span style={{ fontWeight: 800, fontSize: 14.5 }}>{RATING.score}</span>
      <span style={{ color: TEXT2, fontSize: 13 }}>{RATING.text}</span>
    </div>
  )
}
function SectionHead({ eyebrow, heading, sub, maxW, dark, align }: { eyebrow?: string; heading: string; sub?: string; maxW?: number; dark?: boolean; align?: 'left' | 'center' }) {
  const left = align === 'left'
  return (
    <div style={{ textAlign: left ? 'left' : 'center', marginBottom: 28, maxWidth: left ? undefined : (maxW || 680), marginLeft: left ? 0 : 'auto', marginRight: left ? 0 : 'auto' }}>
      {eyebrow && <div className="rm-eyebrow" style={{ marginBottom: 12, color: ACCENT }}>{eyebrow}</div>}
      <h2 className="rm-serif" style={{ fontSize: 'clamp(22px,4.6vw,42px)', margin: 0, fontWeight: 800, lineHeight: 1.1, color: dark ? '#fff' : undefined }}>{heading}</h2>
      {sub && <p style={{ color: dark ? 'rgba(255,255,255,.65)' : TEXT2, fontSize: 15.5, lineHeight: 1.6, marginTop: 12, maxWidth: left ? 560 : undefined }}>{sub}</p>}
    </div>
  )
}

/* Thin-stroke line-art icons, lime on dark. */
function StepIcon({ kind }: { kind: string }) {
  const c = { fill: 'none', stroke: ACCENT, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const box = { width: 48, height: 48, viewBox: '0 0 56 56' }
  if (kind === 'search') return <svg {...box} aria-hidden="true"><circle cx={24} cy={24} r={13} {...c} /><line x1={33.5} y1={33.5} x2={46} y2={46} {...c} /></svg>
  if (kind === 'tag') return <svg {...box} aria-hidden="true"><rect x={14} y={14} width={28} height={28} rx={6} transform="rotate(45 28 28)" {...c} /><circle cx={28} cy={18} r={2} fill={ACCENT} stroke="none" /></svg>
  if (kind === 'target') return <svg {...box} aria-hidden="true"><circle cx={28} cy={28} r={18} {...c} /><circle cx={28} cy={28} r={10} {...c} /><circle cx={28} cy={28} r={3} fill={ACCENT} stroke="none" /></svg>
  if (kind === 'compass') return <svg {...box} aria-hidden="true"><circle cx={28} cy={28} r={18} {...c} /><polygon points="28,16 32,28 28,40 24,28" fill={ACCENT} stroke="none" /></svg>
  return <svg {...box} aria-hidden="true"><rect x={10} y={14} width={36} height={30} rx={5} {...c} /><line x1={10} y1={24} x2={46} y2={24} {...c} /><line x1={19} y1={9} x2={19} y2={18} {...c} /><line x1={37} y1={9} x2={37} y2={18} {...c} /><polyline points="19,34 25,40 38,27" {...c} /></svg>
}

/* Deliverable icons — matched to the "what you receive" cards. */
function DeliverableIcon({ kind }: { kind: string }) {
  const c = { fill: 'none', stroke: ACCENT, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const box = { width: 30, height: 30, viewBox: '0 0 24 24' }
  if (kind === 'video') return <svg {...box} aria-hidden="true"><rect x={2.5} y={5.5} width={13} height={13} rx={2.2} {...c} /><path d="M15.5 10l6-3.5v11l-6-3.5" {...c} /></svg>
  if (kind === 'file') return <svg {...box} aria-hidden="true"><path d="M6 2.5h8l4 4v14a1 1 0 01-1 1H6a1 1 0 01-1-1v-17a1 1 0 011-1z" {...c} /><path d="M14 2.5v4h4" {...c} /><path d="M8 13h8M8 16.5h8M8 9.5h4" {...c} /></svg>
  if (kind === 'map') return <svg {...box} aria-hidden="true"><path d="M9 3L3 5.5v15L9 18l6 2.5 6-2.5v-15l-6 2.5L9 3z" {...c} /><path d="M9 3v15M15 5.5v15" {...c} /></svg>
  if (kind === 'brain') return <svg {...box} aria-hidden="true"><path d="M9 3a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3M9 3a3 3 0 013 3v12a3 3 0 01-3 3M15 3a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3" {...c} /></svg>
  return <svg {...box} aria-hidden="true"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5" {...c} /><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3" {...c} /></svg>
}

function IncludedExtras() {
  return (
    <div className="rm-grid2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'clamp(16px,2.5vw,26px)', marginBottom: 'clamp(20px,3vw,32px)', alignItems: 'stretch' }}>
      <article className="rm-lift rm-glass-flat-accent rm-extra-card" style={{ borderRadius: CARD_RADIUS, overflow: 'hidden', minWidth: 0 }}>
        <div className="rm-book-stage" aria-label="Digital book cover preview">
          <div className="rm-book-object">
            <div className="rm-book-cover">
              <div className="rm-book-series">THE 10K ROADMAP SERIES</div>
              <div className="rm-book-nine"><span>9</span><small>CHAPTERS</small></div>
              <div className="rm-book-title">EXPERTISE<br /><i>TO</i><br /><strong>INCOME</strong></div>
              <div className="rm-book-tagline">A COACHING BUSINESS BLUEPRINT<br /><b>FIRST $10K MONTH</b></div>
              <div className="rm-book-authors">INDRODIP GHOSH &amp; CHRISTINE MATHISON</div>
            </div>
            <div className="rm-book-pages" aria-hidden="true" />
          </div>
        </div>
        <div style={{ padding: '24px clamp(20px,3vw,30px) 28px' }}>
          <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 8 }}>Included with your business audit</div>
          <h3 className="rm-serif" style={{ fontSize: 21, margin: '0 0 8px' }}>A digital copy of <em>Expertise to Income</em></h3>
          <p style={{ color: TEXT2, fontSize: 14, lineHeight: 1.6, margin: '0 0 16px' }}>The 9-chapter book shown above, yours to keep and revisit as you put your roadmap into action.</p>
          <div className="rm-value-chip"><span>Original book price</span><strong>₹425</strong></div>
        </div>
      </article>

      <article className="rm-lift rm-glass-flat-accent rm-extra-card" style={{ borderRadius: CARD_RADIUS, overflow: 'hidden', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 'clamp(22px,3vw,30px)', display: 'flex', flexDirection: 'column', gap: 14, flex: 1, justifyContent: 'center' }}>
          <div className="rm-eyebrow" style={{ color: ACCENT }}>{LANDING.deliverables.sampleHighlight.eyebrow}</div>
          <h3 className="rm-serif" style={{ fontSize: 'clamp(21px,2.6vw,26px)', margin: 0 }}>{LANDING.deliverables.sampleHighlight.heading}</h3>
          <p style={{ color: TEXT2, fontSize: 14.5, lineHeight: 1.6, margin: 0 }}>{LANDING.deliverables.sampleHighlight.sub}</p>
          <p style={{ color: TEXT3, fontSize: 12.5, lineHeight: 1.55, margin: 0 }}>{LANDING.deliverables.sampleNote}</p>
          <div>
            <a href="/documents/sample-audit-report-india.pdf" target="_blank" rel="noopener noreferrer" onClick={() => track('cta_click', { where: 'sample_pdf_card' })}
              className="rm-focus rm-pop" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15, fontWeight: 800, color: ACCENT_TEXT, background: ACCENT, borderRadius: 999, padding: '14px 24px', boxShadow: '0 14px 30px -14px rgba(201,255,72,.5)', textDecoration: 'none', maxWidth: '100%', boxSizing: 'border-box' }}>
              {LANDING.deliverables.sampleCta} <span aria-hidden>→</span>
            </a>
          </div>
        </div>
      </article>
    </div>
  )
}

function PressStrip() {
  return (
    <div aria-label="Press logos" style={{ padding: '20px ' + PADX + ' 26px', borderTop: `1px solid ${LINE}`, background: 'rgba(255,255,255,.025)' }}>
      <div style={{ maxWidth: MAXW, margin: '0 auto', display: 'grid', gap: 13, justifyItems: 'center' }}>
        <span style={{ color: TEXT3, fontSize: 10.5, fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase' }}>{PRESS.label}</span>
        <div style={{ width: '100%', display: 'flex', gap: 'clamp(16px,4vw,40px)', justifyContent: 'center', flexWrap: 'wrap', alignItems: 'center' }}>
          {PRESS.items.map((p) => <PressMark key={p} name={p} opacity={0.68} textColor={'#E3E8E0'} />)}
        </div>
      </div>
    </div>
  )
}

function TestimonialCard({ index = 7 }: { index?: number }) {
  const t = REAL_PROOF[index] // defaults to Laurie — has a photo, carries the hero testimonial slot
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', gap: 'clamp(18px,3vw,30px)', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.photo} alt={t.name} style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
      <div style={{ flex: '1 1 380px', minWidth: 260 }}>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#F2F6EC', fontStyle: 'italic', margin: '0 0 10px' }}>&ldquo;{t.quote.replace(/^[“"]|[”"]$/g, '')}&rdquo;</p>
        <div style={{ fontSize: 14, lineHeight: 1.5 }}><strong style={{ fontWeight: 800 }}>{t.name}</strong>, {t.result} <span style={{ color: TEXT3 }}>· {t.role}</span></div>
      </div>
    </div>
  )
}

/* A single documented-result proof card: photo, name, business type, result, quote. */
function ProofCard({ c }: { c: typeof REAL_PROOF[number] }) {
  return (
    <div className="rm-lift rm-glass-flat" style={{ borderRadius: CARD_RADIUS, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {c.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photo} alt={c.name} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
        ) : (
          <span style={{ width: 44, height: 44, borderRadius: '50%', background: CARD2, border: `1px solid ${LINE2}`, color: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, flexShrink: 0 }}>{c.name[0]}</span>
        )}
        <div>
          <div style={{ fontWeight: 800, fontSize: 14.5 }}>{c.name}</div>
          <div style={{ color: TEXT3, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.04em' }}>{c.role}</div>
        </div>
      </div>
      <p style={{ color: TEXT2, fontSize: 14, lineHeight: 1.6, margin: 0, flex: 1 }}>&ldquo;{c.quote.replace(/^[“"]|[”"]$/g, '')}&rdquo;</p>
      <div className="rm-serif" style={{ color: ACCENT, fontWeight: 800, fontSize: 'clamp(18px,2.2vw,22px)' }}>{c.result}</div>
    </div>
  )
}

/* ── FAQ accordion ──────────────────────────────────────────────────────── */
function FaqAccordion({ items }: { items: typeof LANDING.faq.items }) {
  const [open, setOpen] = useState(0)
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={it.q} className="rm-lift rm-glass-flat" style={{ borderRadius: 14, overflow: 'hidden' }}>
            <button onClick={() => setOpen(isOpen ? -1 : i)} className="rm-focus" aria-expanded={isOpen}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', padding: '18px 20px', fontFamily: 'inherit' }}>
              <span style={{ fontSize: 15.5, fontWeight: 700, color: '#F2F6EC' }}>{it.q}</span>
              <span aria-hidden style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', border: `1px solid ${LINE2}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: ACCENT, fontSize: 15, transform: isOpen ? 'rotate(45deg)' : 'none', transition: 'transform .3s cubic-bezier(.16,1,.3,1)' }}>+</span>
            </button>
            {/* Smooth expand/collapse via an animated grid-track (not `height`),
                so the Floor's never-animate-height rule still holds. */}
            <div style={{ display: 'grid', gridTemplateRows: isOpen ? '1fr' : '0fr', transition: 'grid-template-rows .4s cubic-bezier(.16,1,.3,1)' }}>
              <div style={{ overflow: 'hidden', minHeight: 0 }}>
                <p style={{ color: TEXT2, fontSize: 14.5, lineHeight: 1.65, margin: 0, padding: '0 20px 18px', maxWidth: 640 }}>{it.a}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Landing() {
  const [showSticky, setShowSticky] = useState(false)
  const [showAllProof, setShowAllProof] = useState(false)
  useUtm()
  useEffect(() => {
    // Which hero headline this visitor saw (split test). Sent with the page view and kept with the
    // applicant's attribution so bookings can be compared by version.
    let v = 'a'
    try { v = document.documentElement.getAttribute('data-hv') || 'a' } catch { /* noop */ }
    track('page_view', { hero_variant: v })
    try { const u = JSON.parse(sessionStorage.getItem('audit_utm') || '{}'); u.hero_variant = v; sessionStorage.setItem('audit_utm', JSON.stringify(u)) } catch { /* noop */ }
  }, [])
  useEffect(() => { const on = () => setShowSticky(window.scrollY > 620); on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on) }, [])
  // Every CTA on this page links straight to the Whop product page for the
  // ₹199 audit — no internal qualification/schedule hop in between.
  const CTA = (where: string, label?: string) => <Btn href={AUDIT_CHECKOUT_URL} onClick={() => track('cta_click', { where })} style={{ padding: '16px 34px', fontSize: 16.5 }}>{label || LANDING.ctaStandard} <span aria-hidden>→</span></Btn>
  // For this page's US/Canada-first audience, lead the proof list with named
  // North American clients, without reordering the shared REAL_PROOF array
  // other pages also read.
  const NA_FIRST = ['Amalia', 'Max', 'Susan Taylor', 'Laurie', 'Angela', 'Jeanne', 'Seth']
  const orderedProof = [...REAL_PROOF].sort((a, b) => {
    const ai = NA_FIRST.includes(a.name) ? 0 : 1
    const bi = NA_FIRST.includes(b.name) ? 0 : 1
    return ai - bi
  })
  // The top 3 go in the teaser right after the hero; the full-grid section
  // further down picks up where that teaser left off, so no result repeats.
  const topProof = orderedProof.slice(0, 3)
  const featuredProof = orderedProof.slice(3, 9)
  const restProof = orderedProof.slice(9)

  return (
    <div style={{ background: '#070A06', color: '#F2F6EC', fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", overflowX: 'hidden' }}>
      <Fonts />
      <Header nav={[{ label: 'Book Your Audit', href: '#apply' }]} showFounder homeHref="/india" hidePress />

      {/* ── Hero: headline is split-tested (see HERO_B above); layout, photo and CTAs unchanged ── */}
      <div style={{ background: 'radial-gradient(110% 60% at 15% -6%, rgba(201,255,72,0.12) 0%, #070A06 62%)' }}>
        <section style={{ maxWidth: MAXW, margin: '0 auto', padding: 'clamp(30px,6vw,56px) ' + PADX + ' 20px', display: 'flex', gap: 'clamp(24px,5vw,56px)', alignItems: 'center', flexWrap: 'wrap' }} className="rm-hero">
          <div style={{ flex: '1 1 440px', minWidth: 300 }}>
            <Reveal>
              <script dangerouslySetInnerHTML={{ __html: HERO_SPLIT_SCRIPT }} />
              <div className="hv-a">
                <div className="rm-eyebrow" style={{ marginBottom: 14 }}>{LANDING.eyebrow}</div>
                <h1 className="rm-serif" style={{ fontSize: 'clamp(32px,5.6vw,54px)', margin: 0, fontWeight: 800, lineHeight: 1.04 }}>{LANDING.headline}</h1>
                <p style={{ color: TEXT2, fontSize: 'clamp(15.5px,1.8vw,18px)', lineHeight: 1.55, maxWidth: 520, margin: '16px 0 0', fontWeight: 500 }}>{LANDING.headlineSub}</p>
              </div>
              <div className="hv-b">
                <div className="rm-eyebrow" style={{ marginBottom: 14 }}>{HERO_B.eyebrow}</div>
                <h1 className="rm-serif" style={{ fontSize: 'clamp(28px,4.9vw,46px)', margin: 0, fontWeight: 800, lineHeight: 1.08 }}>{HERO_B.headline}</h1>
                <p style={{ color: TEXT2, fontSize: 'clamp(15.5px,1.8vw,18px)', lineHeight: 1.55, maxWidth: 540, margin: '16px 0 0', fontWeight: 500 }}>{HERO_B.sub}</p>
              </div>
            </Reveal>
            <Reveal delay={100} style={{ marginTop: 24 }}>
              <div className="rm-hero-ctas" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Btn href={AUDIT_CHECKOUT_URL} onClick={() => track('cta_click', { where: 'hero' })} style={{ padding: '16px 34px', fontSize: 17 }}>{LANDING.ctaPrimary} <span aria-hidden>→</span></Btn>
                <Btn onClick={() => { track('cta_click', { where: 'hero_secondary' }); document.getElementById('proof')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} variant="outline" style={{ padding: '16px 28px', fontSize: 16 }}>{LANDING.ctaSecondary.label}</Btn>
              </div>
              <p style={{ color: TEXT3, fontSize: 12.5, marginTop: 14 }}>{LANDING.ctaMicro}</p>
              <p style={{ color: '#D7E0D3', fontSize: 13, lineHeight: 1.5, maxWidth: 520, margin: '8px 0 0' }}>Tell me within 7 days if it wasn’t worth ₹199, and I’ll refund you. You keep the written plan either way.</p>
              <div className="rm-hero-rating" style={{ marginTop: 16 }}><RatingRow /></div>
              <div className="rm-audit-points" aria-label="Business audit includes" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', marginTop: 20, paddingTop: 16, borderTop: `1px solid ${LINE}`, color: '#D7E0D3', fontSize: 13, lineHeight: 1.45 }}>
                <span><b style={{ color: ACCENT }}>60 min</b> with both consultants</span>
                <span><b style={{ color: ACCENT }}>Written</b> business audit</span>
                <span><b style={{ color: ACCENT }}>100-day</b> action roadmap</span>
              </div>
            </Reveal>
          </div>
          <Reveal delay={150} style={{ flex: '1 1 300px', minWidth: 260, maxWidth: 400, margin: '0 auto' }}>
            <div style={{ position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/founder-golden-gate.webp" alt={`${LANDING.heroCard.name}, ${LANDING.heroCard.role}`} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', objectPosition: '50% 22%', borderRadius: 24, boxShadow: '0 30px 60px -24px rgba(0,0,0,.6)' }} />
              <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16, padding: '12px 16px', borderRadius: 12, background: 'rgba(7,10,6,.55)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,.18)', textAlign: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: 15.5, color: '#fff' }}>{LANDING.heroCard.credential}</span>
                {LANDING.heroCard.recruitedBy && (
                  <span style={{ display: 'block', marginTop: 6, fontWeight: 700, fontSize: 12.5, color: ACCENT }}>{LANDING.heroCard.recruitedBy}</span>
                )}
                {LANDING.heroCard.featuredIn && (
                  <span style={{ display: 'block', marginTop: 4, fontWeight: 600, fontSize: 11.5, color: 'rgba(255,255,255,.75)' }}>{LANDING.heroCard.featuredIn}</span>
                )}
              </div>
            </div>
            <div style={{ marginTop: 18, textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: 15 }}>{LANDING.heroCard.name}</span>
                <span style={{ color: TEXT3, fontSize: 13 }}>{LANDING.heroCard.role}</span>
              </div>
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 18 }}>
                {LANDING.heroCard.chips.map((c) => (
                  <span key={c.t} style={{ fontSize: 13, color: TEXT3 }}><strong style={{ color: '#fff', fontWeight: 800 }}>{c.t}</strong> {c.s}</span>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
        <PressStrip />
      </div>

      {/* ── What challenges they are facing (problem first, right after the hero) ── */}
      <section id="challenges" style={{ padding: SECY + ' ' + PADX + ' 0' }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={CHALLENGES.eyebrow} heading={CHALLENGES.heading} sub={CHALLENGES.sub} maxW={720} /></Reveal>
          <div className="rm-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 'clamp(14px,2.5vw,20px)' }}>
            {CHALLENGES.items.map((c, i) => (
              <Reveal key={c.t} delay={(i % 3) * 80}>
                <div className="rm-lift rm-glass-flat" style={{ borderRadius: CARD_RADIUS, padding: CARD_PAD, height: '100%' }}>
                  <span aria-hidden style={{ display: 'inline-flex', width: 34, height: 34, borderRadius: 10, background: 'rgba(232,128,111,.14)', color: '#E8806F', fontWeight: 800, fontSize: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>{i + 1}</span>
                  <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 8px' }}>{c.t}</h3>
                  <p style={{ color: TEXT2, fontSize: 14, lineHeight: 1.6, margin: 0 }}>{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div style={{ textAlign: 'center', marginTop: 30 }}>
              <p style={{ fontWeight: 700, fontSize: 16.5, lineHeight: 1.55, maxWidth: 660, margin: '0 auto 18px' }}>{CHALLENGES.close}</p>
              {CTA('challenges_cta')}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Meet Manisha: the second director on every audit call, shown
             before the client testimonials so the people behind the audit
             are seen first ── */}
      <section id="manisha" style={{ padding: SECY + ' ' + PADX + ' 0' }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal>
            <div style={{ display: 'flex', flexWrap: 'wrap', background: CARD, border: `1px solid ${LINE2}`, borderRadius: 24, overflow: 'hidden', boxShadow: CARD_SHADOW }}>
              <div style={{ flex: '1 1 340px', minHeight: 300, position: 'relative' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/manisha-studio.webp" alt={`${MANISHA.name}, ${MANISHA.shortRole} at The5th Global Consulting, in conversation`} width={1400} height={935} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 38%' }} />
                <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(7,10,6,0) 55%, rgba(7,10,6,.7))' }} />
                <div style={{ position: 'absolute', left: 18, bottom: 16, right: 18 }}>
                  <div style={{ fontWeight: 800, fontSize: 17, color: '#fff' }}>{MANISHA.name}</div>
                  <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,.78)', marginTop: 2 }}>Co-Founder &amp; Life Coach, The5th Global Consulting</div>
                </div>
              </div>
              <div style={{ flex: '1 1 380px', padding: 'clamp(24px,4.5vw,44px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 12 }}>A track record built across different businesses</div>
                <h2 className="rm-serif" style={{ fontSize: 'clamp(24px,4vw,38px)', margin: 0, fontWeight: 800, lineHeight: 1.12 }}>
                  <span style={{ color: ACCENT }}>More than $10 million</span> in business sales generated.
                </h2>
                <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.65, marginTop: 16 }}>
                  Manisha Satpute has contributed to generating over $10M in sales across multiple businesses, spanning coaching, consulting and retail.
                </p>
                <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.65, marginTop: 12 }}>
                  Her experience across different business models gives her a broader perspective on what drives revenue, where businesses lose opportunities, and what needs to change to support growth.
                </p>
                <p style={{ color: TEXT3, fontSize: 12.5, lineHeight: 1.55, marginTop: 18 }}>
                  The $10M+ figure represents cumulative business sales, not individual client results. Outcomes vary depending on each business and implementation.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Client testimonials: written and video reviews directly after
             the real-people hero section ── */}
      <section id="proof2" style={{ background: CARD2, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow="Client Testimonials" heading="Hear it from them directly." sub="Unscripted reactions from clients about their Roadmap experience. Tap any clip to play." maxW={620} /></Reveal>
          <Reveal><div style={{ marginBottom: SECY }}><TestimonialCard index={8} /></div></Reveal>
          <Reveal><VideoWall columns={3} limit={9} reliableOnly /></Reveal>
        </div>
      </section>

      {/* ── Client results teaser: 3 featured cases, moved up from the full
             case-studies section (now further down the page) so results show
             right after the hero instead of waiting until mid-scroll ── */}
      <section style={{ padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.caseStudies.eyebrow} heading={LANDING.caseStudies.teaserHeading} maxW={640} /></Reveal>
          <div className="rm-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 'clamp(14px,2.5vw,20px)' }}>
            {topProof.map((c, i) => <Reveal key={c.name} delay={i * 80}><ProofCard c={c} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* ── Section 02: social proof — compact stats strip + result pills ── */}
      <section id="proof" style={{ background: INK2, color: '#fff', padding: 'clamp(30px,5vw,48px) ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div className="rm-eyebrow" style={{ marginBottom: 10, color: ACCENT }}>{LANDING.proof.eyebrow}</div>
              <h2 className="rm-serif" style={{ fontSize: 'clamp(20px,3.2vw,28px)', margin: 0, fontWeight: 800, color: '#fff' }}>{LANDING.proof.heading}</h2>
            </div>
          </Reveal>
          <div className="rm-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, background: LINE, border: `1px solid ${LINE}`, borderRadius: CARD_RADIUS, overflow: 'hidden' }}>
            {[
              { b: '76', s: 'Coaches & consultants served' },
              { b: '12', s: 'Nations, coached remotely' },
              { b: RATING.score, s: 'Average client rating' },
              { b: '₹199', s: 'One-time business audit' },
            ].map((s, i) => (
              <Reveal key={s.s} delay={i * 90}>
                <div className="rm-lift rm-glass-flat" style={{ padding: '22px 18px', height: '100%' }}>
                  <strong className="rm-serif" style={{ display: 'block', fontSize: 'clamp(26px,3.6vw,36px)', fontWeight: 800, color: ACCENT, lineHeight: 1 }}><AnimatedStat value={s.b} /></strong>
                  <span style={{ display: 'block', marginTop: 9, fontSize: 12.5, color: 'rgba(255,255,255,.6)', lineHeight: 1.4 }}>{s.s}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}>
              {LANDING.proof.stats.map((st) => (
                <div key={st} style={{ background: 'rgba(255,255,255,.05)', border: `1px solid ${LINE2}`, borderRadius: 999, padding: '10px 18px' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: '#F2F6EC' }}>{st}</span>
                </div>
              ))}
            </div>
            <p style={{ color: 'rgba(255,255,255,.4)', fontSize: 11.5, textAlign: 'center', marginTop: 14 }}>{LANDING.proof.disclaimer}</p>
          </Reveal>
        </div>
      </section>

      {/* ── Section 05: what you get in the consultation ── */}
      <section id="deliverables" style={{ padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.deliverables.eyebrow} heading={LANDING.deliverables.heading} sub={LANDING.deliverables.sub} maxW={720} /></Reveal>
          <div className="rm-grid2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'clamp(16px,2.5vw,26px)', marginBottom: 'clamp(20px,3vw,32px)' }}>
            <Reveal>
              <div className="rm-lift rm-glass" style={{ borderRadius: CARD_RADIUS, padding: CARD_PAD, height: '100%' }}>
                <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 10 }}>ON THE 60-MINUTE CALL</div>
                <h3 className="rm-serif" style={{ fontSize: 'clamp(20px,2.4vw,24px)', fontWeight: 800, margin: '0 0 18px' }}>{LANDING.deliverables.onCall.title}</h3>
                <div style={{ display: 'grid', gap: 14 }}>
                  {LANDING.deliverables.onCall.items.map((it, i) => (
                    <div key={it} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: '#DBE3D6' }}>
                      <span aria-hidden style={{ flexShrink: 0, width: 26, height: 26, borderRadius: '50%', background: 'rgba(201,255,72,.14)', color: ACCENT, fontWeight: 800, fontSize: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
                      <span>{it}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="rm-lift rm-glass-accent" style={{ borderRadius: CARD_RADIUS, padding: CARD_PAD, height: '100%' }}>
                <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 10 }}>YOU LEAVE WITH</div>
                <h3 className="rm-serif" style={{ fontSize: 'clamp(20px,2.4vw,24px)', fontWeight: 800, margin: '0 0 18px' }}>{LANDING.deliverables.youLeave.title}</h3>
                <div style={{ display: 'grid', gap: 14 }}>
                  {LANDING.deliverables.youLeave.items.map((it) => (
                    <div key={it} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: '#DBE3D6' }}>
                      <span aria-hidden style={{ flexShrink: 0, color: ACCENT, fontWeight: 800, fontSize: 17, lineHeight: 1.3 }}>✓</span>
                      <span>{it}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
          <Reveal><IncludedExtras /></Reveal>
          <Reveal>
            <div className="rm-glass-flat" style={{ borderRadius: CARD_RADIUS, padding: 'clamp(16px,2.5vw,22px) clamp(18px,3vw,28px)', display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center', textAlign: 'center', flexWrap: 'wrap' }}>
              <span aria-hidden style={{ color: ACCENT, fontWeight: 800 }}>✓</span>
              <p style={{ margin: 0, color: '#DBE3D6', fontSize: 14.5, lineHeight: 1.55, fontWeight: 600, maxWidth: 640 }}>{LANDING.deliverables.protection}</p>
            </div>
            <p style={{ textAlign: 'center', color: TEXT3, fontSize: 12.5, lineHeight: 1.6, maxWidth: 620, margin: '14px auto 0' }}>{LANDING.deliverables.note}</p>
            <div style={{ textAlign: 'center', marginTop: 22 }}>{CTA('deliverables_cta')}</div>
          </Reveal>
        </div>
      </section>

      {/* ── Section 03: the problem — more advice vs. an actual diagnosis ── */}
      <section style={{ padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.problem.eyebrow} heading={LANDING.problem.heading} sub={LANDING.problem.sub} maxW={720} /></Reveal>
          <div className="rm-grid2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'clamp(16px,2.5vw,26px)' }}>
            <Reveal>
              <div className="rm-lift rm-glass" style={{ borderRadius: CARD_RADIUS, padding: CARD_PAD, height: '100%' }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT3, marginBottom: 16 }}>{LANDING.problem.moreAdvice.title}</div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {LANDING.problem.moreAdvice.items.map((it) => (
                    <div key={it} style={{ display: 'flex', gap: 10, fontSize: 14.5, color: TEXT2, lineHeight: 1.5 }}>
                      <span aria-hidden style={{ color: '#E8806F', fontWeight: 800, flexShrink: 0 }}>×</span>{it}
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="rm-lift rm-glass-accent" style={{ borderRadius: CARD_RADIUS, padding: CARD_PAD, height: '100%' }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.1em', textTransform: 'uppercase', color: ACCENT, marginBottom: 16 }}>{LANDING.problem.diagnosis.title}</div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {LANDING.problem.diagnosis.items.map((it) => (
                    <div key={it} style={{ display: 'flex', gap: 10, fontSize: 14.5, color: '#DBE3D6', lineHeight: 1.5 }}>
                      <span aria-hidden style={{ color: ACCENT, fontWeight: 800, flexShrink: 0 }}>✓</span>{it}
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
          <Reveal>
            <div style={{ textAlign: 'center', marginTop: 32 }}>
              <p style={{ fontWeight: 700, fontSize: 16.5, marginBottom: 18 }}>{LANDING.problem.close}</p>
              {CTA('problem_cta')}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Section 04: the 60-minute audit process ── */}
      <section id="call" style={{ background: CARD2, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.call.eyebrow} heading={LANDING.call.heading} sub={LANDING.call.sub} maxW={640} /></Reveal>
          <div className="rm-steps5" style={{ display: 'grid', gridTemplateColumns: `repeat(${LANDING.call.steps.length},1fr)`, gap: 'clamp(14px,2.5vw,20px)', marginTop: 12, maxWidth: LANDING.call.steps.length <= 3 ? 980 : undefined, marginLeft: 'auto', marginRight: 'auto' }}>
            {LANDING.call.steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 70}>
                <div className="rm-lift rm-glass-flat" style={{ borderRadius: 16, padding: 18, height: '100%' }}>
                  <div style={{ marginBottom: 12 }}><StepIcon kind={s.icon} /></div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: ACCENT, letterSpacing: '.08em', marginBottom: 8 }}>STEP {s.n}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 6px' }}>{s.t}</h3>
                  <p style={{ color: TEXT2, fontSize: 13, lineHeight: 1.5, margin: 0 }}>{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p style={{ textAlign: 'center', color: TEXT3, fontSize: 13.5, lineHeight: 1.6, maxWidth: 560, margin: '28px auto 0' }}>{LANDING.call.note}</p>
            <p style={{ textAlign: 'center', color: '#D7E0D3', fontSize: 14, lineHeight: 1.6, maxWidth: 760, margin: '16px auto 0' }}><strong style={{ color: ACCENT }}>Camera optional:</strong> audio-only is completely fine. Prefer not to get on a call? Ask for a written-only business audit at the same ₹199 price.</p>
          </Reveal>
        </div>
      </section>

      {/* ── Section 07: client results — featured proof cards + expandable grid ── */}
      <section style={{ padding: SECY_LG + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.caseStudies.eyebrow} heading={LANDING.caseStudies.heading} maxW={640} /></Reveal>
          <div className="rm-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 'clamp(14px,2.5vw,20px)' }}>
            {featuredProof.map((c, i) => <Reveal key={c.name} delay={(i % 3) * 80}><ProofCard c={c} /></Reveal>)}
          </div>
          {restProof.length > 0 && (
            <>
              {showAllProof && (
                <div className="rm-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 'clamp(14px,2.5vw,20px)', marginTop: 'clamp(14px,2.5vw,20px)' }}>
                  {restProof.map((c, i) => <Reveal key={c.name} delay={(i % 3) * 80}><ProofCard c={c} /></Reveal>)}
                </div>
              )}
              <div style={{ textAlign: 'center', marginTop: 28 }}>
                <button onClick={() => setShowAllProof((v) => !v)} className="rm-focus rm-pop"
                  style={{ background: 'transparent', border: `1px solid ${LINE2}`, color: '#F2F6EC', borderRadius: 999, padding: '12px 22px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  {showAllProof ? 'Show fewer results' : `Show all ${orderedProof.length} client results`}
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ── Section 08: founder / credibility — editorial two-column layout ── */}
      <section id="why-us" style={{ background: INK2, color: '#fff', padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.founder.eyebrow} heading={LANDING.founder.heading} dark maxW={640} /></Reveal>
          <div style={{ display: 'grid', gap: 20, marginTop: 4 }}>
            {[
              { ...LANDING.founder, photo: '/images/founder-avatar.webp' },
              { ...LANDING.founder2 },
            ].map((p) => (
              <Reveal key={p.name}>
                <div className="rm-founder-row rm-lift rm-glass" style={{ borderRadius: 20, padding: 'clamp(22px,4vw,34px)', display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flexShrink: 0, textAlign: 'center', width: 140, margin: '0 auto' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.photo} alt={p.name} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid rgba(255,255,255,.2)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    {'creds' in p && p.creds && (
                      <p style={{ fontSize: 13, color: 'rgba(255,255,255,.65)', margin: '0 0 14px' }}>{p.creds.join(', ')}</p>
                    )}
                    <blockquote style={{ margin: '0 0 14px', paddingLeft: 16, borderLeft: '3px solid ' + ACCENT, color: '#fff', fontSize: 16.5, lineHeight: 1.55, fontStyle: 'italic' }}>&ldquo;{p.quote}&rdquo;</blockquote>
                    <p style={{ color: 'rgba(255,255,255,.7)', fontSize: 14.5, lineHeight: 1.65, margin: '0 0 14px' }}>{p.body}</p>
                    <div style={{ fontWeight: 800, fontSize: 14.5 }}>{p.name}</div>
                    <div style={{ color: 'rgba(255,255,255,.5)', fontSize: 12.5 }}>{p.role}</div>
                    {'credsNote' in p && p.credsNote && (
                      <p style={{ fontSize: 12, color: 'rgba(255,255,255,.45)', marginTop: 10, maxWidth: 480 }}>{p.credsNote}</p>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          {/* Two real photos backing the "recruited by" claim above: a
              ClickFunnels event and the Millionaire Mindset Mastermind. */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 20, marginTop: 20 }}>
            <Reveal>
              <figure style={{ margin: 0 }}>
                <div className="rm-photo-frame" style={{ borderRadius: 16, boxShadow: '0 20px 40px -20px rgba(0,0,0,.6)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/founder-clickfunnels-event.webp" alt="Indrodip Ghosh at a ClickFunnels event" style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }} />
                </div>
                <figcaption style={{ textAlign: 'center', marginTop: 10, fontSize: 13, color: 'rgba(255,255,255,.55)' }}>At a ClickFunnels event.</figcaption>
              </figure>
            </Reveal>
            <Reveal delay={90}>
              <figure style={{ margin: 0 }}>
                <div className="rm-photo-frame" style={{ borderRadius: 16, boxShadow: '0 20px 40px -20px rgba(0,0,0,.6)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/founder-mastermind-event.webp" alt="Indrodip Ghosh at the Millionaire Mindset Mastermind" style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }} />
                </div>
                <figcaption style={{ textAlign: 'center', marginTop: 10, fontSize: 13, color: 'rgba(255,255,255,.55)' }}>At the Millionaire Mindset Mastermind.</figcaption>
              </figure>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Section 09: FAQ accordion + final booking card ── */}
      <section id="faq" style={{ padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: 740, margin: '0 auto' }}>
          <Reveal><SectionHead eyebrow={LANDING.faq.eyebrow} heading={LANDING.faq.heading} maxW={620} /></Reveal>
          <Reveal><FaqAccordion items={LANDING.faq.items} /></Reveal>
        </div>
      </section>

      {/* ── About the founder (second-last section, before the final booking card) ── */}
      <section id="about-founder" style={{ background: CARD2, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: MAXW, margin: '0 auto', display: 'flex', gap: 'clamp(24px,5vw,56px)', alignItems: 'center', flexWrap: 'wrap' }}>
          <Reveal style={{ flex: '1 1 320px', minWidth: 280 }}>
            <div className="rm-photo-frame" style={{ borderRadius: 22, overflow: 'hidden', boxShadow: '0 28px 56px -28px rgba(0,0,0,.7)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/founder-golden-gate.webp" alt="Indrodip Ghosh, Founder and AI Coach at The5th Global Consulting" width={900} height={1100} loading="lazy" style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '4/5', objectFit: 'cover' }} />
            </div>
          </Reveal>
          <Reveal delay={80} style={{ flex: '1 1 380px', minWidth: 280 }}>
            <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 12 }}>ABOUT THE FOUNDER</div>
            <h2 className="rm-serif" style={{ fontSize: 'clamp(26px,4.4vw,40px)', margin: '0 0 6px', fontWeight: 800, lineHeight: 1.1 }}>Meet Indrodip Ghosh</h2>
            <div style={{ color: TEXT3, fontSize: 14, fontWeight: 600, marginBottom: 18 }}>Founder &amp; AI Coach, The5th Global Consulting</div>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 14px' }}>
              Indrodip is the founder of The5th Global Consulting and a consumer psychologist trained at the University of California, Berkeley.
            </p>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 14px' }}>
              He started in digital marketing and ran an agency working with international clients across Southeast Asia. Along the way he saw the same pattern again and again: talented professionals who rarely got paid for the value they created. That gap is what built The5th.
            </p>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 14px' }}>
              He built The5th AI from scratch, and you will get access to it. It is an AI startup backed by University of California alumni, at an approximate valuation of $6M.
            </p>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 20px' }}>
              Today he combines business strategy, consumer psychology and AI to help trainers, coaches and consultants find the bottleneck in their offer, buyer and high ticket sales process, and build a system that closes high ticket clients. He personally leads every audit call, together with Manisha.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
              {['Consumer Psychologist, University of California, Berkeley', 'Built The5th AI from scratch', 'AI startup, ~$6M valuation', 'Featured in ClickFunnels and Mastermind.com'].map((c) => (
                <span key={c} style={{ border: `1px solid ${LINE2}`, background: 'rgba(255,255,255,.04)', color: '#DBE3D6', borderRadius: 999, padding: '8px 14px', fontSize: 13, fontWeight: 600 }}>{c}</span>
              ))}
            </div>
            {CTA('about_founder_cta')}
          </Reveal>
        </div>
        {/* Co-founder bio, directly below the founder bio */}
        <div id="about-cofounder" style={{ maxWidth: MAXW, margin: 'clamp(40px,6vw,72px) auto 0', display: 'flex', gap: 'clamp(24px,5vw,56px)', alignItems: 'center', flexWrap: 'wrap' }}>
          <Reveal style={{ flex: '1 1 320px', minWidth: 280 }}>
            <div className="rm-eyebrow" style={{ color: ACCENT, marginBottom: 12 }}>ABOUT THE CO-FOUNDER</div>
            <h2 className="rm-serif" style={{ fontSize: 'clamp(26px,4.4vw,40px)', margin: '0 0 6px', fontWeight: 800, lineHeight: 1.1 }}>Meet Manisha Satpute</h2>
            <div style={{ color: TEXT3, fontSize: 14, fontWeight: 600, marginBottom: 18 }}>Co-Founder &amp; Life Coach, The5th Global Consulting</div>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 14px' }}>
              Manisha is the co-founder of The5th Global Consulting. She has contributed to generating over $10M in sales across multiple businesses, spanning coaching, consulting and retail.
            </p>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 14px' }}>
              Her experience across different business models gives her a broader perspective on what drives revenue, where businesses lose opportunities, and what needs to change to support growth.
            </p>
            <p style={{ color: TEXT2, fontSize: 16, lineHeight: 1.7, margin: '0 0 20px' }}>
              She joins Indrodip on every audit call, so your offer, your buyer and your sales process are reviewed from both a business and a coaching angle.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              {['Co-Founder & Life Coach', '$10M+ cumulative business sales', 'Coaching, consulting and retail'].map((c) => (
                <span key={c} style={{ border: `1px solid ${LINE2}`, background: 'rgba(255,255,255,.04)', color: '#DBE3D6', borderRadius: 999, padding: '8px 14px', fontSize: 13, fontWeight: 600 }}>{c}</span>
              ))}
            </div>
            <p style={{ color: TEXT3, fontSize: 12.5, lineHeight: 1.55, margin: 0 }}>The $10M+ figure represents cumulative business sales, not individual client results. Outcomes vary depending on each business and implementation.</p>
          </Reveal>
          <Reveal delay={80} style={{ flex: '1 1 320px', minWidth: 280 }}>
            <div className="rm-photo-frame" style={{ borderRadius: 22, overflow: 'hidden', boxShadow: '0 28px 56px -28px rgba(0,0,0,.7)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/manisha-studio.webp" alt="Manisha Satpute, Co-Founder and Life Coach at The5th Global Consulting" width={1400} height={935} loading="lazy" style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '4/3', objectFit: 'cover', objectPosition: '50% 38%' }} />
            </div>
          </Reveal>
        </div>
      </section>

      <section id="apply" style={{ background: INK2, padding: SECY + ' ' + PADX }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <Reveal>
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div className="rm-eyebrow" style={{ marginBottom: 12, color: ACCENT }}>{LANDING.apply.eyebrow}</div>
              <h2 className="rm-serif" style={{ fontSize: 'clamp(24px,4vw,38px)', margin: 0, fontWeight: 800, color: '#fff', lineHeight: 1.12, maxWidth: 680, marginLeft: 'auto', marginRight: 'auto' }}>{LANDING.apply.heading}</h2>
            </div>
          </Reveal>
          <Reveal>
            <div className="rm-glass-accent" style={{ borderRadius: 26, padding: 'clamp(26px,5vw,48px)', textAlign: 'center' }}>
              <div className="rm-cols2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 30px', textAlign: 'left', maxWidth: 560, margin: '0 auto 24px' }}>
                {LANDING.apply.includes.map((it) => (
                  <div key={it} style={{ display: 'flex', gap: 10, fontSize: 14, color: '#DBE3D6', lineHeight: 1.4 }}>
                    <span aria-hidden style={{ color: ACCENT, fontWeight: 800, flexShrink: 0 }}>✓</span>{it}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 14, color: TEXT2, fontWeight: 700, marginBottom: 20 }}>{LANDING.apply.priceNote}</div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>{CTA('apply_card')}</div>
              <p style={{ color: ACCENT, fontSize: 13, fontWeight: 800, marginTop: 16, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>{LANDING.guarantee}</p>
            </div>
          </Reveal>
          <Reveal>
            <p style={{ color: 'rgba(255,255,255,.55)', fontSize: 12.5, marginTop: 28, maxWidth: 680, margin: '28px auto 0', textAlign: 'center' }}>{LANDING.apply.micro}</p>
          </Reveal>
        </div>
      </section>

      <Footer legal={INDIA_LEGAL} />

      {/* Sticky mobile CTA */}
      <div className="rm-sticky-cta" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, padding: '10px 14px calc(10px + env(safe-area-inset-bottom))', background: 'rgba(7,10,6,.92)', backdropFilter: 'saturate(140%) blur(12px)', borderTop: `1px solid ${LINE}`, transform: showSticky ? 'translateY(0)' : 'translateY(120%)', transition: 'transform .3s cubic-bezier(.2,.7,.2,1)', boxShadow: '0 -8px 30px -20px rgba(0,0,0,.6)' }}>
        <a href={AUDIT_CHECKOUT_URL} onClick={() => track('cta_click', { where: 'sticky' })} className="rm-focus" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap', background: ACCENT, color: ACCENT_TEXT, border: 'none', borderRadius: 999, padding: '15px 18px', fontSize: 'clamp(13.5px,4vw,15.5px)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' }}>Book My Audit — ₹199 <span aria-hidden>→</span></a>
      </div>

      <style>{`
        .rm-extra-card{background:linear-gradient(150deg,rgba(201,255,72,.095),rgba(255,255,255,.025));border:1px solid rgba(201,255,72,.24)}
        .rm-book-stage{height:280px;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 48%,rgba(201,255,72,.11),transparent 58%),#10160e;border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden}
        .rm-book-object{position:relative;display:flex;align-items:stretch;filter:drop-shadow(18px 20px 18px rgba(0,0,0,.5));transform:perspective(900px) rotateY(-9deg) rotateX(2deg);transition:transform .45s cubic-bezier(.16,1,.3,1)}
        .rm-extra-card:hover .rm-book-object{transform:perspective(900px) rotateY(-4deg) rotateX(0) translateY(-3px)}
        .rm-book-cover{width:176px;height:236px;padding:17px 15px 12px;display:flex;flex-direction:column;color:#f5f4eb;background:linear-gradient(150deg,#103d2a,#082719 70%,#061b13);border:1px solid rgba(255,255,255,.12);box-shadow:inset 5px 0 10px rgba(255,255,255,.035);position:relative;overflow:hidden}
        .rm-book-cover:before,.rm-book-cover:after{content:'';position:absolute;width:175px;height:175px;border:1px solid rgba(201,255,72,.14);border-radius:50%;pointer-events:none}
        .rm-book-cover:before{right:-122px;top:61px}.rm-book-cover:after{left:-145px;bottom:-138px}
        .rm-book-series{font-size:5.5px;letter-spacing:.28em;color:#c9ff48;font-weight:800;white-space:nowrap;border-bottom:1px solid rgba(201,255,72,.32);padding-bottom:7px}
        .rm-book-nine{display:flex;align-items:center;gap:5px;margin-top:13px;color:#c9ff48}.rm-book-nine span{font-size:22px;line-height:1;font-weight:900;border:2px solid #c9ff48;border-radius:50%;width:28px;height:28px;display:grid;place-items:center}.rm-book-nine small{font-size:5.5px;letter-spacing:.22em;font-weight:800}
        .rm-book-title{font-size:23px;line-height:.91;font-weight:900;letter-spacing:-.055em;margin-top:9px}.rm-book-title i{font-size:11px;display:block;text-align:center;letter-spacing:.16em;font-style:normal;color:#c9ff48;margin:4px 0}.rm-book-title strong{font-size:29px;color:#c9ff48}
        .rm-book-tagline{font-size:6.4px;line-height:1.4;font-weight:800;margin-top:auto}.rm-book-tagline b{color:#c9ff48}.rm-book-authors{font-size:4.7px;letter-spacing:.12em;margin-top:10px;color:rgba(255,255,255,.68);white-space:nowrap}
        .rm-book-pages{width:9px;background:repeating-linear-gradient(0deg,#e7e4d5 0 2px,#f8f5e8 2px 4px);clip-path:polygon(0 1%,100% 0,100% 99%,0 100%);margin:2px 0}
        .rm-ai-preview{display:flex;min-height:280px;background:#f7f5ef;color:#26332b;border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden}
        .rm-ai-sidebar{width:142px;flex:0 0 142px;padding:15px 9px;background:#f0ede4;border-right:1px solid #e4e0d5}
        .rm-ai-brand{display:flex;align-items:center;gap:7px;font:700 11px Georgia,serif;margin:0 0 14px 3px}.rm-ai-brand>span,.rm-ai-mark{width:20px;height:20px;border-radius:7px;background:#244e32;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:800}
        .rm-ai-nav{height:25px;display:flex;align-items:center;gap:8px;padding:0 7px;border-radius:7px;color:#536057;font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:3px 0}.rm-ai-nav>span{width:11px;text-align:center;font-size:11px;flex-shrink:0}.rm-ai-nav.is-active{background:#e4e0d4;color:#26332b;font-weight:700}
        .rm-ai-main{flex:1;min-width:0;padding:12px 15px 13px;display:flex;flex-direction:column;align-items:center;position:relative}
        .rm-ai-top{width:100%;display:flex;align-items:center;gap:7px;font-size:9px;padding-bottom:13px;border-bottom:1px solid #e9e5db}.rm-ai-session{margin-left:auto;font-size:7px;color:#879087}.rm-ai-welcome{text-align:center;margin:23px 0 16px}.rm-ai-spark{font-size:14px;color:#46694d}.rm-ai-welcome h4{font:700 25px Georgia,serif;margin:6px 0;color:#1d2d22;letter-spacing:-.04em}.rm-ai-welcome p{color:#7b847c;font-size:9px;margin:0}
        .rm-ai-composer{width:100%;max-width:440px;border:1px solid #e5e1d7;border-radius:11px;background:white;box-shadow:0 5px 18px rgba(40,48,38,.07);padding:11px;color:#8a908a;font-size:8px;min-height:57px}.rm-ai-composer>div{display:flex;align-items:center;justify-content:space-between;margin-top:9px;font-size:7px}.rm-ai-send{width:18px;height:18px;display:grid;place-items:center;border-radius:50%;background:#e9e4d6;color:#536057;font-size:11px}
        .rm-ai-prompts{display:flex;justify-content:center;flex-wrap:wrap;gap:5px;margin-top:10px;max-width:450px}.rm-ai-prompts span{padding:6px 8px;border:1px solid #e5e0d5;border-radius:999px;background:#fff;color:#49564b;font-size:7px;line-height:1.2}
        .rm-value-chip{display:inline-flex;align-items:center;gap:10px;border:1px solid rgba(201,255,72,.3);border-radius:999px;background:rgba(201,255,72,.08);padding:8px 12px;color:#c8d2c1;font-size:11px}.rm-value-chip strong{color:#c9ff48;font-size:12px}
        @media(max-width:768px){.rm-book-stage,.rm-ai-preview{min-height:252px;height:252px}.rm-ai-sidebar{width:104px;flex-basis:104px;padding:12px 6px}.rm-ai-nav{font-size:7px;gap:5px;padding:0 4px}.rm-ai-main{padding:10px 9px}.rm-ai-welcome{margin:19px 0 13px}.rm-ai-welcome h4{font-size:21px}.rm-ai-prompts span{font-size:6.3px}.rm-book-cover{transform:scale(.93)}}
        html:not([data-hv="b"]) .hv-b{display:none!important}html[data-hv="b"] .hv-a{display:none!important}
        .rm-sticky-cta{display:none}
        @media(max-width:768px){.rm-sticky-cta{display:block}footer{padding-bottom:100px!important}}
        @media(max-width:900px){.rm-hero{flex-direction:column;text-align:center}.rm-hero > div:first-child{text-align:center}.rm-hero p{margin-left:auto;margin-right:auto}.rm-hero-ctas,.rm-hero-rating>div{justify-content:center!important}}
        @media(min-width:769px) and (max-width:1024px){.rm-grid3{grid-template-columns:1fr 1fr!important}.rm-steps5{grid-template-columns:1fr 1fr 1fr!important}}
        @media(max-width:768px){.rm-grid2,.rm-grid3,.rm-steps5,.rm-stats,.rm-calc-grid,.rm-cols2,.rm-cap-grid{grid-template-columns:1fr!important}.rm-founder-row{flex-direction:column;align-items:center!important;text-align:center}}
        @media(min-width:769px) and (max-width:1024px){.rm-cap-grid{grid-template-columns:1fr 1fr!important}}
      `}</style>
    </div>
  )
}
