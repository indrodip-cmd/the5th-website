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

type Seed = { re: RegExp; reply: string; cards?: FbCard[]; actions?: FbAction[]; intent: string }
/* The widget's own suggestion buttons send fixed sentences; answer each one properly. */
const SEEDS: Seed[] = [
  { intent: 'seed_blocker', re: /quietly holding my business back|business growth quiz|how does the free assessment work/i, actions: [{ type: 'navigate', url: '/quiz' }],
    reply: 'The fastest way to find out is the free Income Blocker Quiz. It takes about four minutes, shows the one thing most likely holding your income down, and gives you a 7-day plan. I am opening it for you now.' },
  { intent: 'seed_quiz_results', re: /finished the quiz|walk me through my results/i,
    reply: 'Well done on finishing it. Your results and 7-day plan are on your results page. For a personal walkthrough, type your email and a real person will reply. The 60-minute Business Audit also goes through your numbers in detail.' },
  { intent: 'seed_results', re: /client results|success stories|story closest to my situation/i, actions: [{ type: 'navigate', url: '/results' }],
    reply: 'You can see real client stories and outcomes on our results page. I am opening it for you. Results vary by business and effort. If you tell me your situation by email, a real person can point you to the closest one.' },
  { intent: 'seed_back', re: /pick up where we left off|i'?m back/i,
    reply: 'Welcome back. I am the automated assistant right now, so I cannot recall earlier chats. Tell me what you need, or ask about prices, the Business Audit, the quiz, the book or our programs.' },
  { intent: 'seed_help_topic', re: /\bi need help with (email|ads|content|sales|marketing|funnel|website|social)/i,
    reply: 'The free Income Blocker Quiz shows whether your biggest blocker is the offer, the audience, content or sales, so you fix the right thing first. For hands-on help with that topic, type your email and a real person will reply. The 60-minute Business Audit gives you a written 100-day plan.' },
  { intent: 'seed_start', re: /where should i start|how do i get started|grow my business/i,
    reply: 'A simple path: 1) take the free Income Blocker Quiz (about four minutes), 2) book the 60-minute Business Audit for a written 100-day roadmap, 3) then choose the ebook, The5th AI, The Collective or Fast Forward depending on how much support you want.' },
  { intent: 'seed_book', re: /book a (strategy )?call|book a call with the team|how does booking work/i, cards: [{ type: 'booking' }],
    reply: 'The private 60-minute Business Audit is the way to talk to Indrodip and Manisha. You answer a few questions, pay, then choose a time, and the written audit and 100-day roadmap arrive within 48 hours. The booking card is below.' },
  { intent: 'seed_prepare', re: /call booked|prepare and make the most/i,
    reply: 'Great. To get the most from your call, have these ready: your average monthly income, what you charge, how many sales conversations you have each month, who your best past clients were, and your single biggest frustration. Indrodip and Manisha will go through them with you.' },
  { intent: 'seed_training', re: /12-minute training|free training/i,
    reply: 'It is a short free training on turning what you know into steady income. If you cannot find the link on the page, type your email and a real person will send it to you. The free Income Blocker Quiz is another good first step.' },
  { intent: 'seed_demo', re: /live demo|try the5th ai|open the live demo/i, cards: [{ type: 'program', program: 'ai' }],
    reply: 'The5th AI is our AI marketing chief: it writes offers, outreach and content and checks in on you. It has a 3-day free trial, then $47 a month or $470 a year. The card below has the details and the trial.' },
  { intent: 'seed_ff', re: /fast forward.*(guarantee|case studies|strategy call)/i, cards: [{ type: 'program', program: 'fastforward' }],
    reply: 'Fast Forward is a 6-month personal 1:1 program, by application. A written agreement is signed before day one, and refund terms are set out in it. You apply first and then have a call with the team. The card below has the details.' },
  { intent: 'seed_kb', re: /knowledge base|what can i learn/i,
    reply: 'You can read our free independent research on AI, consumer psychology and how people buy at the5thglobal.consulting/research, and take the free Income Blocker Quiz at the5thglobal.consulting/quiz.' },
  { intent: 'seed_compare', re: /compare programs|side by side|compare/i, cards: [{ type: 'compare' }],
    reply: 'Here is how our programs compare. The cards below show The5th AI, The Collective and Fast Forward side by side.' },
  { intent: 'seed_question', re: /^(i have a question|i have a question about this article\.?|tell me more|help|help me)\.?$/i,
    reply: 'Of course. Type your question here. I can answer about prices, the Business Audit, the quiz, the ebook, The5th AI, The Collective and Fast Forward. For anything else, type your email and a real person will reply.' },
]



/* /india is a cold-traffic ad page for ONE offer. Here the bot talks only about the ₹199 Business Audit,
   the company, the founders and client results. No other offer, product or price is ever mentioned. */
const IN_SCOPE_MSG = 'On this page I can only help with the ₹199 Business Audit, our company, the founders and our client results. Ask me about those, or type your email and a real person will reply.'
function indiaReply(raw: string, opts: { saved?: boolean; name?: string | null }): FallbackResult {
  const t = (raw || '').toLowerCase()
  const R = (reply: string): FallbackResult => ({ intent: 'in_scope', reply, cards: [], actions: [] })
  if (opts.saved) return R(`Thank you${opts.name ? ', ' + opts.name : ''}. I have saved your email and a real person from our team will reply to you.`)
  if (has(t, /\b(collective|membership|fast ?forward|the5th ai|ai product|ebook|e-book|chapter|workbook|quiz|programmes?|programs?|courses?|webinar|subscription|bundle)\b/)) return R(IN_SCOPE_MSG)
  if (has(t, /\b(human|real person|someone|talk to|speak to|contact|whatsapp|phone number|reach|email me)\b/) && !has(t, /\bwho will i speak\b/)) return R('Of course. Please type your email address here and a real person from our team will reply to you. You can add a line about what you need.')
  if (has(t, /\b(what do i get|what (is|are) included|included|deliverables?|what will i receive|what i receive)\b/)) return R('For ₹199 you get a private 60-minute 1:1 session, a written Business Audit PDF covering your offer, positioning, buyer and biggest bottleneck, a 100-day roadmap, and the session recording if you consent.')
  if (has(t, /\b(price|cost|fee|how much|rupees?|inr|charge)\b/) && !has(t, /\b(refund|refundable|money back|guarantee)\b/)) return R('The Business Audit is ₹199, one time. It is fully refundable within 7 days if it is not worth it to you.')
  const hit = kbAnswer(raw, { india: true, scoped: true })
  if (hit) return R(`${hit.entry.a}\n\nIf that does not cover it, type your email and a real person will reply.`)
  if (has(t, /\b(book|booking|schedule|appointment|reserve|apply|sign ?up|how do i join)\b/)) return R('Use the "Book My Audit" button on this page. You answer a few questions, pay ₹199, then choose a time. Your written audit and 100-day roadmap arrive within 48 hours of the call.')
  if (has(t, /\b(price|cost|fee|how much|rupees?|inr|pay|payment|charge)\b/)) return R('The Business Audit is ₹199, one time. It is fully refundable within 7 days if it is not worth it to you.')
  if (has(t, /\b(hi|hello|hey|namaste|good (morning|afternoon|evening))\b/) && t.length < 40) return R('Hello, and welcome. I can answer questions about the ₹199 Business Audit, our company, the founders and our client results. What would you like to know?')
  return R(IN_SCOPE_MSG)
}

export function fallbackReply(raw: string, opts: { path?: string; saved?: boolean; name?: string | null } = {}): FallbackResult {
  const t = (raw || '').toLowerCase()
  const india = (opts.path || '').startsWith('/india') || (opts.path || '').includes('/10k-roadmap/india')
  if (india) return indiaReply(raw, opts)
  const auditLine = india
    ? 'The private 60-minute Business Audit is ₹199 and is fully refundable within 7 days if it is not worth it to you. You can book it on this page.'
    : 'The call with Indrodip is free, and you also get a free 16-page plan for your business. No obligation to buy. You answer a few short questions, then pick a time.'

  if (opts.saved) {
    return {
      intent: 'lead_saved',
      reply: `Thank you${opts.name ? ', ' + opts.name : ''}. I have saved your email and a real person from our team will reply to you. While you wait, the free Income Blocker Quiz takes about four minutes and shows the one thing holding your income down.`,
      cards: [], actions: [],
    }
  }
  const seed = SEEDS.find((x) => x.re.test(raw))
  if (seed) return { intent: seed.intent, reply: seed.reply, cards: seed.cards || [], actions: seed.actions || [] }
  if (has(t, /\b(human|real person|someone|talk to|speak to|contact|call me|whatsapp|phone number|reach)\b/)) {
    return { intent: 'human', cards: [], actions: [], reply: 'Of course. Please type your email address here and a real person from our team will reply to you. You can add a line about what you need.' }
  }
  if (has(t, /\b(refund|money back|guarantee)\b/)) {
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
      reply: `Here is the short version. The free quiz costs nothing. ${india ? 'The 60-minute Business Audit is ₹199.' : 'The call with Indrodip and the 16-page plan are free.'} The Expertise to Income ebook is $4.99, The5th AI is $47 a month with a 3-day free trial, The Collective is ${india ? '₹59,000 a year' : 'from $1,197 for 3 months'}, and Fast Forward 1:1 is by application at ${india ? '₹2,00,000' : '$5,500'}. The cards below show how they compare.`,
    }
  }
  if (has(t, /\b(audit|book|booking|appointment|schedule|call|consult|session)\b/)) {
    return { intent: 'audit', cards: [{ type: 'booking' }], actions: [], reply: auditLine }
  }
  if (has(t, /\b(fast ?forward|1[: -]?1|one on one|private coaching|mentor)\b/)) {
    return { intent: 'fast_forward', cards: [{ type: 'program', program: 'fastforward' }], actions: [], reply: 'Fast Forward is a 6-month personal 1:1 program, by application. It works on your money blocks, your offer and your client engine. The card below has the details and the application.' }
  }
  if (has(t, /\b(collective|membership|community|weekly)\b/)) {
    return { intent: 'collective', cards: [{ type: 'program', program: 'collective' }], actions: [], reply: `The Collective is a membership at ${india ? '₹59,000 for 12 months' : '$1,197 for 3 months, $1,597 for 6 months or $1,997 for 12 months'}: a live coaching session every week, The5th AI, the full Client-To-Cash method and a private community. The card below has the details.` }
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
