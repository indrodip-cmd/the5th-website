'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { resultFromCode, TARGET_CLOSE, TARGET_SHOW } from '@/lib/sales-gap/engine'
import { DIMS, BAND_NOTE } from '@/lib/sales-gap/content'
import { BAND_COLOR, BAND_LABEL, DIM_BAND_COLOR, DIM_BAND_LABEL, bookUrl } from '@/lib/sales-gap/config'

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

function Lock({ heading, items }: { heading: string; items: string[] }) {
  return (
    <div className="sg-lock">
      <h4><svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="currentColor" /><path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" stroke="currentColor" strokeWidth="1.4" /></svg>{heading}</h4>
      {items.map((t) => (<div className="item" key={t}><div className="t">{t}</div><span className="ph" style={{ width: '92%' }} /><span className="ph" style={{ width: '64%' }} /></div>))}
      <div style={{ marginTop: 14 }}><a className="sg-btn" href={bookUrl('results-lock')} target="_blank" rel="noopener noreferrer">Unlock on your Sales Gap Call &rarr;</a></div>
    </div>
  )
}

export default function Results() {
  const sp = useSearchParams()
  const code = sp.get('c') || ''
  const first = (sp.get('n') || '').slice(0, 40)
  const sent = sp.get('sent') === '1'
  const r = resultFromCode(code)

  if (!r) {
    return (<main className="sg-narrow" style={{ padding: '60px 20px' }}>
      <h1 style={{ fontSize: 36, marginBottom: 12 }}>We could not find that report.</h1>
      <p>The link may be incomplete. Retake the quiz, it takes about three minutes.</p>
      <p><Link className="sg-btn" href="/sales-gap-quiz/start">Retake the quiz</Link></p>
    </main>)
  }

  const P = DIMS[r.primary], S = DIMS[r.secondary]
  const n = r.numbers
  const pdf = `/api/sales-gap/pdf?c=${r.code}&n=${encodeURIComponent(first)}`
  const pFlags = r.flags.filter((f) => f.dim === r.primary).slice(0, 3)

  return (
    <>
      <main>
        <div className="sg-wrap">
          <div className="sg-res-hero">
            <div>
              <div className="sg-eyebrow">{sent ? 'Thank you. Your report is on its way to your inbox' : 'Your Sales Gap Report'}</div>
              <h1>{first ? `${first}, here is where your sales are leaking.` : 'Here is where your sales are leaking.'}</h1>
              <p style={{ fontSize: 18, margin: '0 0 22px' }}>{BAND_NOTE[r.band]}</p>
              <div className="sg-cta-row">
                <a className="sg-btn" href={pdf}>Download my PDF report</a>
                <a className="sg-btn ghost" href={bookUrl('results-hero')} target="_blank" rel="noopener noreferrer">Book a call</a>
              </div>
              {sent && <p className="sg-fine">We also emailed it. If it is not there in a few minutes, check spam or promotions.</p>}
            </div>
            <div className="sg-score">
              <div className="sg-eyebrow" style={{ color: '#FD7D52' }}>Your Sales Gap Score</div>
              <div className="big">{r.pct}</div>
              <div className="of">out of 100</div>
              <div style={{ marginTop: 14 }}><span className="sg-pill" style={{ background: BAND_COLOR[r.band] }}>{BAND_LABEL[r.band]}</span></div>
            </div>
          </div>
        </div>

        <section className="sg-sec">
          <div className="sg-narrow" style={{ maxWidth: 820 }}>
            <h2>Your six sales areas</h2>
            <p className="lead">Weakest first. This is the order to fix them in.</p>
            {r.order.map((id) => {
              const d = r.dims[id]
              return (
                <div className="sg-bar" key={id}>
                  <div className="row"><span>{DIMS[id].name}</span><span style={{ color: DIM_BAND_COLOR[d.band] }}>{DIM_BAND_LABEL[d.band]} &middot; {d.pct}%</span></div>
                  <div className="track"><i style={{ width: `${Math.max(4, d.pct)}%`, background: DIM_BAND_COLOR[d.band] }} /></div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="sg-sec alt">
          <div className="sg-narrow" style={{ maxWidth: 820 }}>
            <div className="sg-eyebrow">Leak 1: start here</div>
            <h2 style={{ margin: '8px 0 6px' }}>{P.archetype}</h2>
            <p style={{ fontFamily: "'Instrument Serif', serif", fontStyle: 'italic', fontSize: 22, color: 'var(--goldd)', margin: '0 0 16px' }}>{P.tagline}</p>
            <p><b>{P.name}: {r.dims[r.primary].pct}%.</b> {P[r.dims[r.primary].band]}</p>
            <h3 style={{ fontSize: 22, margin: '22px 0 6px' }}>Why it costs you sales</h3>
            <p>{P.cost}</p>
            {pFlags.length > 0 && (<><h3 style={{ fontSize: 22, margin: '22px 0 6px' }}>Your answers that flagged it</h3>
              {pFlags.map((f) => (<div className="sg-flag" key={f.qid}><b>You answered: {f.answer}</b>{f.text}</div>))}</>)}
            <h3 style={{ fontSize: 22, margin: '22px 0 6px' }}>A fix to start this week</h3>
            <div className="sg-flag"><b>{P.fixes[0].title}</b>{P.fixes[0].body}</div>
            <Lock heading="Unlocked on your call" items={P.locked} />
          </div>
        </section>

        <section className="sg-sec">
          <div className="sg-narrow" style={{ maxWidth: 820 }}>
            <div className="sg-eyebrow">Your numbers</div>
            <h2 style={{ margin: '8px 0 10px' }}>What the gap may be costing you</h2>
            <p className="lead" style={{ marginBottom: 18 }}>Built only from the ranges you chose. An illustration of where the money is, compared with working targets of {TARGET_SHOW}% show-up and {TARGET_CLOSE}% close.</p>
            <div className="sg-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
              <div className="sg-stat"><small>Calls / month</small><strong>{n.bookings}</strong></div>
              <div className="sg-stat"><small>Show-up rate</small><strong>{n.showPct}%</strong></div>
              <div className="sg-stat"><small>Close rate</small><strong>{n.closePct}%{n.closeUntracked ? '*' : ''}</strong></div>
              <div className="sg-stat"><small>Offer price</small><strong>{money(n.price)}</strong></div>
            </div>
            <div className="sg-dark" style={{ marginTop: 16, padding: 26 }}>
              <div className="sg-eyebrow" style={{ color: '#FD7D52' }}>Estimated monthly gap</div>
              <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: 'clamp(34px,6vw,54px)', fontWeight: 700, color: '#fff', lineHeight: 1.1, margin: '6px 0' }}>{n.gap > 0 ? `About ${money(n.gap)}` : 'On target'}</div>
              <p style={{ margin: 0 }}>Currently about {n.closed} clients and {money(n.revenue)} a month. Show-ups alone: +{money(n.showGain)}. Close rate alone: +{money(n.closeGain)}. Five more calls: +{money(n.volumeGain)}. Each is shown on its own and they do not simply add up.</p>
            </div>
            {n.closeUntracked && <p className="sg-fine">* You do not track your close rate, so 10% is assumed. Tracking it is your first job.</p>}
          </div>
        </section>

        <section className="sg-sec alt">
          <div className="sg-narrow" style={{ maxWidth: 820 }}>
            <div className="sg-eyebrow">Leak 2: fix this next</div>
            <h2 style={{ margin: '8px 0 6px' }}>{S.archetype}</h2>
            <p><b>{S.name}: {r.dims[r.secondary].pct}%.</b> {S[r.dims[r.secondary].band]}</p>
            <Lock heading="Your full report covers this too" items={S.locked.slice(0, 2)} />
          </div>
        </section>

        <section className="sg-sec">
          <div className="sg-wrap">
            <div className="sg-dark" style={{ textAlign: 'center' }}>
              <div className="sg-eyebrow" style={{ color: '#FD7D52' }}>Your next step</div>
              <h2 style={{ margin: '10px auto 12px', maxWidth: 620 }}>Turn this report into a plan.</h2>
              <p style={{ maxWidth: 560, margin: '0 auto 22px' }}>On a Sales Gap Call we go through your report line by line, fix your biggest leak and give you the exact scripts and a 30-day target.</p>
              <div className="sg-cta-row" style={{ justifyContent: 'center' }}>
                <a className="sg-btn" href={bookUrl('results-bottom')} target="_blank" rel="noopener noreferrer">Book my Sales Gap Call &rarr;</a>
                <a className="sg-btn ghost" style={{ borderColor: '#FD7D52', color: '#FD7D52' }} href={pdf}>Download my PDF</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <div className="sg-sticky">
        <a className="sg-btn ghost" href={pdf}>Download PDF</a>
        <a className="sg-btn" href={bookUrl('results-sticky')} target="_blank" rel="noopener noreferrer">Book a call</a>
      </div>
      <footer className="sg-foot">&copy; 2026 The5th Global Consulting. Educational only, based on the answers you gave. Not a guarantee of results. Revenue figures are illustrations.</footer>
    </>
  )
}
