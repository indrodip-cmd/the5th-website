'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QUESTIONS, Q_COUNT } from '@/lib/sales-gap/questions'
import { DIMS } from '@/lib/sales-gap/content'
import { encode } from '@/lib/sales-gap/engine'

export default function Quiz() {
  const router = useRouter()
  const [i, setI] = useState(0)
  const [picks, setPicks] = useState<number[]>([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const lock = useRef(false)

  const capture = i >= Q_COUNT
  const pct = Math.round((Math.min(i, Q_COUNT) / Q_COUNT) * 100)

  function pick(oi: number) {
    if (lock.current) return
    lock.current = true
    setPicks((p) => { const n = p.slice(0, i); n[i] = oi; return n })
    setTimeout(() => { setI((x) => x + 1); lock.current = false; window.scrollTo({ top: 0, behavior: 'smooth' }) }, 220)
  }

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

  if (capture) {
    return (
      <main className="sg-q"><div className="sg-narrow">
        <div className="sg-prog"><i style={{ width: '100%' }} /></div>
        <div className="sg-eyebrow" style={{ marginTop: 18 }}>All 25 answered</div>
        <h2 style={{ fontSize: 'clamp(28px,4.6vw,40px)', margin: '8px 0 12px' }}>Your Sales Gap Report is ready.</h2>
        <p style={{ fontSize: 17, margin: '0 0 18px' }}>Tell us where to send your PDF. You will see your full result on the next screen and can download it instantly.</p>
        <form className="sg-form" onSubmit={submit} noValidate>
          <label>First name<input type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" /></label>
          <label>Email<input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <input className="sg-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={hp} onChange={(e) => setHp(e.target.value)} />
          {err && <div className="sg-err" role="alert">{err}</div>}
          <button className="sg-btn" type="submit" disabled={busy}>{busy ? 'Building your report...' : 'Show my results and email my PDF'}</button>
        </form>
        <p className="sg-fine">We email your report and occasional sales tips. Unsubscribe any time. Your answers are used only to build your report.</p>
        <button className="sg-back" type="button" onClick={() => setI(Q_COUNT - 1)}>&larr; Back to the last question</button>
      </div></main>
    )
  }

  const q = QUESTIONS[i]
  return (
    <main className="sg-q"><div className="sg-narrow">
      <div className="sg-prog" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
      <div className="sg-qmeta"><span>Question {i + 1} of {Q_COUNT}</span><span>{DIMS[q.dim].name}</span></div>
      <div className="sg-qcard" key={q.id}>
        <h2>{q.text}</h2>
        <div className="sg-opts">
          {q.opts.map((o, oi) => (
            <button key={oi} type="button" className={`sg-opt${picks[i] === oi ? ' on' : ''}`} onClick={() => pick(oi)}>{o.t}</button>
          ))}
        </div>
      </div>
      {i > 0 && <button className="sg-back" type="button" onClick={() => setI(i - 1)}>&larr; Back</button>}
    </div></main>
  )
}
