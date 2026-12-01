/* Builds the 1-year India coaching programme brochure (PDF, A4).
   Run: node scripts/build-india-programme-pdf.mjs [outfile]
   Edit the CONTENT block below to change copy; layout is handled for you.
   Every claim is taken from pages already published on the site (Collective,
   Fast Forward, India audit). Items marked ASSUMED are the owner's to confirm. */
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OUT = process.argv[2] || path.join(ROOT, 'the5th-india-1-year-programme.pdf')
const FONT = (f) => path.join(ROOT, 'lib', 'quiz', 'fonts', f)
const IMG = (f) => path.join(ROOT, 'public', 'images', f)

/* ───────────────────────── CONTENT ───────────────────────── */
const C0 = {
  name: 'The Collective India',
  tagline: 'A 1-year coaching programme for coaches, consultants and experts in India',
  price: '₹50,000',
  priceNote: 'per year',                        // ASSUMED: confirm GST treatment (inclusive or plus 18%)
  site: 'the5thglobal.consulting/india',
  perWeek: '₹961', perMonth: '₹4,167',         // 50,000 / 52 and / 12, rounded
}

const pillars = [
  ['52 live coaching sessions', 'Every week, a live session with Indrodip. You bring your real offer, your real client conversation, your real pricing question, and leave with a specific action plan. Not a recording. Not a junior coach.'],
  ['The5th AI, your personal CMO', 'An AI trained on the 10K Roadmap frameworks and real coaching transcripts. It drafts your offers, emails and scripts, and talks you through pricing doubt and what to post next, at any hour.'],
  ['The Client-To-Cash Method', 'The complete system on demand: offer creation, client attraction and the Diagnose, Prescribe, Close sales framework. Built for experienced professionals. You follow it, you do not invent it.'],
  ['A private community that does the work', 'Professionals who show up, do the work and celebrate each other\'s real wins. Implementation sessions and real accountability, because knowing the system and earning from it are separated by implementation.'],
]

const phases = [
  ['Months 1-2', 'Clarity', 'Find the one blocker capping your income. Turn your best client results into one clear, sellable sentence: who you help, what changes for them, and how.', ['Your income blockers named and ranked', 'One-sentence offer, tested in real conversations', 'Your proof: results, stories and testimonials gathered']],
  ['Months 3-4', 'Offer', 'Build a premium, transformation-first offer with a clear price and a clear finish line. Price the result, not the hour.', ['A defined package and price in rupees', 'Your offer page and one-line pitch', 'Pricing you can say calmly']],
  ['Months 5-6', 'Audience', 'Reach the right people in a way that fits who you are, starting with warm conversations before any ads.', ['A warm-outreach routine you can keep', 'A content rhythm in your own voice', 'WhatsApp, LinkedIn and Instagram used where they fit']],
  ['Months 7-9', 'Sales', 'Learn the Diagnose, Prescribe, Close framework and use it on live calls with real prospects.', ['Your call script and objection handling', 'A repeatable path from enquiry to enrolled client', 'Your first paying clients (or your next ones)']],
  ['Months 10-12', 'Scale', 'Make the revenue repeatable: systems, AI-assisted workflows, referrals and your next price increase.', ['A documented delivery system', 'AI workflows that save hours each week', 'A written plan for your next 12 months']],
]

const results = [
  ['$210,000', 'Torill', 'Leadership coach, back after 15 years', '3 months'],
  ['$180,000', 'Shyama', 'Ex-Fortune 500 CEO turned consultant', '5 months'],
  ['$21,000+', 'Abbas', 'Executive and conscious-living coach', '2 months'],
  ['$12,000', 'Angela', '10K Roadmap client', '63 days'],
]

const faq = [
  ['Is this a course?', 'No. It is live coaching with a founder, an AI trained on our frameworks, a system to follow and a community. You get recordings too, but the value is in the live work on your own business.'],
  ['I am a beginner. Is it for me?', 'It is built for people with real expertise from years of work or life who want it to pay properly. If you have no expertise to sell yet, start with the ₹199 Business Audit.'],
  ['How much time does it need?', 'A few focused hours a week: one live session plus implementation. It is designed to fit around a job and a family.'],
  ['Will I definitely earn back the fee?', 'We cannot promise results. Outcomes depend on your effort, your offer and your market. What we promise is the system, the coaching and the support, in writing.'],
  ['What if it is not for me?', 'Your enrolment agreement states the refund terms before you pay. Read them first.'],   // ASSUMED: confirm refund policy for India
  ['In which language are sessions?', 'English, with Hindi explanations where it helps.'],                                     // ASSUMED: confirm
]

/* ───────────────────────── DESIGN ───────────────────────── */
const W = 595.28, H = 841.89, M = 48
const K = { night: '#150C1B', plum: '#231029', plum2: '#33193D', gold: '#C9A84C', goldDeep: '#A8892F', goldLight: '#E8CF7A', cream: '#FBF8F1', ink: '#1B1226', body: '#3A3446', muted: '#6F687D', line: '#E6DDC8', card: '#FFFFFF', white: '#FFFFFF' }

const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: false, info: { Title: 'The5th India: 1-Year Coaching Programme', Author: 'The5th Global Consulting' } })
doc.pipe(fs.createWriteStream(OUT))
doc.registerFont('body', FONT('Inter-Regular.otf')); doc.registerFont('med', FONT('Inter-Medium.otf'))
doc.registerFont('semi', FONT('Inter-SemiBold.otf')); doc.registerFont('bold', FONT('Inter-Bold.otf'))
doc.registerFont('serif', FONT('Caladea-Regular.ttf')); doc.registerFont('serifb', FONT('Caladea-Bold.ttf')); doc.registerFont('serifi', FONT('Caladea-Italic.ttf'))

const logoW = fs.existsSync(IMG('the5th-global-logo-white.png')) ? IMG('the5th-global-logo-white.png') : null
const logoP = fs.existsSync(IMG('the5th-global-logo-plum.png')) ? IMG('the5th-global-logo-plum.png') : null
const founder = path.join(ROOT, 'scripts', 'assets', 'founder-avatar.jpg'), manisha = path.join(ROOT, 'scripts', 'assets', 'manisha-avatar.jpg')

let y = 0, pageNo = 0
const hOf = (s, w, f = 'body', sz = 10.5, lg = 3) => { doc.font(f).fontSize(sz); return doc.heightOfString(s, { width: w, lineGap: lg }) }
const T = (s, x, yy, o = {}) => { doc.font(o.font || 'body').fontSize(o.size || 10.5).fillColor(o.color || K.body); doc.text(s, x, yy, { width: o.width, align: o.align, lineGap: o.lineGap ?? 3, characterSpacing: o.spacing }) }

function page(kind = 'light', title) {
  doc.addPage({ size: 'A4', margin: 0 }); pageNo++
  doc.rect(0, 0, W, H).fill(kind === 'dark' ? K.night : K.cream)
  if (kind === 'light') {
    doc.rect(0, 0, W, 5).fill(K.gold)
    if (logoP) doc.image(logoP, W - M - 78, 22, { height: 26 })
    doc.rect(M, H - 44, W - M * 2, 0.6).fill(K.line)
    T('THE5TH GLOBAL CONSULTING', M, H - 34, { font: 'semi', size: 7, color: K.goldDeep, spacing: 1.5 })
    T(`The Collective India  ·  1-year programme  ·  ${pageNo}`, M, H - 34, { size: 7, color: K.muted, width: W - M * 2, align: 'right' })
    if (title) { T(title.toUpperCase(), M, 30, { font: 'semi', size: 8, color: K.goldDeep, spacing: 2 }); doc.rect(M, 46, 26, 1.6).fill(K.gold) }
    y = 74
  } else y = 0
}
const need = (h, title) => { if (y + h > H - 64) page('light', title) }
const h1 = (s, size = 24) => { T(s, M, y, { font: 'serifb', size, color: K.ink, width: W - M * 2, lineGap: 1 }); y += hOf(s, W - M * 2, 'serifb', size, 1) + 8 }
const para = (s, o = {}) => { const x = o.x ?? M, w = o.width ?? W - M * 2, f = o.font || 'body', sz = o.size || 10.5; need(hOf(s, w, f, sz) + 4); T(s, x, y, { font: f, size: sz, color: o.color || K.body, width: w }); y += hOf(s, w, f, sz) + (o.gap ?? 8) }
const label = (s) => { need(24); T(s.toUpperCase(), M, y, { font: 'semi', size: 8, color: K.goldDeep, spacing: 1.8 }); y += 15 }
const card = (x, yy, w, h, fill = K.card) => { doc.roundedRect(x, yy, w, h, 9).fill(fill); doc.roundedRect(x, yy, w, h, 9).lineWidth(0.7).strokeColor(K.line).stroke() }
const dot = (x, yy, r = 2.6, c = K.gold) => doc.circle(x, yy, r).fill(c)

/* 1. COVER */
page('dark')
{ const g = doc.radialGradient(W * 0.75, 200, 0, W * 0.75, 200, 380); g.stop(0, '#4A2A5A', 0.9).stop(1, K.night, 0); doc.rect(0, 0, W, H).fill(g) }
doc.rect(M, 64, 32, 1.6).fill(K.gold)
if (logoW) doc.image(logoW, M, 80, { height: 58 })
T('1-YEAR COACHING PROGRAMME  ·  INDIA', M, 250, { font: 'semi', size: 9.5, color: K.goldLight, spacing: 3 })
T('Turn your expertise into', M, 278, { font: 'serif', size: 32, color: '#E9E2F0', width: W - M * 2, lineGap: 0 })
T('income that pays properly.', M, 316, { font: 'serifi', size: 32, color: K.goldLight, width: W - M * 2, lineGap: 0 })
T('Weekly live coaching with a founder, an AI trained on our frameworks, a proven system and a private room of professionals doing the work.', M, 376, { size: 12.5, color: '#CFC6DA', width: 410, lineGap: 5 })
doc.roundedRect(M, 520, 250, 92, 12).lineWidth(1).strokeColor(K.gold).stroke()
T('ONE YEAR · ONE PAYMENT', M + 20, 538, { font: 'semi', size: 7.5, color: K.gold, spacing: 1.8 })
T(C0.price, M + 20, 556, { font: 'bold', size: 34, color: K.white, lineGap: 0 })
T(C0.priceNote, M + 172, 576, { size: 11, color: '#BDB1CB' })
T('Prepared for coaches, consultants and experts in India', M, H - 82, { size: 9, color: '#A99BB8' })
T('Individual results vary and are not guaranteed. This is business coaching and education, not financial advice.', M, H - 66, { size: 8, color: '#8C7FA0', width: W - M * 2 })

/* 2. WHY + WHO */
page('light', 'Why this programme exists')
h1('You do not have an expertise problem.\nYou have a system problem.', 23)
para('Years of real expertise, and still this: you post and nobody buys, you undercharge or do not know what to charge, you have bought courses and still have no steady clients, and you keep figuring it out alone, slowly. It is not a flaw in you.', { gap: 10 })
para('The gap between what you know and what you earn is usually one or two hidden blockers: an offer nobody can repeat in one sentence, a price set from doubt, a voice asking "who am I to charge that?". Guessing which one costs months, courses and money.', { gap: 14 })
label('This programme is for you if')
for (const s of ['You have real expertise from years of work or life', 'You can set aside a few focused hours a week', 'You are willing to talk to real potential clients', 'You want a system and a coach, not another pile of content', 'You would rather act and adjust than wait until you feel ready']) { need(22); dot(M + 4, y + 6); para(s, { x: M + 16, width: W - M * 2 - 16, gap: 5 }) }
y += 6; label('It is not for you if')
for (const s of ['You want a passive library of videos', 'You expect results without showing up', 'You want someone to do the work for you']) { need(22); dot(M + 4, y + 6, 2.6, '#D4692F'); para(s, { x: M + 16, width: W - M * 2 - 16, gap: 5 }) }
y += 10
need(86); card(M, y, W - M * 2, 74, '#F4ECD3')
T('THE IDEA IN ONE LINE', M + 18, y + 14, { font: 'semi', size: 7.5, color: K.goldDeep, spacing: 1.6 })
T('Find the blocker. Build the offer. Win the clients. Make it repeatable. In one year, with a coach beside you every week.', M + 18, y + 30, { font: 'serifi', size: 13, color: K.ink, width: W - M * 2 - 36, lineGap: 3 })
y += 90

/* 3. WHAT YOU GET */
page('light', 'What you get')
h1('Not a content library.\nA working system, a live coach, an AI and a room.', 22)
y += 4
for (const [t, d] of pillars) {
  const w = W - M * 2 - 40, hh = hOf(d, w, 'body', 10) + 46
  need(hh + 10); card(M, y, W - M * 2, hh)
  doc.roundedRect(M + 16, y + 16, 8, hh - 32, 4).fill(K.gold)
  T(t, M + 40, y + 14, { font: 'bold', size: 12.5, color: K.ink })
  T(d, M + 40, y + 34, { size: 10, color: K.body, width: w })
  y += hh + 10
}
y += 6; label('Included at a glance')
const gl = ['52 live coaching sessions with Indrodip', 'The5th AI, available any hour', 'The complete Client-To-Cash Method curriculum', 'Private community with real accountability', 'Implementation sessions, not just theory', 'Recordings of every session']
const half = (W - M * 2 - 16) / 2
need(18 * Math.ceil(gl.length / 2) + 10)
gl.forEach((s, i) => { const x = M + (i % 2) * (half + 16), yy = y + Math.floor(i / 2) * 26; doc.circle(x + 7, yy + 7, 7).fill(K.plum); doc.lineWidth(1.3).strokeColor(K.goldLight).moveTo(x + 4, yy + 7).lineTo(x + 6.5, yy + 9.5).lineTo(x + 10.5, yy + 4.5).stroke(); T(s, x + 20, yy + 1, { size: 9.8, color: K.body, width: half - 22 }) })
y += Math.ceil(gl.length / 2) * 26 + 6

/* 4. 12-MONTH PATH */
page('light', 'Your 12-month path')
h1('Five stages. One year. One clear path.', 23)
para('An indicative journey, adjusted to where you start. Each stage builds on the one before it, and every stage ends with something real you can use.', { gap: 12 })
for (const [when, name, d, outs] of phases) {
  const w = W - M * 2 - 110
  const hh = Math.max(88, hOf(d, w, 'body', 9.8) + outs.length * 15 + 32)
  need(hh + 8); card(M, y, W - M * 2, hh)
  doc.roundedRect(M, y, 92, hh, 9).fill(K.plum); doc.rect(M + 60, y, 32, hh).fill(K.plum)
  T(when.toUpperCase(), M + 8, y + 16, { font: 'semi', size: 7.5, color: K.goldLight, width: 76, align: 'center', spacing: 1 })
  T(name, M + 8, y + 32, { font: 'serifb', size: 16, color: K.white, width: 76, align: 'center' })
  T(d, M + 106, y + 12, { size: 9.8, color: K.body, width: w })
  let oy = y + 16 + hOf(d, w, 'body', 9.8)
  for (const o of outs) { dot(M + 110, oy + 5, 2, K.gold); T(o, M + 120, oy, { font: 'med', size: 9.2, color: K.ink, width: w - 14 }); oy += 15 }
  y += hh + 8
}

/* 5. WEEK + COMMITMENT */
page('light', 'How it works week to week')
h1('A simple rhythm you can keep.', 24)
para('Built to fit around a job, a family and a real life. No fixed homework marathons, just a steady weekly loop.', { gap: 12 })
const loop = [['Live session', 'Once a week, a live coaching session with Indrodip on your real offer, pricing or client conversation.'], ['Take one action', 'You leave with one specific next step, not a to-do list of twenty.'], ['Use The5th AI', 'Between sessions, draft your offers, emails and scripts, or talk through a decision, at any hour.'], ['Report back', 'Share what happened in the community, get feedback and keep the momentum.']]
const cw = (W - M * 2 - 14) / 2
need(2 * 104 + 20)
loop.forEach(([t, d], i) => { const x = M + (i % 2) * (cw + 14), yy = y + Math.floor(i / 2) * 118; card(x, yy, cw, 106); doc.circle(x + 24, yy + 26, 13).fill(K.plum); T(String(i + 1), x + 11, yy + 20, { font: 'bold', size: 11, color: K.goldLight, width: 26, align: 'center' }); T(t, x + 48, yy + 19, { font: 'bold', size: 11.5, color: K.ink }); T(d, x + 18, yy + 46, { size: 9.5, color: K.body, width: cw - 34 }) })
y += 2 * 118 + 8
label('What we ask of you')
for (const s of ['A few focused hours a week for implementation', 'Honest conversations with real potential clients', 'Showing up to sessions, or watching the recording and acting on it', 'Being willing to be coached, including on money and mindset']) { need(22); dot(M + 4, y + 6); para(s, { x: M + 16, width: W - M * 2 - 16, gap: 5 }) }
y += 8
need(80); card(M, y, W - M * 2, 66, '#F4ECD3')
T('THE HONEST PART', M + 18, y + 14, { font: 'semi', size: 7.5, color: K.goldDeep, spacing: 1.6 })
T('The programme gives you the system, the coaching and the support. The results come from the work you do with them. We do not promise outcomes, and neither should anyone else.', M + 18, y + 28, { size: 10, color: K.ink, width: W - M * 2 - 36 })
y += 80

/* 6. COACHES + RESULTS */
page('light', 'Who you will learn from')
h1('Led by the founders. Not handed to a junior coach.', 22)
const ppl = [[founder, 'Indrodip Ghosh', 'Founder. Consumer psychologist, University of California, Berkeley. Leads the weekly live coaching.'], [manisha, 'Manisha Satpute', 'Director. Business consultant who has contributed to generating over $10M in business sales across multiple businesses.']]
for (const [img, n, d] of ppl) {
  const hh = 84; need(hh + 10); card(M, y, W - M * 2, hh)
  doc.save(); doc.circle(M + 46, y + 42, 28).clip(); try { doc.image(img, M + 18, y + 14, { width: 56, height: 56 }) } catch {} doc.restore()
  doc.circle(M + 46, y + 42, 28).lineWidth(1.5).strokeColor(K.gold).stroke()
  T(n, M + 90, y + 16, { font: 'bold', size: 12.5, color: K.ink }); T(d, M + 90, y + 34, { size: 9.6, color: K.body, width: W - M * 2 - 106 })
  y += hh + 10
}
y += 8; label('Published results from the experts we have worked with')
const rw = (W - M * 2 - 12) / 2
need(2 * 88)
results.forEach(([amt, n, role, when], i) => { const x = M + (i % 2) * (rw + 12), yy = y + Math.floor(i / 2) * 98; card(x, yy, rw, 86, '#F4ECD3'); T(amt, x + 16, yy + 12, { font: 'serifb', size: 24, color: K.goldDeep, lineGap: 0 }); T(`${n} · in ${when}`, x + 16, yy + 44, { font: 'semi', size: 10, color: K.ink }); T(role, x + 16, yy + 60, { size: 8.6, color: K.muted, width: rw - 30 }) })
y += 2 * 98 + 4
para('Results are published as reported by clients, in US dollars. Individual results vary and depend on each person\'s implementation and circumstances. They are not guaranteed.', { size: 8.5, color: K.muted })

/* 7. INVESTMENT */
page('light', 'Your investment')
h1('One year. One investment.', 24)
need(150)
card(M, y, W - M * 2, 138)
T('THE COLLECTIVE INDIA · ANNUAL', M + 24, y + 20, { font: 'semi', size: 8, color: K.goldDeep, spacing: 1.8 })
T(C0.price, M + 24, y + 38, { font: 'bold', size: 44, color: K.ink, lineGap: 0 })
T('per year', M + 214, y + 66, { size: 12, color: K.muted })
doc.rect(M + 24, y + 98, W - M * 2 - 48, 0.6).fill(K.line)
T(`That is about ${C0.perMonth} a month, or ${C0.perWeek} for each of your 52 live sessions.`, M + 24, y + 110, { size: 10, color: K.body, width: W - M * 2 - 48 })
y += 154
label('What it is worth thinking about')
para('Private coaching with a founder-led consultancy usually costs ₹13 lakh and up. Here you get the founder every week, an AI trained on the method, the full system and a room of professionals for a fraction of that.', { gap: 10 })
const cmp = [['', 'Online course', 'Private coaching', 'The Collective India'], ['Weekly live coaching with the founder', '–', 'Yes', 'Yes'], ['AI trained on the framework', '–', '–', 'Yes'], ['Step-by-step system to follow', 'Yes', 'Sometimes', 'Yes'], ['A room of professionals doing the work', '–', '–', 'Yes'], ['Help any hour, not just on calls', 'Modules only', '–', 'Yes'], ['Investment', 'Low', '₹13 lakh+', C0.price + ' / year']]
const cols = [190, 90, 100, W - M * 2 - 380]
need(cmp.length * 26 + 10)
cmp.forEach((row, ri) => { let x = M; const yy = y + ri * 26; if (ri === 0) doc.rect(M, yy, W - M * 2, 26).fill(K.plum); else if (ri % 2 === 0) doc.rect(M, yy, W - M * 2, 26).fill('#F4ECD3')
  row.forEach((c, ci) => { T(c, x + 8, yy + 8, { font: ri === 0 || ci === 3 ? 'semi' : 'body', size: 8.8, color: ri === 0 ? (ci === 3 ? K.goldLight : '#D9CFE3') : (ci === 3 ? K.ink : K.body), width: cols[ci] - 12 }); x += cols[ci] }) })
y += cmp.length * 26 + 12
para('Illustration: if your own offer is priced at ₹25,000, two new clients cover the whole year. This is arithmetic, not a forecast.', { size: 9, color: K.muted })
para('Taxes: GST is charged as applicable. Your invoice states the final amount before you pay.', { size: 9, color: K.muted })   // ASSUMED: confirm

/* 8. HOW TO JOIN + GUARANTEE */
page('light', 'How to join')
h1('Four steps from here to your first live session.', 22)
const steps = [['Find your blocker', 'Take the free 2-minute Income Blocker quiz, or book the ₹199 Business Audit for a 60-minute 1:1 review of your real numbers. The ₹199 is credited toward the programme if you enrol within 14 days.'], ['Talk to us', 'A short call to check the programme fits where you are. If it does not, we will say so.'], ['Enrol', 'Read the enrolment agreement, including the refund terms, then pay once for the year.'], ['Start', 'You get access to the community, The5th AI and the method, and your first live session is on the calendar.']]
steps.forEach(([t, d], i) => { const w = W - M * 2 - 64, hh = hOf(d, w, 'body', 10) + 42; need(hh + 10); card(M, y, W - M * 2, hh); doc.circle(M + 28, y + hh / 2, 15).fill(K.gold); T(String(i + 1), M + 13, y + hh / 2 - 8, { font: 'bold', size: 14, color: K.night, width: 30, align: 'center' }); T(t, M + 58, y + 12, { font: 'bold', size: 12, color: K.ink }); T(d, M + 58, y + 30, { size: 10, color: K.body, width: w }); y += hh + 10 })
y += 4
need(110); card(M, y, W - M * 2, 100, K.plum)
T('GET STARTED', M + 22, y + 16, { font: 'semi', size: 8, color: K.gold, spacing: 2 })
T('Start with the ₹199 Business Audit', M + 22, y + 32, { font: 'bold', size: 16, color: K.white })
T(`A 60-minute private session with Indrodip and Manisha, a written audit and a 100-day roadmap. Book at ${C0.site}`, M + 22, y + 58, { size: 10, color: '#CFC6DA', width: W - M * 2 - 44 })
doc.link(M, y, W - M * 2, 100, 'https://the5thglobal.consulting/india')
y += 116

/* 9. FAQ */
page('light', 'Questions')
h1('Before you decide.', 24)
for (const [q, a] of faq) { const w = W - M * 2 - 36, hh = hOf(a, w, 'body', 10) + 44; need(hh + 8); card(M, y, W - M * 2, hh); T(q, M + 18, y + 14, { font: 'bold', size: 11.5, color: K.ink }); T(a, M + 18, y + 32, { size: 10, color: K.body, width: w }); y += hh + 8 }
y += 6
para('The5th Global Consulting provides business coaching and education. It is not therapy, medical, legal, tax or financial advice. Figures are as reported by clients; individual results vary and are not guaranteed. This brochure describes the programme as currently planned; your signed enrolment agreement governs.', { size: 8.5, color: K.muted })

doc.end()
console.log('wrote', OUT)
