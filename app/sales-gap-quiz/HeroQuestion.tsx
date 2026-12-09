'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { QUESTIONS, Q_COUNT } from '@/lib/sales-gap/questions'
import { startHref } from './StartLink'

/* The real first question of the quiz, answerable in the hero. The answer is carried
   into the quiz (?a=), which opens on question 2. */
export default function HeroQuestion() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const q = QUESTIONS[0]
  return (
    <div className="hq" role="group" aria-labelledby="hq-q">
      <h2 className="hq__q" id="hq-q">{q.text}</h2>
      <div className="hq__opts">
        {q.opts.map((o, i) => (
          <button key={o.t} type="button" className="hq__opt" disabled={busy} onClick={() => { setBusy(true); router.push(startHref(i)) }}>
            <span className="hq__key" aria-hidden="true">{i + 1}</span>
            <span>{o.t}</span>
          </button>
        ))}
      </div>
      <p className="hq__note">Question 1 of {Q_COUNT}. Pick one to begin and your answer carries in.</p>
    </div>
  )
}
