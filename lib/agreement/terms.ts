/* Programme Participation Agreement: the single source for the page, the PDF and the audit hash.
   Change the wording here only. Bump that programme's version whenever any clause changes, and keep the
   old wording, so every signed copy keeps showing the wording it agreed to. */
import crypto from 'node:crypto'

/* 1.7: refund window and 3X guarantee, both programmes.
   1.8: The Collective only. No refunds, and support continues until a $10,000 month.
   1.9: 1.8 plus the first paying client section, for people who join after a free call from /gravity.
   2.0: 1.9 plus the 3X promise, for people who join after a free call from /gravity or /quantum. */
const V_REFUNDS = '1.7'
const V_NO_REFUNDS = '1.8'
const V_FIRST_CLIENT = '1.9'
const V_THREE_TIMES = '2.0'
const NO_REFUND_VERSIONS = [V_NO_REFUNDS, V_FIRST_CLIENT, V_THREE_TIMES]
export const COMPANY = 'The5th Global Consulting'
export const TITLE = 'Programme Participation Agreement'
export const MIN_ATTENDANCE = 80
export const INSTALMENT_OPTIONS = [3, 6, 12] as const   // months, one payment per month
/* Guarantee settings. Every number in the guarantee clauses comes from here. */
export const GUARANTEE_X = 3          // verified revenue must reach this multiple of the fee paid
export const TERM_MONTHS = 6          // standard Programme term
export const MAX_MONTHS = 12          // longest the term can run once extended
export const CLAIM_WINDOW_DAYS = 30   // days after the final term ends to make a claim
export const REVIEW_DAYS = 14         // days we take to review a claim
export const PAY_DAYS = 14            // days to pay an approved 3X-guarantee refund
export const REFUND_WINDOW_DAYS = 7   // early refund: days after the onboarding call (and before call two)
export const REFUND_PAY_DAYS = 3      // business days to pay an approved early refund
export const SERIOUS_REPORT_DAYS = 7  // days to report a serious-misconduct incident
export const SERIOUS_REVIEW_DAYS = 14 // days we take to review that report

export const REGIONS = ['India', 'United States', 'Australia', 'New Zealand', 'Europe', 'North America', 'South America'] as const
export type Region = (typeof REGIONS)[number]
/* Default reporting currency for each region; the member can still change it. */
export const REGION_CURRENCY: Record<Region, string> = { 'India': 'INR', 'United States': 'USD', 'Australia': 'AUD', 'New Zealand': 'NZD', 'Europe': 'EUR', 'North America': 'USD', 'South America': 'USD' }

/* Countries offered for each region. A single-country region is filled in automatically;
   a continent makes the member choose their country from its list. */
export const COUNTRIES: Record<Region, string[]> = {
  'India': ['India'],
  'United States': ['United States'],
  'Australia': ['Australia'],
  'New Zealand': ['New Zealand'],
  'Europe': ['Albania', 'Austria', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Monaco', 'Montenegro', 'Netherlands', 'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine', 'United Kingdom'],
  'North America': ['Bahamas', 'Barbados', 'Belize', 'Canada', 'Costa Rica', 'Dominican Republic', 'El Salvador', 'Guatemala', 'Honduras', 'Jamaica', 'Mexico', 'Nicaragua', 'Panama', 'Trinidad and Tobago', 'United States'],
  'South America': ['Argentina', 'Bolivia', 'Brazil', 'Chile', 'Colombia', 'Ecuador', 'Guyana', 'Paraguay', 'Peru', 'Suriname', 'Uruguay', 'Venezuela'],
}

export type ProgramId = 'fast-forward' | 'collective'
export const PROGRAM_IDS: ProgramId[] = ['fast-forward', 'collective']
export const PROGRAMS: Record<ProgramId, { name: string; kind: string; blurb: string; calls: string; covers: string }> = {
  'fast-forward': {
    name: 'Fast Forward', kind: '1:1 coaching', blurb: 'One-to-one coaching with your coach, built around your business.',
    calls: 'scheduled 1:1 coaching sessions',
    covers: 'your Fast Forward 1:1 coaching: scheduled one-to-one sessions, tasks, coaching, materials and support',
  },
  'collective': {
    name: 'The Collective', kind: 'Group programme', blurb: 'The group programme: live community calls, tasks, coaching and the member community.',
    calls: 'live community calls',
    covers: 'The Collective group programme: live community calls, tasks, coaching, materials and the member community',
  },
}
/* The wording a new signature agrees to. */
export const versionFor = (program: ProgramId): string => (program === 'collective' ? V_THREE_TIMES : V_REFUNDS)
/* The wording to show for a saved signature. Anything signed before 1.8 keeps the refund wording. */
export const signedVersion = (program: ProgramId, saved?: string | null): string => (program === 'collective' && saved && NO_REFUND_VERSIONS.includes(saved) ? saved : V_REFUNDS)
export const hasGuarantee = (version: string) => !NO_REFUND_VERSIONS.includes(version)
export const isProgram = (v: unknown): v is ProgramId => v === 'fast-forward' || v === 'collective'

export interface Clause { id: string; title: string; body: string[] }

/* Every body line is shown as a bullet point. Keep each one short. */
const refundClauses = (program: ProgramId): Clause[] => { const P = PROGRAMS[program]; return [
  { id: 'parties', title: 'Who this is between',
    body: [
      `This agreement is between ${COMPANY} ("we", "The5th") and the person who signs it ("you").`,
      `It covers your place in ${P.covers} (the "Programme").`,
      'You must read all of it before you can sign.',
    ] },
  { id: 'attendance', title: `Live sessions: attend at least ${MIN_ATTENDANCE}%`,
    body: [
      `You attend at least ${MIN_ATTENDANCE}% of the ${P.calls} in your term.`,
      'Only live attendance counts. Watching a recording does not.',
      'Sessions we cancel are not counted. If we reschedule, the new time counts.',
      'If you cannot attend, tell us before the call. It still counts as an absence.',
      `Below ${MIN_ATTENDANCE}%: we warn you in writing and you get 14 days to catch up. If you do not, we may pause or end your participation.`,
    ] },
  { id: 'tasks', title: 'Tasks: do what we ask',
    body: [
      'You complete every task we assign, by the deadline we give.',
      'You share proof of the task when we ask (screenshot, link or short update).',
      'If you are blocked, tell us before the deadline. Silence is not a request for help.',
      'Repeated missed tasks lead to the same steps as low attendance.',
    ] },
  { id: 'niche', title: 'Niche: no change without our approval',
    body: [
      'Your niche, audience and core offer are agreed at the start.',
      'You may not change them without our written approval first. An email or message from us counts.',
      'To ask for a change, tell us what and why. We will say yes, no, or book a short call.',
      'Until you hear yes, the agreed niche stays.',
    ] },
  { id: 'payment', title: 'Payment',
    body: [
      'You state your Programme fee and when you will pay it in this form. That is the fee that applies to you.',
      'If you have not paid in full, you pay the rest by the number of days you stated.',
      `If you pay in instalments (${INSTALMENT_OPTIONS.join(', ')} months), you pay one equal instalment each month on its due date.`,
      'If you pay in instalments, the guarantee counts the total Programme fee, and you must have paid every instalment on time.',
      'If the amount you really pay is different, the amount we actually receive is the fee for this agreement.',
      'Late payment or a missed instalment can pause your access. It also ends the guarantee until you are paid up.',
    ] },
  { id: 'goal', title: 'Your income goal',
    body: [
      'You tell us what you earn each month now, and what you realistically want to earn each month.',
      'From our past client results, we expect many members to reach about 2 to 3 times their starting monthly income within 6 months. If you earn little or nothing today, we use a small starter base for that estimate.',
      'Your goal cannot go above that guideline. The one exception: if your coach or consultant suggested a higher figure, the highest figure applies, and you will confirm it with your coach.',
      'This is an illustration and our expectation. It is not a promise, a forecast or a guarantee of any income.',
      'Your result depends on your effort, your niche, your offer and your market.',
      `The only guarantee is the ${GUARANTEE_X}X guarantee below, on its own conditions.`,
    ] },
  { id: 'refund', title: 'Refunds: early window, then none',
    body: [
      `You may ask for a refund only within ${REFUND_WINDOW_DAYS} days after your onboarding call, and only before your second call takes place. Whichever comes first closes the window.`,
      'Ask in writing by email.',
      `If you ask in time, we deduct the value of one call (the onboarding call) and refund the rest within ${REFUND_PAY_DAYS} business days.`,
      'The value of one call is the Programme fee divided by the number of live calls in your standard term, as stated at enrolment.',
      'Once your second call has taken place, there is no refund for changing your mind. That includes not liking your coach, their style, personality or pace, or deciding it is not right for you.',
      'This stays true if you stop attending or stop taking part.',
      'After the window, the only refund routes are the serious-misconduct rule below and the guarantee, if you meet all its conditions.',
    ] },
  { id: 'serious', title: 'Serious misconduct by a coach',
    body: [
      'This covers a specific, serious incident by your coach or our team, such as a racist comment, body shaming, harassment, discrimination or abuse.',
      'It does not cover disagreement, direct or tough feedback, challenging questions or demanding tasks.',
      `Report it in writing within ${SERIOUS_REPORT_DAYS} days of the incident. Say what was said or done, when, and include any proof you have.`,
      `We review it and reply in writing within ${SERIOUS_REVIEW_DAYS} days.`,
      'If we uphold it, you choose: move to a different coach, or a refund of the fee paid minus the value of the calls already held.',
      'A false or exaggerated report is misuse and cancels all your refund rights.',
    ] },
  { id: 'results', title: 'Results: only one guarantee',
    body: [
      'We promise no income, clients or revenue, except the guarantee below.',
      'Examples and case studies show what is possible, not what you will get.',
      'You run your own business and are responsible for your own legal and tax duties.',
      'The Programme is education and coaching, not legal, tax or financial advice.',
    ] },
  { id: 'guarantee', title: `The ${GUARANTEE_X}X guarantee`,
    body: [
      `If you meet every condition below for the whole term, and your Verified Revenue is still under ${GUARANTEE_X} times the fee you actually paid, you can claim a refund.`,
      'The refund is the Programme fee you actually paid. Nothing else: no taxes, no lost profit, no other costs.',
      'Apart from the early refund window and the serious-misconduct rule above, this is the only refund promise in this agreement. It works only through the claim steps below.',
    ] },
  { id: 'conditions', title: 'Conditions to keep the guarantee',
    body: [
      'You were fully paid up on time.',
      `You attended at least ${MIN_ATTENDANCE}% of the ${P.calls}.`,
      'You completed every task on time, with the proof we asked for.',
      'You did not change your niche, audience or core offer without our written approval.',
      'You did the outreach, sales calls and follow-up in your task plan, using our scripts, offer and pricing.',
      'You reported your revenue every month with evidence.',
      'You did not break any other part of this agreement.',
      'You must show these were met. We will share our records on request.',
    ] },
  { id: 'revenue', title: 'What counts as Verified Revenue',
    body: [
      'Money actually received in your coaching or consulting business during your term.',
      'From clients you won during your term.',
      'After refunds, chargebacks and payment fees.',
      'Proven with invoices, contracts, bank or payment-processor records. We may ask for originals and may confirm a sale with the client.',
      'Does not count: clients you had before the Programme, sales to family or friends at non-market prices, recycled or refunded money, anything you cannot prove.',
      'A month you do not report cannot be added later unless we agree in writing.',
    ] },
  { id: 'extension', title: `Extension: up to ${MAX_MONTHS} months`,
    body: [
      `Your standard term is ${TERM_MONTHS} months from your start date.`,
      `If you met the conditions but have not reached ${GUARANTEE_X}X, we may extend your term at no extra cost, up to ${MAX_MONTHS} months in total.`,
      'You accept the extension. All conditions still apply during it.',
      'You cannot ask for a refund until your final term, with any extension, has ended.',
      'If you stop taking part or stop meeting the conditions, the guarantee ends.',
    ] },
  { id: 'claim', title: 'How to claim a refund',
    body: [
      `Email us a written claim within ${CLAIM_WINDOW_DAYS} days after your final term ends. Later claims are void.`,
      'Include your monthly revenue, the evidence, and the conditions you met.',
      `We reply in writing within ${REVIEW_DAYS} days. We may ask for more evidence, and the time stops while we wait.`,
      `If approved, we pay within ${PAY_DAYS} days, to your original payment method where possible.`,
      'One claim only. After a refund, your access and use of our materials ends.',
    ] },
  { id: 'misuse', title: 'Misuse of the guarantee',
    body: [
      'False figures, fake sales or false evidence cancel the guarantee. We may recover any refund paid.',
      'A chargeback or payment dispute before the claim steps are finished ends the guarantee.',
      'No refund for a change of mind after the early window, dislike of the style or pace, or not using what you were given.',
      'Nothing here limits consumer rights the law gives you that cannot be waived.',
    ] },
  { id: 'confidential', title: 'Confidentiality and recording',
    body: [
      'Calls, materials and other members\u2019 information are confidential. Do not share, publish or sell them.',
      'Do not record, screenshot or reshare calls, the community or our materials. Private notes are fine.',
      'We keep your business information confidential. We use it to run the Programme and, without your identity, to train our AI as set out in the next section.',
    ] },
  { id: 'ai', title: 'Recordings, privacy and our AI',
    body: [
      'Everything in the Programme is confidential, in 1:1 coaching and in group calls.',
      'Every call is recorded and stored securely. We do not give anyone access to the recordings.',
      'We will never use your name, story, results, photo or recordings in our marketing without asking you first and getting your clear yes.',
      'Our AI listens to the calls. It collects data to improve our AI models.',
      'The AI does not know your name, and it never shows your name to any other user.',
      'It learns how people make decisions and act: behaviour, psychology and patterns. It does not learn who you are, who your clients or people are, or what you do.',
      'We do this because we are building a behavioural model that can analyse how a person thinks and decides. Our long-term goal is artificial consciousness.',
      'You can ask us to remove your data at any time, now or in the future. Ask in writing and we will remove it from our records and from future AI training.',
    ] },
  { id: 'conduct', title: 'Conduct',
    body: [
      'Treat members and our team with respect.',
      'Harassment, abuse, spam, or selling to members without permission can lead to removal.',
    ] },
  { id: 'ip', title: 'Our materials and your work',
    body: [
      `Our frameworks, templates, courses and recordings stay the property of ${COMPANY}.`,
      'You get a personal, non-transferable licence to use them in your own business. No resale or sharing.',
      'Your business, clients and work stay yours.',
    ] },
  { id: 'ending', title: 'Ending this agreement',
    body: [
      'You may stop at any time by telling us in writing.',
      'We may end your participation by written notice for serious or repeated breach you do not fix within 14 days, or at once for serious misconduct.',
      'If you stop, or we end it for breach, the guarantee ends and no refund is due.',
      'Confidentiality, our materials, the guarantee conditions and misuse rules continue after it ends.',
    ] },
  { id: 'privacy', title: 'Your data',
    body: [
      'When you sign we record your name, email, postal address, payment details, time, wording version, and your device\u2019s network address and browser details.',
      'We use these signing details only to run the Programme and keep proof of this agreement. We do not sell them.',
      'You can ask us for a copy of your signed agreement at any time.',
    ] },
  { id: 'esign', title: 'Electronic signature',
    body: [
      'Your typed or drawn signature, with the ticked boxes, is your legal signature, the same as on paper.',
      'You confirm you are 18 or older, you have read all of this, and you sign freely.',
    ] },
  { id: 'whole', title: 'The whole agreement',
    body: [
      'This agreement, with what you agreed in writing at enrolment, is the whole deal about the Programme.',
      'A change only applies to you if you agree to it in writing.',
      'If part of it cannot be enforced, the rest still applies.',
    ] },
] }

/* The Collective from 1.8: the same agreement with the refund, results and guarantee parts replaced.
   The support wording follows the terms shown on /quantum. */
const DROPPED = ['conditions', 'revenue', 'extension', 'claim', 'misuse']
const noRefundClauses = (): Clause[] => {
  const swap: Record<string, (c: Clause) => Clause> = {
    payment: (c) => ({ ...c, body: [
      ...c.body.filter((l) => !l.includes('guarantee')),
      'Late payment or a missed instalment can pause your access.',
    ] }),
    goal: (c) => ({ ...c, body: [
      ...c.body.filter((l) => !l.startsWith('The only guarantee')),
      'What we do if you have not reached a $10,000 month is in the section \u201cWe work with you until you get there\u201d.',
    ] }),
    refund: () => ({ id: 'refund', title: 'No refunds', body: [
      'The Collective does not offer refunds.',
      'That includes changing your mind, not attending, not taking part, or deciding it is not right for you.',
      'The one exception we give is the serious-misconduct rule below.',
      'Please ask us everything before you sign.',
      'Nothing here limits consumer rights the law gives you that cannot be waived.',
    ] }),
    serious: (c) => ({ ...c, body: c.body.map((l) => l.replace('cancels all your refund rights', 'cancels this right')) }),
    results: (c) => ({ ...c, title: 'Results: no income guarantee', body: ['We promise no income, clients or revenue.', ...c.body.slice(1)] }),
    guarantee: () => ({ id: 'support', title: 'We work with you until you get there', body: [
      'You come to the live calls, and you do the work we agree on. The attendance and tasks sections above explain both.',
      'If you have not had a $10,000 month within 180 days, we keep working with you until you do.',
      'A $10,000 month means $10,000 in sales from your coaching or consulting in one month.',
      'If your year ends first, you stay in The Collective at no extra cost until you get there.',
      'You report your revenue every month with evidence, so we both know where you are.',
      'This is continued support. It is not a refund, and it is not a promise of income.',
    ] }),
    ending: (c) => ({ ...c, body: [
      ...c.body.slice(0, 2),
      'If you stop, or we end it for breach, the continued support ends and no refund is due.',
      'The rules on confidentiality and our materials continue after it ends.',
    ] }),
  }
  return refundClauses('collective').filter((c) => !DROPPED.includes(c.id)).map((c) => (swap[c.id] ? swap[c.id](c) : c))
}

/* From 1.9. Same promise as /refund#first-client; keep the two the same. */
const FIRST_CLIENT: Clause = { id: 'first-client', title: 'Your first paying client', body: [
  'This section is for you if you joined after a free call booked through the5thglobal.consulting/gravity.',
  'You come to the live calls, and you do the work we agree on. The attendance and tasks sections above explain both.',
  'If you do not have a paying coaching client within 90 days after you join, we keep coaching you until you get your first one.',
  'If your term ends first, you stay in The Collective at no extra cost until then.',
  'The section above, about a $10,000 month, applies to you as well.',
  'This is continued support. It is not a refund, and it is not a guarantee of clients or income.',
] }
const FIRST_CLIENT_TICK = { id: 'first-client', label: 'I understand that if I joined after a free call from the /gravity page, come to the live calls and do the agreed work but have no paying coaching client within 90 days after I join, The5th keeps coaching me until I get my first one, at no extra cost. This is support, not a refund.' }

/* From 2.0. Same promise as /refund#three-times; keep the two the same. Continued support, unlike the old 3X guarantee, which was a refund. */
const THREE_TIMES: Clause = { id: 'three-times', title: 'The 3X promise', body: [
  'This section is for you if you joined after a free call booked through the5thglobal.consulting/gravity or the5thglobal.consulting/quantum. It covers the 3, 6 and 12 month terms.',
  'You come to the live calls, and you do the work we agree on. The attendance and tasks sections above explain both.',
  'If your coaching business has not brought in 3 times what you paid us by the end of your term, we keep working with you at no extra cost until it has.',
  'We will not end your membership because your term is over before you reach 3 times.',
  'What you paid us means the whole Programme fee for your term. For example, if you paid $1,197, 3 times is $3,591.',
  'What your coaching business brought in means money it received from clients after you joined, minus any refunds you gave them.',
  'You report your revenue every month with evidence, so we both know where you are.',
  'The sections above, about a $10,000 month and your first paying client, still apply to you as they are written.',
  'This is continued support. It is not a refund, and it is not a guarantee of clients or income.',
] }
const THREE_TIMES_TICK = { id: 'three-times', label: 'I understand that if I joined after a free call from the /gravity or /quantum page, come to the live calls and do the agreed work but have not made back 3 times what I paid by the end of my term, The5th keeps working with me until I do, at no extra cost. This is support, not a refund, and not a guarantee of income.' }

/* The sections added to the no-refund wording, and the boxes that go with them, by version. */
const addedClauses = (version: string): Clause[] => (version === V_THREE_TIMES ? [FIRST_CLIENT, THREE_TIMES] : version === V_FIRST_CLIENT ? [FIRST_CLIENT] : [])
const addedTicks = (version: string) => (version === V_THREE_TIMES ? [FIRST_CLIENT_TICK, THREE_TIMES_TICK] : version === V_FIRST_CLIENT ? [FIRST_CLIENT_TICK] : [])

export const clausesFor = (program: ProgramId, version = versionFor(program)): Clause[] => (hasGuarantee(version) ? refundClauses(program) : noRefundClauses().flatMap((c) => (c.id === 'support' ? [c, ...addedClauses(version)] : [c])))

/* The acknowledgements the Participant must tick, one per promise that matters most. */
const refundTicks = (program: ProgramId): { id: string; label: string }[] => { const P = PROGRAMS[program]; return [
  { id: 'read', label: 'I have read this entire agreement and I understand it.' },
  { id: 'attend', label: `I will attend at least ${MIN_ATTENDANCE}% of the ${P.calls}.` },
  { id: 'tasks', label: 'I will complete the tasks I am given, by the deadlines I am given.' },
  { id: 'niche', label: 'I will not change my niche, audience or core offer without written approval from The5th.' },
  { id: 'results', label: `I understand the only guarantee is the ${GUARANTEE_X}X guarantee, and it applies only if I meet every condition for the whole term.` },
  { id: 'refund', label: `I understand I can ask for a refund only within ${REFUND_WINDOW_DAYS} days after my onboarding call and before my second call, that the value of one call is deducted, and that after the second call there is no refund for changing my mind or not liking my coach.` },
  { id: 'fee', label: 'The payment details I entered are correct, and I will pay any unpaid amount on time: by the days I stated, or each monthly instalment on its due date.' },
  { id: 'goal', label: 'I understand my income goal is an illustration based on past client results. It is not a promise or a guarantee of income.' },
  { id: 'extension', label: `I agree that The5th may extend my term, up to ${MAX_MONTHS} months in total, and that I cannot claim a refund until the final term has ended.` },
  { id: 'evidence', label: 'I will report my revenue every month with evidence, and I understand that revenue I cannot prove does not count.' },
  { id: 'claim', label: `I understand a refund claim must be made in writing within ${CLAIM_WINDOW_DAYS} days after my final term ends, and that a chargeback before then ends the guarantee.` },
  { id: 'confidential', label: 'I will keep calls, materials and other members’ information confidential, and I will not record or reshare them.' },
  { id: 'ai', label: 'I agree that my calls are recorded and stored securely, that our AI may learn from them without knowing or revealing my name to improve its models, and that I can ask for my data to be removed at any time.' },
  { id: 'esign', label: 'I agree that my typed or drawn signature is legally binding.' },
] }

const noRefundTicks = (): { id: string; label: string }[] => {
  const label: Record<string, string> = {
    results: 'I understand that The5th does not guarantee any income, clients or revenue.',
    refund: 'I understand that The Collective does not offer refunds, except under the serious-misconduct rule or where the law gives me a right that cannot be waived.',
    extension: 'I understand that if I come to the live calls and do the agreed work but have not had a $10,000 month within 180 days, The5th keeps working with me until I do. This is support, not a refund.',
    evidence: 'I will report my revenue every month with evidence.',
  }
  return refundTicks('collective').filter((t) => t.id !== 'claim').map((t) => ({ ...t, label: label[t.id] || t.label }))
}
export const ticksFor = (program: ProgramId, version = versionFor(program)) => (hasGuarantee(version) ? refundTicks(program) : noRefundTicks().flatMap((t) => (t.id === 'extension' ? [t, ...addedTicks(version)] : [t])))

/* Fingerprint of the exact wording, stored with every signature. */
export const termsHash = (program: ProgramId, version = versionFor(program)) => crypto.createHash('sha256').update(JSON.stringify({ VERSION: version, program, c: clausesFor(program, version), t: ticksFor(program, version) })).digest('hex')
