'use client'
/* Trust and value sections shown under the quiz hero (intro screen only).
   Every claim is either a published figure already on the site, a plain
   description of how the assessment works, or an arithmetic example that is
   labelled as one. No invented statistics. */
import { CASES } from '@/lib/quiz/real'
import Ic from './Icons'

const FAQ: [string, string][] = [
  ['Is it really free?', 'Yes. The assessment, your profile, the interactive report and the PDF are free, with no credit card needed. A 60-minute call with both founders is optional, and it comes with a 7-day money-back guarantee.'],
  ['How long does it take?', 'About 4 minutes. There are 19 short screens, one question at a time, and your answers are saved on your device if you stop halfway.'],
  ['Is this scientific or clinical?', 'It is an educational diagnostic, not a clinical or medical test. It scores your answers against six income blockers and four mindset scales using fixed rules, so the same answers always give the same result. It is not therapy and not financial advice.'],
  ['What happens to my answers and email?', 'Your answers are used to build your report. We email you the report and a few follow-ups, and you can unsubscribe in one click. We never sell your data.'],
  ['I do not live in the US. Is it still for me?', 'Yes. Choose your country and the income ranges, your income gap and the price of the optional call are shown in your own currency.'],
  ['Do I have to book a call?', 'No. Your report is complete without one. The call is for people who want help turning the report into a plan for their own business.'],
]

export default function IntroSections({ onStart }: { onStart: () => void }) {
  const cases = CASES.slice(0, 4)
  return (
    <div className="qz-ld">
      {/* 1. Why it matters */}
      <section className="qz-ld__sec qz-ld__why">
        <span className="qz-ld__eye">Why this matters</span>
        <h2>Your expertise is not the problem. <em>Something hidden is capping what it earns.</em></h2>
        <div className="qz-ld__two">
          <div>
            <p>Most experts who struggle to earn do not lack skill. They are held back by one or two blockers they cannot see: an offer nobody can repeat in one sentence, a price set from doubt, a quiet voice asking &ldquo;who am I to charge that?&rdquo;.</p>
            <p>Guessing which one it is costs months, courses and money. The wrong fix on the wrong blocker feels like working harder and going nowhere. That is why this assessment measures the blocker first, and only then gives you a plan.</p>
          </div>
          <div className="qz-ld__ex">
            <small>An example, not a promise</small>
            <p>Charging $1,000 a month less than the value you deliver is <b>$12,000 a year</b>, before you win a single new client.</p>
            <p>Your report works out your own number, in your own currency.</p>
          </div>
        </div>
      </section>

      {/* 2. Numbers */}
      <section className="qz-ld__stats" aria-label="What the assessment is built on">
        {[['10,735', 'coaches our algorithm learns from'], ['14', 'countries'], ['200+', 'niches'], ['30', 'distinct profiles']].map(([n, l]) => (
          <div key={l}><b>{n}</b><span>{l}</span></div>
        ))}
      </section>

      {/* 3. How it works */}
      <section className="qz-ld__sec">
        <span className="qz-ld__eye">How it works</span>
        <h2>Four minutes in. <em>A clear answer out.</em></h2>
        <div className="qz-ld__steps">
          {[
            ['compass', '1. You answer', '19 short, one-at-a-time screens about your business, your money mindset and your habits. No right or wrong answers.'],
            ['target', '2. We score it', 'Six income blockers and four mindset scales, scored by fixed rules. Same answers, same result, every time.'],
            ['doc', '3. You get your profile', 'Your main blocker, your second, your income gap in your currency, a 7-day plan and a branded PDF to keep.'],
          ].map(([ic, t, d]) => (
            <div key={t} className="qz-ld__step"><span><Ic name={ic} size={26} /></span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>

      {/* 4. Compare */}
      <section className="qz-ld__sec">
        <span className="qz-ld__eye">Why this one</span>
        <h2>Not another personality quiz. <em>A diagnostic for your income.</em></h2>
        <div className="qz-ld__cmp" role="table" aria-label="Comparison">
          <div className="qz-ld__cmp-h" role="row"><span /><b>A generic quiz</b><b className="us">Income Blocker Assessment</b></div>
          {[
            ['Built for', 'Everyone', 'Coaches, consultants and experts who sell their knowledge'],
            ['What it measures', 'A personality type', 'Six income blockers and four money-mindset scales'],
            ['Your numbers', 'None', 'Your income gap, in your own currency'],
            ['What you get', 'A label', 'A 7-day plan, strengths, blind spots and a branded PDF'],
            ['Next step', 'Buy something', 'Optional: a 60-minute call with both founders'],
          ].map(([a, b, c]) => (
            <div key={a} className="qz-ld__cmp-r" role="row"><span role="rowheader">{a}</span><p>{b}</p><p className="us">{c}</p></div>
          ))}
        </div>
      </section>

      {/* 5. Who is behind it + proof */}
      <section className="qz-ld__sec">
        <span className="qz-ld__eye">Who is behind it</span>
        <h2>The same diagnostic we start <em>every client</em> with.</h2>
        <div className="qz-ld__who">
          <div className="qz-ld__person">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/founder-avatar.webp" alt="Indrodip Ghosh" width={64} height={64} loading="lazy" />
            <div><b>Indrodip Ghosh</b><span>Founder. Consumer psychologist, University of California, Berkeley.</span></div>
          </div>
          <div className="qz-ld__person">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/manisha-avatar.jpg" alt="Manisha Satpute" width={64} height={64} loading="lazy" />
            <div><b>Manisha Satpute</b><span>Director. Business consultant with $10M+ in business sales generated across multiple businesses.</span></div>
          </div>
        </div>
        <p className="qz-ld__note">Published client results from the experts we have worked with. Individual results vary and are not guaranteed.</p>
        <div className="qz-ld__cases">
          {cases.map((c) => (
            <div key={c.name} className="qz-ld__case"><b>${c.amount.toLocaleString('en-US')}{c.plus ? '+' : ''}</b><span>{c.name}</span><small>{c.role}, in {c.when}</small></div>
          ))}
        </div>
        <a className="qz-ld__link" href="/results">See all client results →</a>
      </section>

      {/* 6. FAQ */}
      <section className="qz-ld__sec">
        <span className="qz-ld__eye">Questions</span>
        <h2>Before you start</h2>
        <div className="qz-ld__faq">
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      {/* 7. Final CTA */}
      <section className="qz-ld__final">
        <h2>Find the one thing holding your income back.</h2>
        <p>Free. Private. About 4 minutes. Your profile appears the moment you finish.</p>
        <button type="button" className="qz-btn qz-btn--gold qz-btn--xl" onClick={onStart}>Start my free assessment <i>→</i></button>
      </section>
    </div>
  )
}
