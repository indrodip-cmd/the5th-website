'use client'
import { useEffect, useState } from 'react'
import CheckoutPanel from '../../book/CheckoutPanel'
import { ftrackOnce } from '../../book/funnel'
import { BOOK_GUARANTEE_DAYS, BOOK_PAGES, BOOK_PRICE, BOOK_TITLE } from '../../book/config'
import './disqualification.css'

const QUIZ = '/quiz?from=book'

/* Only what is really in the book (chapters 2, 4, 5, 6 and 7 to 8). It is one PDF for everyone: the plan becomes
   personal because the reader fills in the worksheets, so never say that the book itself is custom-made. */
const STEPS = [
  ['Find what you can sell.', 'List your skills, your results and the lessons life taught you. Then turn them into product ideas.'],
  ['Choose one person to help.', 'Describe them in 10 details, so you know what they need and what to say.'],
  ['Create your product.', 'Pick the fastest format for you: an ebook, a mini course or a template. Then set your price.'],
  ['Write your offer.', 'Put it on one page, in simple words, so people understand why they should buy.'],
  ['Launch it in 7 days.', 'Follow the plan day by day. You get posts, messages to send and simple tech steps.'],
]
const INCLUDED = ['Every worksheet', '30-day content map', 'Message scripts for your first sales', '7-day launch plan']

export default function Disqualified() {
  const [who, setWho] = useState({ first: '', home: '/gravity', ready: false })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Back from a bank check (3D Secure): paid people go on to the quiz, the others can try again here.
    const status = new URLSearchParams(location.search).get('status') || ''
    if (status === 'succeeded' || status === 'processing') {
      if (status === 'succeeded') ftrackOnce('paid', 'book_payment_success', { via: 'disqualification' })
      location.replace(QUIZ + (status === 'processing' ? '&pay=processing' : ''))
      return
    }
    let first = '', home = '/gravity'
    try {
      const s = JSON.parse(sessionStorage.getItem('gravity_form') || '{}') || {}
      first = String(s.first || '').slice(0, 40)
      if (s.from === 'quantum') home = '/quantum'
    } catch { /* no details: the page works without them */ }
    Promise.resolve().then(() => { setWho({ first, home, ready: true }); setFailed(status === 'failed' || status === 'canceled') })
  }, [])

  return (
    <div className="dq">
      <header><a href={who.home} aria-label="The5th Global Consulting">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/free-gift/the5th-global-consulting-logo-primary.svg" alt="The5th Global Consulting" width={100} height={49} />
      </a></header>
      <main>
        <section className="sorry">
          <h1>I Am Sorry{who.first ? `, ${who.first}` : ''}. <span>I Could Not Accept Your Application.</span></h1>
          <p className="sub">It takes courage to apply, and I know this is hard to read. This is about timing. It is not about you, your skills or your dream.</p>
          <div className="why">
            <h2>Why I said no</h2>
            <p>{who.first ? 'You told me that you cannot invest in The Collective right now. Thank you for being honest.' : 'I offer the free call only to people who can invest in The Collective if it is a fit.'} I do not want to take an hour of your time, or make you feel pushed to buy something you cannot join today. If things change, you are welcome to apply again.</p>
          </div>
          <div className="start">
            <h2>You Can Still Start Today</h2>
            <p>You do not need a coaching program to begin. You can create your own digital product from what you already know, like an ebook or a mini course, and sell that first.</p>
            <p>I put what I learned in 5 years of working with coaches into a step-by-step workbook. It shows you what to do first, what to do next, and how to do it.</p>
            <p><b>You fill in every worksheet with your own skills, story and experience. So the plan you finish with is built around you.</b></p>
            <p className="by">Indrodip Ghosh<span>I wrote this book with Christinee Mathison</span></p>
          </div>
        </section>
        <div className="grid">
          <section className="left">
            <h2 className="big">Turn What You Know Into Your First Product, and Launch It in 7 Days</h2>
            <div className="book">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/book/book-3d.webp" alt={`The book ${BOOK_TITLE} by Indrodip Ghosh and Christinee Mathison`} width={794} height={986} />
              <ol>{STEPS.map(([t, d], i) => <li key={t}><i aria-hidden="true">{i + 1}</i><span><b>{t}</b> {d}</span></li>)}</ol>
            </div>
          </section>
          <section className="pay" aria-label="Get the book">
            {failed && <p className="bad" role="alert"><b>Your payment did not go through.</b> You have not been charged. Please try again, or use a different card.</p>}
            <p className="what"><b>{BOOK_TITLE}</b><span>{BOOK_PAGES}-page workbook. PDF, sent to your email right after payment.</span><span className="g"><Tick />{BOOK_GUARANTEE_DAYS}-day money-back guarantee</span></p>
            {who.ready ? <CheckoutPanel viewEvent="mount" returnPath="/gravity/disqualification" donePath={QUIZ} /> : <div className="hold" />}
          </section>
          <section className="more">
            <div className="safe">
              <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6l7-3z" /><path d="M9 12l2.2 2.2L15.5 10" /></svg>
              <p><b>{BOOK_GUARANTEE_DAYS}-day money-back guarantee</b>Take your time. Learn and apply. If it does not work out for you, ask for a refund.</p>
            </div>
            <h2>Included in your {BOOK_PRICE.label}</h2>
            <ul className="inc">{INCLUDED.map((t) => <li key={t}><Tick />{t}</li>)}</ul>
            <p className="fine">I believe this book can change your life if you learn from it and apply it. Results depend on your work, and income is not guaranteed.</p>
          </section>
        </div>
      </main>
      <footer><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/disclaimer">Disclaimer</a></footer>
    </div>
  )
}

const Tick = () => <svg className="tick" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
