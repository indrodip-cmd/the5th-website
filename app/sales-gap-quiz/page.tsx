import Link from 'next/link'
import Top from './Top'
import { bookUrl } from '@/lib/sales-gap/config'
import { DIMS } from '@/lib/sales-gap/content'
import { DIM_IDS } from '@/lib/sales-gap/questions'

export default function SalesGapLanding() {
  return (
    <>
      <Top />
      <main>
        <section className="sg-hero">
          <div className="sg-wrap">
            <div className="sg-eyebrow">Free sales assessment for coaches and consultants</div>
            <h1>What is killing your sales calls?</h1>
            <p className="sub">Answer 25 simple questions in about 3 minutes. Get your Sales Gap Score and a detailed, branded PDF showing exactly where your sales are leaking: how many calls you get, how many show up, how you diagnose, price and close, and what happens after.</p>
            <div className="sg-cta-row">
              <Link className="sg-btn" href="/sales-gap-quiz/start">Start the Sales Gap Quiz &rarr;</Link>
              <a className="sg-btn ghost" href={bookUrl('landing-hero')} target="_blank" rel="noopener noreferrer">Or book a call now</a>
            </div>
            <div className="sg-meta"><span>25 questions</span><span>About 3 minutes</span><span>Instant PDF</span><span>No AI guesswork</span></div>
          </div>
        </section>

        <section className="sg-sec alt">
          <div className="sg-wrap">
            <h2>What you get</h2>
            <p className="lead">This is a full assessment, not a quick poll. You get your result the moment you finish, and a copy in your inbox.</p>
            <div className="sg-grid">
              <div className="sg-card"><div className="sg-num">01</div><h3>Your Sales Gap Score</h3><p>One score out of 100, plus how strong each of your six sales areas is.</p></div>
              <div className="sg-card"><div className="sg-num">02</div><h3>Your biggest leak</h3><p>The single area costing you the most clients right now, in plain language, with the answers that flagged it.</p></div>
              <div className="sg-card"><div className="sg-num">03</div><h3>Your numbers</h3><p>Calls, show-ups, close rate and price turned into an estimate of what the gap is costing you each month.</p></div>
              <div className="sg-card"><div className="sg-num">04</div><h3>A branded PDF</h3><p>Download it instantly and get it by email. Share it, print it, work from it.</p></div>
            </div>
          </div>
        </section>

        <section className="sg-sec">
          <div className="sg-wrap">
            <h2>Six places sales leak</h2>
            <p className="lead">Most people blame their script. The real leak is usually somewhere earlier or later in the process. The quiz measures all six.</p>
            <div className="sg-grid">
              {DIM_IDS.map((id) => (
                <div className="sg-card" key={id}><h3>{DIMS[id].name}</h3><p>{DIMS[id].what}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="sg-sec">
          <div className="sg-wrap">
            <div className="sg-dark">
              <div className="sg-eyebrow" style={{ color: '#E8CF7A' }}>What is free, and what is on the call</div>
              <h2 style={{ margin: '10px 0 14px' }}>The report shows the problem. The call fixes it.</h2>
              <p style={{ maxWidth: 640, margin: '0 0 22px' }}>Your PDF names your biggest leaks, explains what each one is costing you and gives you starting fixes. The full fix plan, word-for-word scripts and your 30-day targets are unlocked on a Sales Gap Call with us.</p>
              <div className="sg-cta-row">
                <Link className="sg-btn" href="/sales-gap-quiz/start">Start the quiz &rarr;</Link>
                <a className="sg-btn ghost" style={{ borderColor: '#E8CF7A', color: '#E8CF7A' }} href={bookUrl('landing-dark')} target="_blank" rel="noopener noreferrer">Book a call</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="sg-foot">
        &copy; 2026 The5th Global Consulting. Educational only, based on the answers you give. Not a guarantee of results. <Link href="/privacy">Privacy</Link> &middot; <Link href="/terms">Terms</Link>
      </footer>
    </>
  )
}
