/* Carolina without AI.
   A plain, rule-based concierge used while the AI is switched off or failing
   (missing key, provider outage, out of credit). It never invents anything: it
   answers common questions from fixed, current facts, points to the right page,
   and captures an email so a real person can follow up.
   Switch on:  CAROLINA_NO_AI=1                      (until you remove it)
               CAROLINA_NO_AI_UNTIL=2026-12-05T18:00:00Z   (switches itself off)
   It also kicks in by itself if the AI key is missing or the AI call fails. */

import { kbAnswer } from './carolina-kb'

export type FbCard = { type: string; program?: string }
export type FbAction = { type: string; url?: string }
export interface FallbackResult { reply: string; cards: FbCard[]; actions: FbAction[]; intent: string }

export function noAiActive(): boolean {
  if (process.env.CAROLINA_NO_AI === '1') return true
  const until = process.env.CAROLINA_NO_AI_UNTIL
  if (until) { const t = Date.parse(until); if (Number.isFinite(t) && Date.now() < t) return true }
  return !process.env.ANTHROPIC_API_KEY
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
export function findEmail(text: string): string | null {
  const m = text.match(EMAIL_RE)
  return m ? m[0].toLowerCase() : null
}

const has = (t: string, re: RegExp) => re.test(t)

export function fallbackReply(raw: string, opts: { path?: string; saved?: boolean; name?: string | null } = {}): FallbackResult {
  const t = (raw || '').toLowerCase()
  const india = (opts.path || '').startsWith('/india') || (opts.path || '').includes('/10k-roadmap/india')
  const auditLine = india
    ? 'The private 60-minute Business Audit is ₹199 and is fully refundable within 7 days if it is not worth it to you. You can book it on this page.'
    : 'The private 60-minute Business Audit is $29, with a written audit and a 100-day roadmap. You can book it from the audit page.'

  if (opts.saved) {
    return {
      intent: 'lead_saved',
      reply: `Thank you${opts.name ? ', ' + opts.name : ''}. I have saved your email and a real person from our team will reply to you. While you wait, the free Income Blocker Quiz takes about four minutes and shows the one thing holding your income down.`,
      cards: [], actions: [],
    }
  }
  if (has(t, /\b(human|real person|someone|talk to|speak to|contact|call me|whatsapp|phone number|reach)\b/)) {
    return { intent: 'human', cards: [], actions: [], reply: 'Of course. Please type your email address here and a real person from our team will reply to you. You can add a line about what you need.' }
  }
  if (has(t, /\b(refund|money back|guarantee|cancel)\b/)) {
    return { intent: 'refund', cards: [], actions: [], reply: 'Refund and cancellation terms are listed on the Refund Policy page at the bottom of every page. If you want a person to look at your case, type your email and we will reply.' }
  }
  if (has(t, /\b(quiz|blocker|assessment|score)\b/)) {
    return { intent: 'quiz', cards: [], actions: [{ type: 'navigate', url: '/quiz' }], reply: 'The free Income Blocker Quiz takes about four minutes and shows the one thing most likely holding your income down. I am opening it for you now.' }
  }
  const hit = kbAnswer(raw, { india })
  if (hit) {
    const e = hit.entry
    const lead = e.topic && !/^the5th$/i.test(e.topic) && !e.q.toLowerCase().includes(e.topic.toLowerCase()) ? `About ${e.topic}: ` : ''
    return { intent: 'kb', cards: e.card ? [e.card] : [], actions: [], reply: `${lead}${e.a}\n\nIf that does not cover it, type your email and a real person will reply.` }
  }
  if (has(t, /\b(price|prices|pricing|cost|costs|how much|fee|fees|rupee|inr|plans?)\b/)) {
    return {
      intent: 'pricing', cards: [{ type: 'compare' }], actions: [],
      reply: `Here is the short version. The free quiz costs nothing. ${india ? 'The 60-minute Business Audit is ₹199.' : 'The 60-minute Business Audit is $29.'} The Expertise to Income ebook is $4.99, The5th AI is $47 a month with a 3-day free trial, The Collective is $997 a year, and Fast Forward 1:1 is by application at $2,500. The cards below show how they compare.`,
    }
  }
  if (has(t, /\b(audit|book|booking|appointment|schedule|call|consult|session)\b/)) {
    return { intent: 'audit', cards: [{ type: 'booking' }], actions: [], reply: auditLine }
  }
  if (has(t, /\b(fast ?forward|1[: -]?1|one on one|private coaching|mentor)\b/)) {
    return { intent: 'fast_forward', cards: [{ type: 'program', program: 'fastforward' }], actions: [], reply: 'Fast Forward is a 6-month personal 1:1 program, by application. It works on your money blocks, your offer and your client engine. The card below has the details and the application.' }
  }
  if (has(t, /\b(collective|membership|community|weekly)\b/)) {
    return { intent: 'collective', cards: [{ type: 'program', program: 'collective' }], actions: [], reply: 'The Collective is an annual membership at $997 a year: 52 live coaching sessions, The5th AI, the full Client-To-Cash method and a private community. The card below has the details.' }
  }
  if (has(t, /\b(ai|the5th ai|cmo|assistant|chatbot|claude|chatgpt)\b/)) {
    return { intent: 'ai', cards: [{ type: 'program', program: 'ai' }], actions: [], reply: 'The5th AI is your personal marketing chief: it writes offers, outreach and content, and checks in on you. It is $47 a month, or $470 a year, with a 3-day free trial. The card below has the details.' }
  }
  if (has(t, /\b(book|ebook|e-book|chapter|workbook|pdf|expertise to income)\b/)) {
    return { intent: 'book', cards: [], actions: [{ type: 'navigate', url: '/book' }], reply: 'Expertise to Income is our step-by-step ebook for turning what you know into a paid offer, $4.99, with a free first chapter. I am opening the book page for you.' }
  }
  if (has(t, /\b(hi|hello|hey|namaste|good (morning|afternoon|evening))\b/) && t.length < 40) {
    return { intent: 'greeting', cards: [], actions: [], reply: 'Hello, and welcome. I am the automated assistant for now, so I can answer the common questions: prices, the audit, the quiz, the book and our programs. For anything else, type your email and a real person will reply.' }
  }
  return {
    intent: 'default', cards: [], actions: [],
    reply: 'I am the automated assistant right now, so I cannot answer that one properly. Type your email here and a real person from our team will reply, or start with the free Income Blocker Quiz. You can also ask me about prices, the audit, the book or our programs.',
  }
}
