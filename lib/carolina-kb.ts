/* Offline knowledge base for Carolina's no-AI mode.
   Two sources, both plain data (no AI, no embeddings):
   1. GENERATED_KB: every FAQ already on the site (scripts/build-carolina-kb.py).
   2. CURATED: hand-written answers for the questions visitors ask most.
   To teach the bot something new: add an entry to CURATED below (question,
   keywords people would type, answer), then deploy. Keep answers short, factual
   and current; prices and promises must match the live pages. */
import { GENERATED_KB } from './carolina-kb.generated'

export interface KbEntry {
  q: string
  a: string
  keywords?: string        // extra words/phrases visitors might type
  topic?: string           // product the answer belongs to
  region?: 'in' | 'global' | 'any'
  scope?: 'in'            // safe to show on the India audit page (nothing about other offers or prices)
  card?: { type: string; program?: string }
}

const TOPIC_BY_SRC: Array<[RegExp, string, KbEntry['region']]> = [
  [/public\/ai\//, 'The5th AI', 'any'],
  [/public\/collective\//, 'The Collective', 'any'],
  [/public\/fast-forward\//, 'Fast Forward', 'any'],
  [/public\/index\.html/, 'The5th', 'any'],
  [/india/, 'the ₹199 Business Audit', 'in'],
  [/gravity|10k-roadmap/, 'the free call', 'global'],
  [/book\/config/, 'the Expertise to Income ebook', 'any'],
]

const CURATED: KbEntry[] = [
  { q: 'What is The5th?', keywords: 'about company who are you what do you do the5th global consulting fifth 5th why', a: 'The5th Global Consulting helps coaches, consultants and experts turn what they know into steady income: find the one thing blocking your income, price and package your offer, and win clients. We offer a free quiz, a free one-to-one call, an ebook, The5th AI, The Collective membership and Fast Forward 1:1 coaching.' },
  { q: 'Who is Indrodip Ghosh?', keywords: 'founder indrodip ghosh owner who runs consumer psychologist', a: 'Indrodip Ghosh is the founder of The5th Global Consulting: a consumer psychologist (University of California, Berkeley), AI startup founder and independent AI researcher. He runs the calls personally.' },
  { q: 'Who is Manisha Satpute?', keywords: 'manisha director partner co-founder', a: 'Manisha Satpute is Director and Managing Partner. She has contributed to generating over $10M in sales across multiple businesses, spanning coaching, consulting and retail, and joins the audit calls in India. The $10M+ figure is cumulative business sales, not individual client results.' },
  { q: 'What is the free Income Blocker Quiz?', keywords: 'quiz free test assessment blocker score how long', topic: 'the quiz', a: 'It is a free quiz that takes about four minutes. It finds the one thing most likely holding your income down and gives you a 7-day plan for it. No credit card needed. Go to the5thglobal.consulting/quiz.' },
  { q: 'Do you have a free resource or sample chapter?', keywords: 'free chapter sample pdf download lead magnet resource freebie', a: 'Yes. The first chapter of the Expertise to Income ebook is free at the5thglobal.consulting/free-chapter, and the Income Blocker Quiz is free at the5thglobal.consulting/quiz.' },
  { q: 'How much is the Expertise to Income ebook?', keywords: 'ebook book price cost buy purchase pdf expertise to income', topic: 'the ebook', card: { type: 'program', program: 'ai' }, a: 'Expertise to Income is $4.99. It is a step-by-step workbook for turning what you know into a paid offer: 9 chapters with worksheets. The first chapter is free. See the5thglobal.consulting/book.' },
  { q: 'Is the ebook for beginners?', keywords: 'book new coaches starting out first client experience level', topic: 'the ebook', a: 'Yes. It is written for new coaches, consultants and experts building their first digital product and first clients. Each chapter ends with a short exercise so you finish with a real offer, not just ideas.' },
  { q: 'How do I book a call with Indrodip?', keywords: 'book audit call appointment schedule free gravity how to cost price', region: 'global', topic: 'the free call', card: { type: 'booking' }, a: 'The call is free, and you also get a free 16-page plan written for your business. There is no obligation to buy. It is for people with a job who want to build a coaching business next to it, even with no clients or offer yet. You answer a few short questions, then pick a time. Go to the5thglobal.consulting/gravity.' },
  { q: 'How do I book the Business Audit in India?', keywords: 'book audit call appointment schedule 60 minute how to india rupee', region: 'in', topic: 'the ₹199 Business Audit', card: { type: 'booking' }, a: 'The private 60-minute Business Audit is ₹199. Use the booking button on this page, pay, then choose a time. You get a written audit and a 100-day roadmap within 48 hours. It is fully refundable within 7 days if it is not worth it to you.' },
  { q: 'What is The5th AI and how much is it?', keywords: 'the5th ai price cost monthly trial cmo marketing assistant', topic: 'The5th AI', card: { type: 'program', program: 'ai' }, a: 'The5th AI is your personal marketing chief, trained on our frameworks. It writes offers, outreach and content and checks in on you. It is $47 a month or $470 a year, with a 3-day free trial. See the5thglobal.consulting/ai.' },
  { q: 'How much is The Collective?', keywords: 'collective membership price cost annual year month 1197 1597 1997', topic: 'The Collective', card: { type: 'program', program: 'collective' }, a: 'The Collective is $1,197 for 3 months, $1,597 for 6 months or $1,997 for 12 months, minimum 3 months: a live coaching session every week, The5th AI, the full Client-To-Cash method and a private community. See the5thglobal.consulting/collective.' },
  { q: 'How much is Fast Forward 1:1 coaching?', keywords: 'fast forward price cost 5500 instalments payment plan 1 on 1 program', topic: 'Fast Forward', card: { type: 'program', program: 'fastforward' }, a: 'Fast Forward is a 6-month personal 1:1 program, by application. The price is $5,500, and instalments are available. See the5thglobal.consulting/fast-forward.' },
  { q: 'Which program is right for me?', keywords: 'which choose compare difference best option start where recommend', a: 'A simple path: start with the free quiz. If you want a clear diagnosis, book the Business Audit. If you want to build on your own, get the ebook or The5th AI. If you want weekly live coaching, join The Collective. If you want 1:1 work on your money blocks and offer, apply for Fast Forward.' },
  { q: 'Do you guarantee results or income?', keywords: 'guarantee promise results income earn money 10k guarantee success', a: 'No one can honestly guarantee income, and we do not. Results depend on your offer, market and effort. Some programs have written refund terms; read the Refund Policy and the terms on each program page before you buy.' },
  { q: 'What is your refund policy?', keywords: 'refund money back cancel policy return', a: 'Refund terms are listed on the Refund Policy page and on each program page. The Business Audit is refundable within 7 days if it was not worth it to you, and you keep the written plan. The Collective does not offer refunds. Fast Forward refund terms are in its signed agreement. Type your email if you want a person to review your case.' },
  { q: 'Is the audit call recorded and do I get the recording?', scope: 'in', keywords: 'recording record video replay audit call recorded', topic: 'the Business Audit', a: 'Yes, but only with your consent: we ask before recording starts. If you agree, you get the recording so you can revisit the discussion later.' },
  { q: 'How soon do I get the written audit and roadmap?', scope: 'in', keywords: 'report pdf written audit roadmap delivery how long when receive 48 hours', topic: 'the Business Audit', a: 'Your written audit and 100-day roadmap are delivered within 48 hours of your call.' },
  { q: 'What happens on the 60-minute audit call?', scope: 'in', keywords: 'audit call what happens agenda who conducts personally founders', topic: 'the Business Audit', a: 'Indrodip Ghosh and Manisha Satpute review your offer, positioning and client journey together with you, find the one bottleneck costing you most, and map a realistic plan to fix it. It is not handed to a sales rep or junior coach.' },
  { q: 'Will I be pushed to buy a program after the audit?', scope: 'in', keywords: 'pressure pitch sales obligation buy upsell pushed after', topic: 'the Business Audit', a: 'No. The audit is a one-time payment, not the start of a bigger program. You get a written plan you can act on alone, and you decide afterwards with no pressure.' },
  { q: 'Is this legit? Can I trust The5th?', keywords: 'legit legitimate scam real genuine trust fake reviews proof testimonials credible safe', a: 'Fair question. You can read real client stories at the5thglobal.consulting/results, meet the founders on the About page, and read our free independent research at the5thglobal.consulting/research. The Business Audit is refundable within 7 days if it is not worth it to you, and nothing here is a promise of income.' },
  { q: 'Do you have client results or testimonials?', keywords: 'results testimonials case studies reviews success stories proof clients', a: 'Yes. Real client stories and outcomes are at the5thglobal.consulting/results. Results vary by business and effort, and none of them is a promise of what you will earn.' },
  { q: 'How do I cancel my subscription or membership?', keywords: 'cancel subscription membership stop billing unsubscribe end plan renewal', a: 'Open the Help & Support page at the5thglobal.consulting/support and send a ticket, or type your email here, and a real person will help you cancel. Refund terms are on the Refund Policy page.' },
  { q: 'I did not receive my email, download link or PDF.', keywords: 'receive received email download link pdf spam missing not arrived confirmation did not get never havent didnt', a: 'First check your spam or promotions folder for a message from The5th. If it is not there, type the email address you used here and a real person will resend it.' },
  { q: 'Can I join from outside India or the US?', keywords: 'country outside international abroad uk canada australia dubai nri overseas location join', a: 'Yes. Calls and programs are online, and calls are booked in your own time zone. We work with experts in India, the US, Canada and other countries.' },
  { q: 'Do I need an existing business to get started?', keywords: 'existing business no business just starting idea no clients zero beginner', a: 'No. If you have expertise but no business yet, the ebook and the Business Audit are built for exactly that: finding what to sell, who to sell to, and how to get your first clients.' },
  { q: 'What is The5th Global Consulting?', region: 'in', keywords: 'company about who are you what do you do the5th fifth 5th consultancy business', a: 'The5th Global Consulting is a business consultancy that helps coaches, consultants and experts see what is really holding their business back and build a clear plan to fix it. This page is for the ₹199 Business Audit: a private 60-minute session with the founders, a written audit and a 100-day roadmap.' },
  { q: 'Who will I speak with on the audit call?', region: 'in', keywords: 'who speak founder founders indrodip manisha team conduct personally person call with', a: 'Your audit is run personally by founder Indrodip Ghosh, a consumer psychologist (University of California, Berkeley) and AI startup founder, together with director Manisha Satpute, who has contributed to generating over $10M in sales across multiple businesses, spanning coaching, consulting and retail. It is never handed to a sales representative or junior coach.' },
  { q: 'Do you have client results and case studies?', region: 'in', keywords: 'results case studies clients testimonials proof success stories reviews examples', a: 'Yes. Client stories and results are shown in the Client Results section further down this page. Results vary by business and effort, and none of them is a promise of what you will earn.' },
  { q: 'Is this a genuine, trustworthy service?', region: 'in', keywords: 'legit legitimate scam real genuine trust fake credible safe', a: 'Fair question. On this page you can see the founders, real client results and the full list of what you receive. The audit is ₹199, one time, and fully refundable within 7 days if it is not worth it to you. Nothing here is a promise of income.' },
  { q: 'Is the ₹199 refundable?', region: 'in', keywords: 'refund refundable money back guarantee 199 rupees return cancel', a: 'Yes. If you attend the audit and feel it did not give you real clarity or a usable next step, tell us within 7 days for a full refund. You keep the written plan either way.' },
  { q: 'What do I receive for ₹199?', region: 'in', keywords: 'receive get included deliverables pdf roadmap recording what cost 199 price fee', a: 'For ₹199 you get a private 60-minute 1:1 session, a written Business Audit PDF covering your offer, positioning, buyer and biggest bottleneck, a 100-day roadmap, and the session recording if you consent.' },
  { q: 'Is the Business Audit refundable?', region: 'in', keywords: 'audit refund 7 days refundable money back 199', a: 'Yes. If you attend the audit and feel it did not give you real clarity or a usable next step, tell us within 7 days for a full refund. You keep the written plan either way.' },
  { q: 'Do I need a big social media following?', keywords: 'audience followers instagram social media small list no audience', a: 'No. Our methods start with one specific person you can help and direct conversations, not a big following. Most of the work is the offer, the message and the follow-up.' },
  { q: 'Can I do this alongside a full-time job?', keywords: 'full time job busy time hours week part time side business', a: 'Yes. Fast Forward is built around a full-time job, and the ebook, The5th AI and The Collective are designed for a few focused hours a week.' },
  { q: 'Is this only for coaches?', keywords: 'who is this for consultants experts healers therapists freelancers niche', a: 'It is for coaches, consultants, healers and other experts who sell what they know. If your income depends on your time and you want to build a paid offer or a steady client flow, it is for you.' },
  { q: 'How can I contact you or get support?', scope: 'in', keywords: 'contact support help email problem issue bug login account', a: 'For help, open the Help & Support page at the5thglobal.consulting/support to see answers and send a ticket. Or type your email here and a real person will reply.' },
  { q: 'Where is the company based and what time zone are the calls?', scope: 'in', keywords: 'location country kolkata india usa time zone timezone where based', a: 'The5th is run from Kolkata, India, and works with clients across India, the US and Canada. Calls are booked in your own time zone.' },
  { q: 'Do you have research or articles?', keywords: 'research articles blog essays study ai psychology read', a: 'Yes. Our independent research on AI, consumer psychology and how people buy is free to read at the5thglobal.consulting/research, and you can take part in the live study there.' },
  { q: 'Can I pay in instalments or with UPI?', keywords: 'payment methods upi card paypal emi instalments installments pay how', a: 'Payment options are shown at checkout, and some programs offer instalments. If a payment method you need is not shown, type your email and a real person will help.' },
  { q: 'Is my information safe?', scope: 'in', keywords: 'privacy data safe secure information policy gdpr', a: 'We use your answers only to deliver what you asked for and never sell your data. See the Privacy Policy at the bottom of every page for the full detail.' },
]

function fromGenerated(): KbEntry[] {
  return GENERATED_KB.map((g) => {
    const hit = TOPIC_BY_SRC.find(([re]) => re.test(g.src))
    return { q: g.q, a: g.a, topic: hit?.[1], region: hit?.[2] || 'any' }
  })
}

const STOP = new Set('a an the is are was were be been am do does did can could would should will i me my we our you your it its of to in on at for with and or but if so as by from this that these those what whats how when where who which why please tell about any there here have has had not no yes get got just really very also'.split(' '))
const stem = (w: string) => w.length > 4 && w.endsWith('ing') ? w.slice(0, -3) : w.length > 3 && w.endsWith('es') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w
function toks(s: string): string[] {
  return s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9₹$]+/g, ' ').split(' ').filter((w) => w && !STOP.has(w)).map(stem)
}

interface Idx { e: KbEntry; q: Set<string>; kw: Set<string>; a: Set<string> }
let INDEX: Idx[] | null = null
let IDF: Map<string, number> | null = null
function build() {
  const all = [...CURATED, ...fromGenerated()]
  INDEX = all.map((e) => ({ e, q: new Set(toks(e.q + ' ' + (e.topic || ''))), kw: new Set(toks(e.keywords || '')), a: new Set(toks(e.a)) }))
  const df = new Map<string, number>()
  for (const i of INDEX) for (const t of new Set([...i.q, ...i.kw, ...i.a])) df.set(t, (df.get(t) || 0) + 1)
  IDF = new Map([...df].map(([t, n]) => [t, Math.log(1 + INDEX!.length / n)]))
}

const PRODUCT_WORDS: Array<[RegExp, string]> = [
  [/\b(audit|audits)\b|\b(business )?call\b|\bsession\b|\b60[- ]?min/i, 'audit'],
  [/\b(ebook|e-book|book|chapter|workbook|expertise to income)\b/i, 'ebook'],
  [/\b(the5th ai|ai|cmo|chatgpt|claude|vega)\b/i, 'the5th ai'],
  [/\bcollective\b|\bmembership\b/i, 'collective'],
  [/\bfast ?forward\b|\b1[: -]?1\b/i, 'fast forward'],
  [/\bquiz\b|\bblocker\b/i, 'quiz'],
]
function detectProduct(text: string): string | null {
  for (const [re, name] of PRODUCT_WORDS) if (re.test(text)) return name
  return null
}

export interface KbHit { entry: KbEntry; score: number }
/** Best matching entry for what the visitor typed, or null if nothing is a confident match. */
export function kbAnswer(text: string, opts: { india?: boolean; scoped?: boolean } = {}): KbHit | null {
  if (!INDEX || !IDF) build()
  const qt = [...new Set(toks(text))]
  if (!qt.length) return null
  const prod = detectProduct(text)
  // "what does it cost / how much" with no product named: let the price overview answer it.
  if (!prod && /\b(cost|costs|price|prices|pricing|how much|fee|fees)\b/i.test(text)) return null
  const total = qt.reduce((s, t) => s + (IDF!.get(t) ?? 1.2), 0)
  const scored: KbHit[] = []
  for (const i of INDEX!) {
    const r = i.e.region || 'any'
    if (r === 'in' && !opts.india) continue
    if (r === 'global' && opts.india) continue
    if (opts.scoped && !(r === 'in' || i.e.scope === 'in')) continue
    let s = 0, strong = 0
    for (const t of qt) {
      const w = IDF!.get(t) ?? 1.2
      if (i.q.has(t)) { s += w * 2; strong++ }
      else if (i.kw.has(t)) { s += w * 2.2; strong++ }
      else if (i.a.has(t)) s += w * 0.5
    }
    let cov = s / (total * 2)
    if (prod) {
      const label = ((i.e.topic || '') + ' ' + i.e.q).toLowerCase()
      if (label.includes(prod)) cov *= 1.35
      else if (i.e.topic && i.e.topic.toLowerCase() !== 'the5th') cov *= 0.55
    }
    if (strong >= Math.min(2, qt.length)) scored.push({ entry: i.e, score: cov })
  }
  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]
  if (!best) return null
  const need = qt.length <= 1 ? 0.42 : 0.38
  if (best.score < need) return null
  if (scored[1] && best.score - scored[1].score < 0.03 && scored[1].entry.topic !== best.entry.topic && !best.entry.topic) return best
  return best
}
