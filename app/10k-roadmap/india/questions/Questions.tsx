'use client'
/* Step 2: a few questions (India). A native, Typeform-style form: one question
   per screen, big type, progress bar, keyboard friendly (Enter to continue,
   A/B/C to pick an option), voice dictation on the long answers, and progress
   kept if the page is refreshed. Answers are saved through
   /api/10k-roadmap/diagnostic, then the visitor goes to the thank-you page.
   The call is already booked, so this only helps us prepare. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { T } from '../config'
import { Btn } from '../../ui'
import { track } from '../../track'

type Kind = 'long' | 'short' | 'choice' | 'email'
interface Q { id: string; kind: Kind; title: string; hint?: string; placeholder?: string; options?: string[]; required: boolean }

const QUESTIONS: Q[] = [
  { id: 'what_you_do', kind: 'long', required: true, title: 'What do you do, and who do you help?', hint: 'A sentence or two is enough. Type it, or tap the mic and just talk.', placeholder: 'Type your answer here…' },
  { id: 'revenue', kind: 'choice', required: true, title: 'What is your average monthly revenue from your business right now?', options: ['Nothing yet', 'Under ₹50,000', '₹50,000 to ₹2 lakh', '₹2 lakh to ₹5 lakh', '₹5 lakh or more'] },
  { id: 'goal', kind: 'choice', required: true, title: 'What monthly revenue do you want to reach?', options: ['₹2 to ₹5 lakh', '₹5 to ₹10 lakh', '₹10 to ₹20 lakh', '₹20 lakh or more'] },
  { id: 'offer_price', kind: 'short', required: true, title: 'What do you charge for your main offer today?', hint: 'Include what the client gets, if you can.', placeholder: 'e.g. ₹25,000 for a 3-month program' },
  { id: 'blocker', kind: 'long', required: true, title: 'What is the biggest thing stopping you from closing high ticket clients?', hint: 'Be honest. The more specific you are, the more useful your call will be.', placeholder: 'Type your answer here…' },
  { id: 'anything_else', kind: 'long', required: false, title: 'Anything else you want us to know before the call?', hint: 'Optional. You can skip this one.', placeholder: 'Type your answer here…' },
]
const EMAIL_Q: Q = { id: 'email', kind: 'email', required: true, title: 'What is your email address?', hint: 'The one you used when you booked, so we can match your answers to your call.', placeholder: 'name@example.com' }
const LETTERS = 'ABCDEFGH'
const STORE = 'in_deep_answers_v1'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Rec = { new (): { lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void } }

export default function Questions() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [needEmail, setNeedEmail] = useState(false)
  const [ready, setReady] = useState(false)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [canDictate, setCanDictate] = useState(false)
  const recRef = useRef<InstanceType<Rec> | null>(null)
  const fieldRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null)

  // Restore the email (URL, then session) and any saved progress.
  useEffect(() => {
    let em = ''
    try { em = (new URLSearchParams(window.location.search).get('email') || '').trim().toLowerCase() || sessionStorage.getItem('audit_email') || '' } catch { /* noop */ }
    let saved: { a?: Record<string, string>; i?: number } = {}
    try { saved = JSON.parse(sessionStorage.getItem(STORE) || '{}') } catch { /* noop */ }
    Promise.resolve().then(() => {
      setEmail(em); setNeedEmail(!em); if (saved.a) setAnswers(saved.a); if (typeof saved.i === 'number') setI(saved.i)
      setCanDictate(Boolean((window as unknown as { SpeechRecognition?: Rec; webkitSpeechRecognition?: Rec }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: Rec }).webkitSpeechRecognition))
      setReady(true)
    })
    track('deep_application_started')
  }, [])

  const steps = useMemo(() => (needEmail ? [EMAIL_Q, ...QUESTIONS] : QUESTIONS), [needEmail])
  const total = steps.length
  const q = steps[Math.min(i, total - 1)]
  const value = q.kind === 'email' ? (email || answers.email || '') : (answers[q.id] || '')

  useEffect(() => { try { sessionStorage.setItem(STORE, JSON.stringify({ a: answers, i })) } catch { /* noop */ } }, [answers, i])
  // Focus the field on each new screen (not for choices).
  useEffect(() => { if (ready && q.kind !== 'choice') { const t = setTimeout(() => fieldRef.current?.focus(), 380); return () => clearTimeout(t) } }, [ready, i, q.kind])
  const stopDictation = useCallback(() => { try { recRef.current?.stop() } catch { /* noop */ } setListening(false) }, [])
  useEffect(() => () => { try { recRef.current?.stop() } catch { /* noop */ } }, [])

  const set = (id: string, v: string) => { setErr(''); setAnswers((a) => ({ ...a, [id]: v })) }

  const submit = useCallback(async (final: Record<string, string>, em: string) => {
    setBusy(true); setErr('')
    try {
      const payload: Record<string, string> = {}
      for (const x of QUESTIONS) if (final[x.id]) payload[x.id] = final[x.id]
      let res = await fetch('/api/10k-roadmap/diagnostic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, answers: payload }) })
      // 404 = the booking has not synced to the lead yet. Retry a few times, then let the visitor through.
      for (let t = 0; t < 3 && res.status === 404; t++) {
        await new Promise((r) => setTimeout(r, 1500))
        res = await fetch('/api/10k-roadmap/diagnostic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, answers: payload }) })
      }
      if (!res.ok && res.status !== 404) throw new Error('save failed')
      track('deep_application_completed')
      try { sessionStorage.removeItem(STORE); sessionStorage.setItem('audit_email', em) } catch { /* noop */ }
      router.push(`/10k-roadmap/india/thank-you?email=${encodeURIComponent(em)}`)
    } catch {
      setBusy(false); setErr('We could not save your answers. Please check your connection and press OK again.')
    }
  }, [router])

  const next = useCallback((override?: string) => {
    stopDictation()
    const v = (override ?? value).trim()
    if (q.kind === 'email') {
      if (!EMAIL_RE.test(v)) { setErr('Please enter a valid email address.'); return }
      setEmail(v.toLowerCase()); setAnswers((a) => ({ ...a, email: v.toLowerCase() })); setDir(1); setI(1)  // email step is index 0, so move to 1
      return
    }
    if (q.required && !v) { setErr(q.kind === 'choice' ? 'Please choose an option.' : 'Please answer this question to continue.'); return }
    const merged = { ...answers, [q.id]: v }
    if (override !== undefined) setAnswers(merged)
    if (i >= total - 1) { void submit(merged, email || (merged.email || '')); return }
    setDir(1); setI(i + 1)
  }, [q, value, answers, i, total, email, submit, stopDictation])

  const back = () => { stopDictation(); setErr(''); if (i > 0) { setDir(-1); setI(i - 1) } }

  const pick = (opt: string) => { set(q.id, opt); setTimeout(() => next(opt), 240) }

  // Keyboard: letter keys choose an option; Enter continues (Shift+Enter = new line in long answers).
  useEffect(() => {
    if (!ready || busy) return
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (q.kind === 'choice') {
        const idx = LETTERS.indexOf(e.key.toUpperCase())
        if (idx >= 0 && idx < (q.options?.length || 0) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(q.options![idx]) }
        else if (e.key === 'Enter' && value) { e.preventDefault(); next() }
      } else if (e.key === 'Enter' && !(tag === 'TEXTAREA' && e.shiftKey)) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, busy, q, value, i, answers, email])

  const toggleDictation = () => {
    if (listening) { stopDictation(); return }
    const W = window as unknown as { SpeechRecognition?: Rec; webkitSpeechRecognition?: Rec }
    const R = W.SpeechRecognition || W.webkitSpeechRecognition
    if (!R) return
    const rec = new R(); rec.lang = 'en-IN'; rec.interimResults = false; rec.continuous = true
    const base = value ? value.trimEnd() + ' ' : ''
    let said = ''
    rec.onresult = (e) => { let t = ''; for (let k = e.resultIndex; k < e.results.length; k++) t += e.results[k][0].transcript + ' '; said += t; set(q.id, (base + said).trim()) }
    rec.onend = () => setListening(false); rec.onerror = () => setListening(false)
    recRef.current = rec; setListening(true); try { rec.start() } catch { setListening(false) }
  }

  const progress = ready ? Math.round(((i + (value ? 0.5 : 0.15)) / total) * 100) : 0
  const field: React.CSSProperties = { width: '100%', background: 'transparent', border: 'none', borderBottom: `2px solid ${T.lineStrong}`, color: T.text, fontFamily: T.sans, fontSize: 'clamp(20px,3.2vw,28px)', padding: '10px 2px 12px', outline: 'none', borderRadius: 0, resize: 'none' }

  return (
    <div style={{ minHeight: 'min(70vh,640px)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div className="rm-eyebrow" style={{ marginBottom: 8 }}>Call booked · Step 2 of 3</div>
        <p style={{ color: T.text2, fontSize: 14.5, lineHeight: 1.55, maxWidth: 520, margin: '0 auto' }}>A few quick questions so your 60 minutes is specific to your business, not generic. About two minutes.</p>
      </div>

      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Progress" style={{ height: 4, borderRadius: 99, background: T.line, overflow: 'hidden', marginBottom: 28 }}>
        <div style={{ width: `${progress}%`, height: '100%', background: T.accent, borderRadius: 99, transition: 'width .45s cubic-bezier(.16,1,.3,1)' }} />
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', padding: '4px 2px' }}>
        {ready && (
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={q.id} custom={dir}
              variants={{ enter: (d: number) => ({ opacity: 0, y: 34 * d }), center: { opacity: 1, y: 0 }, exit: (d: number) => ({ opacity: 0, y: -34 * d }) }}
              initial="enter" animate="center" exit="exit" transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span aria-hidden style={{ color: T.accent, fontWeight: 800, fontSize: 'clamp(15px,2vw,18px)', paddingTop: 7, whiteSpace: 'nowrap' }}>{i + 1} →</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h1 className="rm-serif" style={{ fontSize: 'clamp(22px,3.6vw,34px)', lineHeight: 1.2, margin: '0 0 8px', fontWeight: 700 }}>
                    {q.title}{!q.required && <span style={{ color: T.text3, fontWeight: 500, fontSize: '.55em', marginLeft: 10 }}>optional</span>}
                  </h1>
                  {q.hint && <p style={{ color: T.text2, fontSize: 15, lineHeight: 1.5, margin: '0 0 22px' }}>{q.hint}</p>}

                  {q.kind === 'choice' && (
                    <div role="radiogroup" aria-label={q.title} style={{ display: 'grid', gap: 10, maxWidth: 520, marginTop: q.hint ? 0 : 22 }}>
                      {q.options!.map((o, k) => {
                        const on = value === o
                        return (
                          <button key={o} type="button" role="radio" aria-checked={on} onClick={() => pick(o)} disabled={busy}
                            style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', width: '100%', padding: '14px 16px', borderRadius: 12, cursor: 'pointer', fontFamily: T.sans, fontSize: 16.5, fontWeight: 600, color: T.text, background: on ? T.accentSoft : 'rgba(255,255,255,.04)', border: `1.5px solid ${on ? T.accent : T.lineStrong}`, transition: 'background .15s, border-color .15s, transform .15s' }}>
                            <span aria-hidden style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 6, border: `1.5px solid ${on ? T.accent : T.lineStrong}`, color: on ? T.accentText : T.text2, background: on ? T.accent : 'transparent', fontSize: 12.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{LETTERS[k]}</span>
                            {o}
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {(q.kind === 'short' || q.kind === 'email') && (
                    <input ref={fieldRef} className="rm-focus" type={q.kind === 'email' ? 'email' : 'text'} inputMode={q.kind === 'email' ? 'email' : undefined} autoComplete={q.kind === 'email' ? 'email' : 'off'} value={value} onChange={(e) => q.kind === 'email' ? setAnswers((a) => ({ ...a, email: e.target.value })) : set(q.id, e.target.value)} placeholder={q.placeholder} maxLength={q.kind === 'email' ? 120 : 160} aria-label={q.title} style={field} />
                  )}

                  {q.kind === 'long' && (
                    <>
                      <textarea ref={fieldRef} className="rm-focus" rows={3} value={value} onChange={(e) => set(q.id, e.target.value)} placeholder={q.placeholder} maxLength={1100} aria-label={q.title} style={{ ...field, lineHeight: 1.4, minHeight: 96 }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
                        {canDictate && (
                          <button type="button" onClick={toggleDictation} aria-pressed={listening}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderRadius: 999, cursor: 'pointer', fontFamily: T.sans, fontSize: 14, fontWeight: 700, color: listening ? T.accentText : T.text, background: listening ? T.accent : 'rgba(255,255,255,.06)', border: `1px solid ${listening ? T.accent : T.lineStrong}` }}>
                            <span aria-hidden>{listening ? '●' : '🎙'}</span>{listening ? 'Listening… tap to stop' : 'Tap to talk'}
                          </button>
                        )}
                        <span style={{ color: T.text3, fontSize: 12.5 }}>Shift + Enter for a new line</span>
                      </div>
                    </>
                  )}

                  {err && <p role="alert" style={{ color: '#F08A7E', fontSize: 14, margin: '14px 0 0' }}>{err}</p>}

                  {q.kind !== 'choice' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 24, flexWrap: 'wrap' }}>
                      <Btn onClick={() => next()} disabled={busy} style={{ padding: '13px 26px', minHeight: 48 }}>{busy ? 'Saving…' : i >= total - 1 ? 'Submit ✓' : 'OK ✓'}</Btn>
                      <span style={{ color: T.text3, fontSize: 13 }}>press <b style={{ color: T.text2 }}>Enter ↵</b></span>
                      {!q.required && !busy && (
                        <button type="button" onClick={() => next('')} style={{ background: 'none', border: 'none', color: T.text3, textDecoration: 'underline', cursor: 'pointer', fontFamily: T.sans, fontSize: 13.5 }}>Skip</button>
                      )}
                    </div>
                  )}
                  {q.kind === 'choice' && <p style={{ color: T.text3, fontSize: 13, margin: '14px 0 0' }}>Press the letter, or tap an option.</p>}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, color: T.text3, fontSize: 13 }}>
        <button type="button" onClick={back} disabled={i === 0 || busy} aria-label="Previous question" style={{ background: 'none', border: `1px solid ${T.lineStrong}`, color: i === 0 ? T.text3 : T.text, opacity: i === 0 ? 0.4 : 1, borderRadius: 999, padding: '8px 16px', cursor: i === 0 ? 'default' : 'pointer', fontFamily: T.sans, fontSize: 13.5, fontWeight: 600 }}>← Back</button>
        <span>{Math.min(i + 1, total)} of {total}</span>
      </div>
    </div>
  )
}
