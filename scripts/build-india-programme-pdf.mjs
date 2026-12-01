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
  ['What exactly is guaranteed?', 'If you do everything the guarantee asks of you and your documented new revenue is below 3 times the programme fee (₹1,50,000) at the end of Month 12, you get 100% of the fee back. We do not promise any other result.'],
  ['What if I do the work and still miss the target?', 'Then the guarantee applies. Make your claim with your documents and we refund the programme fee.'],
  ['I am a beginner. Is it for me?', 'It is built for people with real expertise from years of work or life who want it to pay properly. If you have nothing to sell yet, start with the ₹199 Business Audit.'],
  ['How much time does it need?', 'A few focused hours a week: one live session plus implementation, plus real conversations with prospects from Month 5. It is designed to fit around a job and a family.'],
  ['Does revenue from clients outside India count?', 'Yes, converted to rupees at the rate on the day you received it, as long as you can document it.'],
  ['What if I miss sessions?', 'Watch the recording and send your action report within 7 days. That counts as attending.'],
  ['In which language are sessions?', 'English, with Hindi explanations where it helps.'],                                     // ASSUMED: confirm
]


const included = [
  ['Live coaching', ['52 live sessions a year with Indrodip, one every week', 'Bring your real offer, pricing or client conversation and leave with one specific action', 'Recordings of every session, so a missed week never breaks the chain']],
  ['The5th AI (your personal CMO)', ['Trained on the 10K Roadmap frameworks and real coaching transcripts', 'Drafts offers, outreach messages, emails, scripts and content in your voice', 'Talks you through pricing doubt, objections and what to do next, at any hour']],
  ['The Client-To-Cash Method', ['Five pillars in order: Clarity, Offer, Audience, Sales, Scale', 'The Diagnose, Prescribe, Close sales framework with call script and objection handling', 'Worksheets for every step, so you build as you learn']],
  ['Templates and tools', ['Offer-builder and pricing worksheets', 'Warm-outreach scripts, including WhatsApp and LinkedIn versions', 'A monthly revenue tracker that also supports your guarantee claim']],
  ['Community and accountability', ['A private room of professionals who are doing the work', 'Weekly implementation prompts and wins', 'Peer feedback on your offer, price and pitch']],
]

const months = [
  ['1', 'Baseline and clarity', 'Record your income baseline. Name your top blockers. Gather your best results.', 'Baseline report, blocker map, proof file'],
  ['2', 'One clear promise', 'Choose who you serve and the one result you deliver. Test the sentence on real people.', 'One-sentence offer, ideal-client profile'],
  ['3', 'Build the offer', 'Shape the format, length and finish line. Price the result, not the hour.', 'Offer document, price in rupees'],
  ['4', 'Make it sellable', 'Write the pitch, the guarantee and the simple page or message that explains it.', 'Pitch, offer page or PDF, FAQ'],
  ['5', 'Warm outreach', 'Message the people who already know you. Start real conversations.', 'Contact list, outreach routine, first conversations'],
  ['6', 'Content rhythm', 'A posting rhythm in your own voice that supports outreach, not replaces it.', '30-day content plan, 4 pieces live'],
  ['7', 'Sales conversations', 'Learn Diagnose, Prescribe, Close. Practise on live calls.', 'Call script, objection sheet, calls booked'],
  ['8', 'First clients', 'Convert conversations to paying clients. Fix what the calls reveal.', 'First paying clients (or next ones)'],
  ['9', 'Referrals and proof', 'Turn results into testimonials and referrals.', 'Testimonials, referral ask, case story'],
  ['10', 'Systems', 'Document delivery. Use AI workflows to save hours each week.', 'Delivery checklist, AI workflows'],
  ['11', 'Raise and refine', 'Raise your price for new clients and add a premium tier.', 'New price, premium option'],
  ['12', 'Review and next year', 'Review the year against your baseline. Plan the next twelve months.', 'Year review, 12-month plan'],
]

const onboarding = [
  ['Day 1-2', 'Welcome and access', 'Join the community, open The5th AI, and book your first live session.'],
  ['Day 3-5', 'Baseline', 'Take the Income Blocker assessment and record your last three months of income. This is your starting point for the guarantee.'],
  ['Day 6-10', 'Set your 12-month target', 'Choose a revenue target with your coach and write it down. It must be at least 3X your programme fee for the guarantee to apply.'],
  ['Day 11-14', 'First action', 'Complete your first deliverable and share it in the community. Your 12 months start with momentum, not homework.'],
]

const roiRows = [
  ['₹10,000', '15 clients'], ['₹25,000', '6 clients'], ['₹50,000', '3 clients'], ['₹75,000', '2 clients'], ['₹1,50,000', '1 client'],
]

const gDefs = [
  ['Programme fee', 'The amount you paid for The Collective India (₹50,000, as stated on your invoice).'],
  ['3X target', 'New revenue of at least ₹1,50,000, which is 3 times the programme fee.'],
  ['New revenue', 'Money you actually received, after refunds and taxes, from clients or offers won during your 12 months, over and above your recorded baseline. Shown by invoices, UPI or bank statements.'],
  ['Baseline', 'Your average monthly revenue from the same business over the three months before you joined. Recorded in your first 14 days.'],
  ['Does not count', 'Salary, loans, gifts or transfers from family, money you moved between your own accounts, and revenue that existed before you joined.'],
]
const gYou = [
  'Attend at least 75% of the live sessions (39 of 52), or watch the recording and send your action report within 7 days',
  'Complete each stage\'s deliverables by the end of that stage',
  'From Month 5, hold at least 3 real conversations with potential clients every week',
  'Send your monthly revenue report with proof by the 10th of the following month',
  'Use the method and the coaching as taught',
]
const gUs = [
  'Refund 100% of the programme fee if your documented new revenue is below ₹1,50,000 at the end of Month 12 and you met every requirement',
  'Review your claim within 14 days of receiving your documents',
  'Pay a verified refund within 14 days',
  'Keep working with you on a written plan if your claim is not approved, and tell you exactly why',
]
const gNot = [
  'You paused or stopped taking part for more than 30 days without telling us',
  'Your documents are incomplete, altered or cannot be verified',
  'The business or service you sell is illegal or misleading',
  'The claim is made later than 30 days after Month 12 ends',
]
const claimSteps = [
  ['Month 12 ends', 'We send you the claim form and your tracker summary.'],
  ['Within 30 days', 'You submit your revenue documents (invoices, UPI or bank statements, client details can be hidden).'],
  ['Within 14 days', 'We review your documents against the definitions on this page and tell you the outcome in writing.'],
  ['Within 14 days of approval', 'Your refund is paid to the account you used for the original payment.'],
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
const h1 = (s, size = 24, font = 'serifb') => { T(s, M, y, { font, size, color: K.ink, width: W - M * 2, lineGap: 1 }); y += hOf(s, W - M * 2, font, size, 1) + 8 }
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
doc.roundedRect(M + 270, 520, W - M * 2 - 270, 92, 12).fill(K.gold)
T('3X RETURN GUARANTEE*', M + 288, 540, { font: 'bold', size: 12, color: K.night, spacing: 0.5 })
T('3X your investment in 12 months, or your money back.', M + 288, 562, { font: 'semi', size: 10.5, color: K.night, width: W - M * 2 - 306 })
T('*Conditions apply. Full terms in this brochure.', M + 288, 592, { size: 8, color: '#3a2a10' })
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

/* 3b. EVERYTHING INCLUDED */
page('light', 'Everything included')
h1('Everything you get, in detail.', 24)
for (const [t, items] of included) {
  const w = W - M * 2 - 40
  const hh = 38 + items.reduce((a, it) => a + hOf(it, w - 14, 'body', 9.8, 2) + 5, 0)
  need(hh + 10); card(M, y, W - M * 2, hh)
  T(t, M + 20, y + 14, { font: 'bold', size: 12, color: K.ink })
  let iy = y + 34
  for (const it of items) { dot(M + 24, iy + 5, 2, K.gold); T(it, M + 36, iy, { size: 9.8, color: K.body, width: w - 14, lineGap: 2 }); iy += hOf(it, w - 14, 'body', 9.8, 2) + 5 }
  y += hh + 10
}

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

/* 4b. MONTH BY MONTH */
page('light', 'Month by month')
h1('Your twelve months, one by one.', 24)
para('Indicative plan, adjusted to where you start. Every month ends with something real you can use.', { gap: 10 })
{
  const cols = [34, 112, 232, W - M * 2 - 378]
  const hdr = ['#', 'Focus', 'What you do', 'You finish with']
  const rowH = (r) => Math.max(34, ...[1, 2, 3].map((i) => hOf(r[i], cols[i] - 12, i === 1 ? 'semi' : 'body', 8.8, 2) + 14))
  need(28); doc.rect(M, y, W - M * 2, 26).fill(K.plum)
  { let x = M; hdr.forEach((c, i) => { T(c.toUpperCase(), x + 8, y + 9, { font: 'semi', size: 7.5, color: K.goldLight, spacing: 1, width: cols[i] - 10 }); x += cols[i] }) }
  y += 26
  months.forEach((r, ri) => { const h = rowH(r); need(h + 4); if (ri % 2 === 1) doc.rect(M, y, W - M * 2, h).fill('#F4ECD3'); let x = M
    r.forEach((c, i) => { T(c, x + 8, y + 8, { font: i === 0 ? 'bold' : i === 1 ? 'semi' : 'body', size: 8.8, color: i === 0 ? K.goldDeep : K.body, width: cols[i] - 12, lineGap: 2 }); x += cols[i] }); y += h })
}

/* 4c. FIRST 14 DAYS */
page('light', 'Your first 14 days')
h1('A fast, clear start.', 24)
para('The first two weeks set your baseline and your target, and get you moving on day one.', { gap: 12 })
for (const [when, t, d] of onboarding) { const w = W - M * 2 - 120, hh = hOf(d, w, 'body', 10) + 40; need(hh + 10); card(M, y, W - M * 2, hh); doc.roundedRect(M, y, 88, hh, 9).fill(K.plum); doc.rect(M + 60, y, 28, hh).fill(K.plum); T(when.toUpperCase(), M + 6, y + hh / 2 - 5, { font: 'semi', size: 8, color: K.goldLight, width: 76, align: 'center', spacing: 1 }); T(t, M + 104, y + 12, { font: 'bold', size: 12, color: K.ink }); T(d, M + 104, y + 30, { size: 10, color: K.body, width: w }); y += hh + 10 }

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
T('We stand behind the programme with a written 3X Return Guarantee. In return, we ask you to do the work: attend, act, talk to real prospects and report your numbers. The guarantee covers the return on your fee, nothing more.', M + 18, y + 28, { size: 10, color: K.ink, width: W - M * 2 - 36 })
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
T(`About ${C0.perMonth} a month, or ${C0.perWeek} for each of your 52 live sessions. Backed by the 3X Return Guarantee.`, M + 24, y + 110, { size: 10, color: K.body, width: W - M * 2 - 48 })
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

/* 7b. THE 3X MATH */
page('light', 'What 3X means')
h1('Your fee is ₹50,000. The 3X target is ₹1,50,000.', 19, 'bold')
para('The guarantee is simple to understand: within your twelve months, your new documented revenue should reach three times your programme fee. Here is what that can look like at different price points. This is arithmetic, not a forecast.', { gap: 12 })
{
  const cols = [210, 180, W - M * 2 - 390]
  need(28 + roiRows.length * 30); doc.rect(M, y, W - M * 2, 26).fill(K.plum)
  ;['If your offer costs', 'Clients needed for ₹1,50,000', 'Total'].forEach((c, i) => { let x = M; for (let k = 0; k < i; k++) x += cols[k]; T(c.toUpperCase(), x + 10, y + 9, { font: 'semi', size: 7.5, color: K.goldLight, spacing: 1 }) })
  y += 26
  roiRows.forEach((r, ri) => { if (ri % 2 === 1) doc.rect(M, y, W - M * 2, 30).fill('#F4ECD3'); T(r[0], M + 10, y + 9, { font: 'bold', size: 11, color: K.ink }); T(r[1], M + cols[0] + 10, y + 9, { font: 'semi', size: 11, color: K.goldDeep }); T('₹1,50,000', M + cols[0] + cols[1] + 10, y + 9, { size: 10.5, color: K.body }); y += 30 })
  y += 14
}
para('Most members will not need to reach everyone through ads. The programme starts with warm conversations with people who already know you, because that is the fastest, cheapest route to your first paying clients.', { gap: 10 })
need(80); card(M, y, W - M * 2, 70, '#F4ECD3')
T('WHAT IT TAKES', M + 18, y + 14, { font: 'semi', size: 7.5, color: K.goldDeep, spacing: 1.6 })
T('A clear offer, a fair price, and enough real conversations. The method gives you the first two. The third is the work only you can do, and the guarantee asks you to do it.', M + 18, y + 28, { size: 10, color: K.ink, width: W - M * 2 - 36 })
y += 84

/* 7c. GUARANTEE (1/2) */
page('light', 'The 3X Return Guarantee')
h1('3X your investment in 12 months, or your money back.', 22)
para('If you do the work the guarantee asks of you and your documented new revenue is below ₹1,50,000 at the end of Month 12, we refund 100% of your programme fee. Every term is written below and repeated in your enrolment agreement. Read it before you pay.', { gap: 12 })
label('Key words, defined')
for (const [t, d] of gDefs) { const w = W - M * 2 - 130, hh = Math.max(34, hOf(d, w, 'body', 9.4, 2) + 16); need(hh + 4); doc.rect(M, y, W - M * 2, hh).fill(gDefs.indexOf(gDefs.find((x) => x[0] === t)) % 2 ? '#F4ECD3' : K.cream); T(t, M + 10, y + 8, { font: 'bold', size: 9.8, color: K.ink, width: 110 }); T(d, M + 124, y + 8, { size: 9.4, color: K.body, width: w, lineGap: 2 }); y += hh }
y += 12
label('What you agree to do')
for (const s of gYou) { need(24); dot(M + 4, y + 6); para(s, { x: M + 16, width: W - M * 2 - 16, size: 10, gap: 5 }) }
y += 6
label('What we do')
for (const s of gUs) { need(24); dot(M + 4, y + 6, 2.6, '#4F9A72'); para(s, { x: M + 16, width: W - M * 2 - 16, size: 10, gap: 5 }) }

/* 7d. GUARANTEE (2/2) */
page('light', 'The 3X Return Guarantee (continued)')
h1('How a claim works, and what it does not cover.', 22)
label('How to claim')
claimSteps.forEach(([t, d], i) => { const w = W - M * 2 - 70, hh = hOf(d, w, 'body', 10) + 40; need(hh + 8); card(M, y, W - M * 2, hh); doc.circle(M + 28, y + hh / 2, 14).fill(K.gold); T(String(i + 1), M + 13, y + hh / 2 - 8, { font: 'bold', size: 13, color: K.night, width: 30, align: 'center' }); T(t, M + 56, y + 11, { font: 'bold', size: 11, color: K.ink }); T(d, M + 56, y + 28, { size: 10, color: K.body, width: w }); y += hh + 8 })
y += 6
label('The guarantee does not apply if')
for (const s of gNot) { need(24); dot(M + 4, y + 6, 2.6, '#D4692F'); para(s, { x: M + 16, width: W - M * 2 - 16, size: 10, gap: 5 }) }
y += 8
need(110); card(M, y, W - M * 2, 100, '#F4ECD3')
T('A WORKED EXAMPLE', M + 18, y + 14, { font: 'semi', size: 7.5, color: K.goldDeep, spacing: 1.6 })
T('Priya attends 44 sessions, completes every stage and sends her monthly reports. Her baseline is ₹20,000 a month. By Month 12 she has received ₹1,05,000 in new revenue above that baseline. That is below ₹1,50,000, so she submits her documents and receives ₹50,000 back. If she had reached ₹1,50,000, the guarantee would not apply, because the programme would have delivered the 3X it promised.', M + 18, y + 30, { size: 9.4, color: K.ink, width: W - M * 2 - 36, lineGap: 2.5 })
y += 114
para('An illustrative example with made-up numbers, not a real member. The binding terms are in your signed enrolment agreement.', { size: 8.5, color: K.muted })

/* 8. HOW TO JOIN + GUARANTEE */
page('light', 'How to join')
h1('Four steps from here to your first live session.', 22)
const steps = [['Find your blocker', 'Take the free 2-minute Income Blocker quiz, or book the ₹199 Business Audit for a 60-minute 1:1 review of your real numbers. The ₹199 is credited toward the programme if you enrol within 14 days.'], ['Talk to us', 'A short call to check the programme fits where you are. If it does not, we will say so.'], ['Enrol', 'Read the enrolment agreement, including the 3X Return Guarantee terms, then pay once for the year.'], ['Start', 'You get access to the community, The5th AI and the method, and your first live session is on the calendar.']]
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

/* 10. TERMS */
page('light', 'Terms at a glance')
h1('The small print, in plain language.', 22)
for (const [t, d] of [
  ['Payment and tax', 'One payment of ₹50,000 for the year. GST is charged as applicable and shown on your invoice before you pay.'],
  ['Access', 'Twelve months from your start date: live sessions, recordings, The5th AI, the method and the community.'],
  ['The guarantee', 'The 3X Return Guarantee on the previous pages applies only when every requirement is met. The signed enrolment agreement is the binding document and prevails if anything here differs.'],
  ['Results', 'Apart from the guarantee, we do not promise any specific income. Individual results vary and depend on your effort, your offer and your market.'],
  ['Honesty and conduct', 'Share real numbers and real documents. Treat other members with respect. Do not share paid material.'],
  ['What this is', 'Business coaching and education. It is not therapy, medical, legal, tax or financial advice.'],
]) { const w = W - M * 2 - 36, hh = hOf(d, w, 'body', 10) + 42; need(hh + 8); card(M, y, W - M * 2, hh); T(t, M + 18, y + 14, { font: 'bold', size: 11.5, color: K.ink }); T(d, M + 18, y + 32, { size: 10, color: K.body, width: w }); y += hh + 8 }
y += 6
para('This brochure describes the programme as currently planned. Figures in client results are as reported by clients, in US dollars. Individual results vary and are not guaranteed except as stated in the enrolment agreement.', { size: 8.5, color: K.muted })

doc.end()
console.log('wrote', OUT)
