import Link from 'next/link'
import Top from './Top'
import StartLink from './StartLink'
import HeroQuestion from './HeroQuestion'
import { bookUrl } from '@/lib/sales-gap/config'
import { DIMS } from '@/lib/sales-gap/content'
import { DIM_IDS, QUESTIONS, Q_COUNT } from '@/lib/sales-gap/questions'

const GETS: [string, string][] = [
  ['Your Sales Gap Score', 'One score out of 100, plus how strong each of your six sales areas is.'],
  ['Your biggest leak', 'The area costing you the most clients, in plain language, with the answers that flagged it.'],
  ['Your numbers', 'Calls, show-ups, close rate and price turned into an estimate of what the gap costs you each month.'],
  ['A branded PDF', 'Download it the moment you finish, and get a copy in your inbox.'],
]

const SITE = 'https://the5thglobal.consulting'
const LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'The5th Global Consulting', url: SITE, logo: `${SITE}/images/the5th-global-logo-plum.png` },
    {
      '@type': 'WebPage', '@id': `${SITE}/sales-gap-quiz#page`, url: `${SITE}/sales-gap-quiz`,
      name: "What's Killing Your Sales Calls? The Sales Gap Quiz",
      description: 'A 25-question sales assessment for coaches and consultants that scores six areas of the sales process and produces a branded PDF report.',
      isPartOf: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, inLanguage: 'en',
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/og/sales-gap-quiz.jpg`, width: 1200, height: 630 },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'The5th Global Consulting', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Sales Gap Quiz', item: `${SITE}/sales-gap-quiz` },
      ],
    },
  ],
}

export default function SalesGapLanding() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD) }} />
      <Top />
      <main id="main">
        <section className="hero" aria-labelledby="h1">
          <div className="sg-wrap">
            <div className="hero__grid">
              <div className="hero__text">
                <h1 id="h1">What is killing your sales calls?</h1>
                <p className="sg-lead">{Q_COUNT} questions, 3 minutes, and a branded PDF of where your sales leak.</p>
                <div className="sg-cta-row">
                  <StartLink className="sg-btn">Start the quiz</StartLink>
                  <a className="sg-btn ghost" href={bookUrl('landing-hero')} target="_blank" rel="noopener noreferrer">Book a call</a>
                </div>
              </div>
              <HeroQuestion />
            </div>
          </div>
        </section>

        <section className="sg-sec alt" aria-labelledby="gets">
          <div className="sg-wrap sg-split">
            <div className="sg-head">
              <h2 id="gets">What the report gives you</h2>
              <p className="sg-lead">A full assessment, not a quick poll.</p>
            </div>
            <ol className="sg-rows">
              {GETS.map(([t, d]) => (<li key={t}><h3>{t}</h3><p>{d}</p></li>))}
            </ol>
          </div>
        </section>

        <section className="sg-sec" aria-labelledby="areas">
          <div className="sg-wrap">
            <div className="sg-head">
              <h2 id="areas">Six places sales leak</h2>
              <p className="sg-lead">Most people blame their script. The leak is usually earlier or later in the process.</p>
            </div>
            <table className="areas">
              <caption className="sg-visually-hidden">The six sales areas the quiz measures</caption>
              <thead><tr><th scope="col">Area</th><th scope="col">What it measures</th><th scope="col">Questions</th></tr></thead>
              <tbody>
                {DIM_IDS.map((id) => (
                  <tr key={id}><td>{DIMS[id].name}</td><td>{DIMS[id].what}</td><td>{QUESTIONS.filter((q) => q.dim === id).length}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="sg-sec" aria-labelledby="split">
          <div className="sg-wrap">
            <div className="sg-dark">
              <h2 id="split" style={{ maxWidth: '20ch' }}>The report shows the problem. The call fixes it.</h2>
              <div className="compare">
                <div>
                  <h3>In your PDF</h3>
                  <ul>
                    <li>Your biggest leaks and what each one costs you</li>
                    <li>The answers that flagged them</li>
                    <li>Two starting fixes for your biggest leak</li>
                  </ul>
                </div>
                <div>
                  <h3>On the call</h3>
                  <ul>
                    <li>The full fix plan for every leak</li>
                    <li>Word-for-word scripts for the objections that cost you most</li>
                    <li>A 30-day target and your first three actions</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="sg-sec alt" aria-labelledby="go">
          <div className="sg-wrap sg-close">
            <h2 id="go">Find your biggest leak today.</h2>
            <div className="sg-cta-row">
              <StartLink className="sg-btn">Start the quiz</StartLink>
              <a className="sg-btn ghost" href={bookUrl('landing-close')} target="_blank" rel="noopener noreferrer">Book a call</a>
            </div>
          </div>
        </section>
      </main>
      <footer className="sg-foot">
        <p>&copy; 2026 The5th Global Consulting. Educational only, based on the answers you give. Not a guarantee of results.</p>
        <nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
      </footer>
    </>
  )
}
