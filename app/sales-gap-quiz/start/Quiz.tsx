'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QUESTIONS, Q_COUNT, DIM_IDS } from '@/lib/sales-gap/questions'
import { DIMS } from '@/lib/sales-gap/content'
import { encode } from '@/lib/sales-gap/engine'

const Check = () => (<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.6 3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>)
const Chevron = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M8.6 3 4.6 7l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>)

const PER_DIM = DIM_IDS.map((id) => QUESTIONS.filter((q) => q.dim === id).length)

export default function Quiz({ initialAnswer }: { initialAnswer?: number }) {
  const router = useRouter()
  const seeded = typeof initialAnswer === 'number'
  const [i, setI] = useState(seeded ? 1 : 0)
  const [picks, setPicks] = useState<number[]>(seeded ? [initialAnswer] : [])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const lock = useRef(false)

  const capture = i >= Q_COUNT
  const progress = Math.min(i, Q_COUNT) / Q_COUNT

  function pick(oi: number) {
    if (lock.current) return
    lock.current = true
    setPicks((p) => { const n = p.slice(0, i); n[i] = oi; return n })
    setTimeout(() => { setI((x) => x + 1); lock.current = false; window.scrollTo({ top: 0, behavior: 'smooth' }) }, 220)
  }

  useEffect(() => {
    if (capture) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= QUESTIONS[i].opts.length) pick(n - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setErr('')
    const n = name.trim(), em = email.trim()
    if (!n) return setErr('Please enter your first name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return setErr('Please enter a valid email address.')
    setBusy(true)
    const code = encode(picks)
    try {
      const utm = Array.from(new URLSearchParams(window.location.search).entries()).filter(([k]) => k.startsWith('utm_')).map(([k, v]) => `${k}=${v}`).join('&')
      const res = await fetch('/api/sales-gap/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, email: em, code, website: hp, utm }) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { setErr(j.error || 'Something went wrong. Please try again.'); setBusy(false); return }
      router.push(`/sales-gap-quiz/thank-you?c=${code}&n=${encodeURIComponent(n.split(' ')[0])}&sent=1`)
    } catch {
      setErr('Network problem. Please try again.'); setBusy(false)
    }
  }

  const q = capture ? null : QUESTIONS[i]
  const curDim = q ? DIM_IDS.indexOf(q.dim) : DIM_IDS.length
  const doneIn = (d: number) => QUESTIONS.slice(0, Math.min(i, Q_COUNT)).filter((x) => x.dim === DIM_IDS[d]).length

  return (
    <main id="main" className="qz"><div className="sg-wrap"><div className="qz__grid">
      <aside className="qz__rail" aria-label="Your progress">
        <div className="qz__bar" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><i style={{ ['--p' as string]: progress }} /></div>
        <p className="qz__now">{q ? `${DIMS[q.dim].name}, question ${i + 1} of ${Q_COUNT}` : 'All questions answered'}</p>
        <ol className="qz__areas">
          {DIM_IDS.map((id, d) => {
            const state = d < curDim || (d === curDim && doneIn(d) === PER_DIM[d]) ? 'done' : d === curDim ? 'current' : 'todo'
            return (<li key={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}><span className="qz__dot">{state === 'done' ? <Check /> : null}</span>{DIMS[id].name}</li>)
          })}
        </ol>
      </aside>

      {capture ? (
        <section className="qz__stage" aria-labelledby="done-h">
          <h1 id="done-h" style={{ fontSize: 'var(--text-q)', maxWidth: '16ch' }}>Your Sales Gap Report is ready.</h1>
          <p className="sg-lead">Tell us where to send your PDF. Your result is on the next screen.</p>
          <form className="sg-form" onSubmit={submit} noValidate>
            <label>First name<input type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" aria-invalid={err.includes('name') ? true : undefined} /></label>
            <label>Email<input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={err.includes('email') ? true : undefined} /></label>
            <input className="sg-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={hp} onChange={(e) => setHp(e.target.value)} />
            {err && <div className="sg-err" role="alert">{err}</div>}
            <button className="sg-btn" type="submit" disabled={busy} aria-busy={busy}>{busy ? 'Building your report' : 'Show my results and email my PDF'}</button>
            <p className="sg-fine">We email your report and occasional sales tips. Unsubscribe any time. Your answers are used only to build your report.</p>
          </form>
          <button className="qz__back" type="button" onClick={() => setI(Q_COUNT - 1)}><Chevron />Back to the last question</button>
        </section>
      ) : (
        <section className="qz__stage" key={q!.id} aria-labelledby="q-h">
          <h1 className="qz__q" id="q-h">{q!.text}</h1>
          <p className="qz__count">Question {i + 1} of {Q_COUNT}</p>
          <div className="qz__opts" role="group" aria-labelledby="q-h">
            {q!.opts.map((o, oi) => (
              <button key={oi} type="button" className="qz__opt" style={{ ['--i' as string]: oi }} aria-pressed={picks[i] === oi} onClick={() => pick(oi)}>
                <span className="qz__key" aria-hidden="true">{oi + 1}</span><span>{o.t}</span>
              </button>
            ))}
          </div>
          {i > 0 && <button className="qz__back" type="button" onClick={() => setI(i - 1)}><Chevron />Back</button>}
        </section>
      )}
    </div></div></main>
  )
}
