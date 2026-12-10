/* Programme Participation Agreement: the single source for the page, the PDF and the audit hash.
   Change the wording here only. Bump VERSION whenever any clause changes so every signed copy
   records exactly which wording it agreed to. */
import crypto from 'node:crypto'

export const VERSION = '1.1'
export const COMPANY = 'The5th Global Consulting'
export const TITLE = 'Programme Participation Agreement'
export const MIN_ATTENDANCE = 80
/* Guarantee settings. Every number in the guarantee clauses comes from here. */
export const GUARANTEE_X = 3          // verified revenue must reach this multiple of the fee paid
export const TERM_MONTHS = 6          // standard Programme term
export const MAX_MONTHS = 12          // longest the term can run once extended
export const CLAIM_WINDOW_DAYS = 30   // days after the final term ends to make a claim
export const REVIEW_DAYS = 14         // days we take to review a claim
export const PAY_DAYS = 14            // days to pay an approved refund

export const REGIONS = ['India', 'United States', 'Australia', 'New Zealand', 'Europe', 'North America', 'South America'] as const
export type Region = (typeof REGIONS)[number]
/* Default reporting currency for each region; the member can still change it. */
export const REGION_CURRENCY: Record<Region, string> = { 'India': 'INR', 'United States': 'USD', 'Australia': 'AUD', 'New Zealand': 'NZD', 'Europe': 'EUR', 'North America': 'USD', 'South America': 'USD' }

export interface Clause { id: string; title: string; body: string[] }

export const CLAUSES: Clause[] = [
  { id: 'parties', title: 'Who this agreement is between',
    body: [
      `This agreement is between ${COMPANY} ("we", "us", "The5th") and the person who signs it below ("you", "the Participant").`,
      'It covers your participation in the programme you have enrolled in with us, including its live community calls, assigned tasks, coaching, materials and any community space that comes with it (together, the "Programme").',
      'Please read the whole agreement. You cannot sign until you have reached the end.',
    ] },
  { id: 'what', title: 'What the Programme is, and what you do',
    body: [
      'The Programme gives you structured guidance, live calls, tasks and feedback to help you build and grow your own coaching or consulting business.',
      'It works only when you take part. Everything we provide depends on you showing up, doing the work and being honest with us about where you are stuck.',
    ] },
  { id: 'attendance', title: `Community call attendance: at least ${MIN_ATTENDANCE}%`,
    body: [
      `You agree to attend at least ${MIN_ATTENDANCE}% of the live community calls held during your Programme term. Attendance is counted on live calls only. Watching a recording does not count as attendance.`,
      'Calls that we cancel are not counted in either direction. If we reschedule a call, the new time is the one that counts.',
      'If you cannot make a call, tell us before it starts by replying to any Programme email or messaging us in the community. We note these absences, but a notified absence still counts as an absence toward the percentage.',
      `If your attendance falls below ${MIN_ATTENDANCE}%, we will tell you in writing. You then have 14 days to bring it back up. If it stays below ${MIN_ATTENDANCE}%, we may pause your access to calls, tasks and coaching, or end your participation under the "Ending this agreement" clause.`,
    ] },
  { id: 'tasks', title: 'Doing the tasks we ask for',
    body: [
      'When we assign a task, we will give you what it is and a deadline. You agree to do the tasks we assign, by the deadline we give, and to a standard that shows real effort.',
      'If you are blocked, tell us before the deadline and we will help or adjust it. Silence is not the same as asking for help.',
      'When we ask for evidence that a task is done, such as a screenshot, a link or a short update, you agree to share it.',
      'Repeated missed tasks without a reason may lead to the same steps as low attendance: a written notice, 14 days to recover, then a pause or end of participation.',
    ] },
  { id: 'niche', title: 'Your niche stays fixed unless we agree in writing',
    body: [
      'At the start, you and we agree your niche: who you serve, the problem you solve and the core offer you are building. Everything in the Programme is built around that choice.',
      'You may not change your niche, target audience or core offer while you are in the Programme without asking us first and getting our written approval. An email or a message in the Programme community from us counts as written approval.',
      'To ask for a change, tell us what you want to change and why. We will reply with a yes, a no, or a short call to discuss it. Until you hear a yes, the agreed niche stays in place.',
      'This rule exists so that your work, our feedback and your results are not thrown away halfway through.',
    ] },
  { id: 'results', title: 'Results, and the one guarantee we give',
    body: [
      'Apart from the guarantee in the next clauses, we do not promise or guarantee any income, number of clients, revenue or other business result. Examples, numbers and case studies show what is possible, not what you will get.',
      'Your results depend on your effort, your market, your offer and decisions only you make. You are responsible for your own business, your own legal and tax obligations, and the choices you make with what you learn. The Programme is education and coaching, not legal, tax, financial or investment advice.',
    ] },
  { id: 'guarantee', title: `The ${GUARANTEE_X}X guarantee`,
    body: [
      `If you meet every condition in the "Conditions you must meet" clause for the whole Programme term, and by the end of that term your Verified Revenue is less than ${GUARANTEE_X} times the Programme fee you actually paid us, you may claim a refund of the Programme fee you actually paid, as set out in this agreement.`,
      'This is the only refund or money-back promise in this agreement. It applies only through the claim process below. It is not a right to a refund at any other time or for any other reason.',
      'The refund is limited to the Programme fee you actually paid. It does not include taxes, payment processing charges where the law allows us to keep them, third-party costs, lost profit or any other loss.',
    ] },
  { id: 'conditions', title: 'Conditions you must meet',
    body: [
      'The guarantee applies only if, throughout the whole Programme term (including any extension), all of the following are true:',
      `(a) You attended at least ${MIN_ATTENDANCE}% of the live community calls.`,
      '(b) You completed every task we assigned, by its deadline, to the standard described in the task, and you shared the evidence we asked for.',
      '(c) You did not change your niche, audience or core offer without our written approval.',
      '(d) You carried out the outreach, sales conversations and follow-up volumes set out in your task plan, and you used the scripts, offer and pricing structure we recommended.',
      '(e) You reported your revenue to us each month, in the way we told you, with the supporting evidence described below.',
      '(f) You are not in breach of any other part of this agreement, and your payments to us are up to date.',
      'You carry the burden of showing these conditions were met. Our attendance records, task records and call records are the starting point, and we will share them with you on request.',
    ] },
  { id: 'revenue', title: 'What counts as Verified Revenue',
    body: [
      '"Verified Revenue" means money actually received in your coaching or consulting business, during the Programme term, from clients or customers you won during the Programme term, after refunds, chargebacks and payment-processor fees are removed.',
      'It does not count revenue from clients you already had before the Programme started, revenue you cannot prove, revenue from friends, family or related companies at non-market prices, revenue you create by refunding or recycling money, or income unrelated to the business you are building in the Programme.',
      'Evidence means invoices, contracts or payment-processor or bank records that show the payer, the date and the amount. We may ask to see the original records, and we may contact a client to confirm a sale. If we cannot verify a figure, it does not count.',
      'Every month you must report your revenue to us, with evidence. A month you do not report cannot be added later unless we agree in writing.',
    ] },
  { id: 'extension', title: `Extending your term, up to ${MAX_MONTHS} months`,
    body: [
      `Your standard Programme term is ${TERM_MONTHS} months from your start date. If you have met the conditions but your Verified Revenue has not yet reached ${GUARANTEE_X} times your fee, we may extend your term by written notice, at no extra cost, so that you have more time to reach it. The total term, including extensions, will not be longer than ${MAX_MONTHS} months from your start date.`,
      'You agree to accept this extension. During the extension, every condition in this agreement, including attendance, tasks, reporting and niche, continues to apply in full, and the extension period counts toward the guarantee.',
      'You may not ask for a refund under the guarantee until the final term, including any extension we have given, has ended. A request made earlier will be treated as not yet due, and it does not stop the term from running.',
      'If you stop taking part, or stop meeting the conditions, during an extension, the guarantee ends and no refund is due.',
    ] },
  { id: 'claim', title: 'How to claim a refund',
    body: [
      `Within ${CLAIM_WINDOW_DAYS} days after your final term ends, send us a written claim by email. It must include your reported monthly revenue and the evidence for it, and say which conditions you believe you met. A claim sent outside this window is not valid and the guarantee lapses.`,
      `We will review your claim and reply in writing within ${REVIEW_DAYS} days. We may ask for more evidence, and the time stops while we wait for it.`,
      `If your claim is approved, we will refund the fee you actually paid within ${PAY_DAYS} days, to the original payment method where possible. You may make one claim only.`,
      'When a refund is paid, your access to the Programme, the community and our materials ends, and you must stop using the Programme materials. Your confidentiality duties continue.',
    ] },
  { id: 'misuse', title: 'Misuse of the guarantee',
    body: [
      'The guarantee is lost, and we may refuse or recover a refund, if you give false or misleading figures or evidence, create fake or non-genuine sales, or ask for a refund after not doing the work.',
      'If you start a chargeback or payment dispute with your bank or card provider before completing the claim process above, the guarantee ends and no refund is due under it. If a chargeback is paid out, you agree that you may not also receive a refund under this agreement and that we may recover any amount refunded twice.',
      'Dissatisfaction with the style, pace or content of the Programme, a change of mind, changes in your personal circumstances, or not using what you were given, are not grounds for a refund under the guarantee.',
      'Nothing in this agreement limits any right you have under the consumer laws that apply to you and that cannot be excluded by contract.',
    ] },
  { id: 'confidential', title: 'Confidentiality, recording and other members',
    body: [
      'Calls, materials and community conversations may include private information from us and from other members. You agree to keep it confidential and not to share, publish or sell it.',
      'You agree not to record, screenshot or reshare live calls, the community or our materials without our written permission, except for private notes for your own use.',
      'We keep what you tell us about your business confidential and use it only to run the Programme for you, except where the law requires otherwise. We may share anonymised, non-identifying lessons from the Programme.',
    ] },
  { id: 'conduct', title: 'Conduct',
    body: [
      'Treat other members and our team with respect. Harassment, abuse, spam, selling to other members without permission, or disruptive behaviour on calls or in the community may lead to removal from the Programme.',
    ] },
  { id: 'ip', title: 'Our materials and your work',
    body: [
      `The frameworks, templates, courses, recordings and other materials we provide remain the property of ${COMPANY}. You receive a personal, non-transferable licence to use them for your own business while you are in the Programme and afterwards, but you may not resell, copy or share them.`,
      'Your own business, your clients and the work you create remain yours.',
    ] },
  { id: 'fees', title: 'Fees',
    body: [
      'The fee for the Programme, and any payment terms, are those you agreed with us when you enrolled. This agreement does not change them, except that the guarantee clauses decide when a refund may be claimed.',
      'Signing this agreement is a condition of participating in the Programme. It is separate from, and does not replace, any payment receipt or enrolment confirmation.',
    ] },
  { id: 'ending', title: 'Ending this agreement',
    body: [
      'You may stop participating at any time by telling us in writing. We may end your participation by written notice if you seriously or repeatedly break this agreement and do not fix it within the 14 days we give you, or immediately for serious misconduct.',
      'Whatever has been agreed about fees at enrolment continues to apply as it was agreed. If you stop taking part, or we end your participation because of your breach, the guarantee ends and no refund is due. The clauses on confidentiality, our materials, the guarantee conditions and misuse continue after the agreement ends.',
    ] },
  { id: 'privacy', title: 'Your data and this signed record',
    body: [
      'When you sign, we record your name, email address, postal address, the time, the wording version you signed and the network address and browser details of your device, so that we can show the agreement was signed by you.',
      'We use this only to run the Programme and to keep a record of the agreement. We do not sell it. You can ask us at any time for a copy of your signed agreement.',
    ] },
  { id: 'esign', title: 'Electronic signature',
    body: [
      'You agree that typing your name or drawing your signature below, together with ticking the boxes, is your legal signature and has the same effect as signing on paper.',
      'You confirm that you are at least 18 years old, that you have read this entire agreement, and that you are signing it voluntarily.',
    ] },
  { id: 'whole', title: 'The whole agreement',
    body: [
      'This agreement, together with what you agreed in writing at enrolment, is the whole agreement between you and us about the Programme.',
      'We may update this agreement for future participants. A change that affects you only applies if you agree to it in writing. If any part of this agreement cannot be enforced, the rest still applies.',
    ] },
]

/* The acknowledgements the Participant must tick, one per promise that matters most. */
export const TICKS: { id: string; label: string }[] = [
  { id: 'read', label: 'I have read this entire agreement and I understand it.' },
  { id: 'attend', label: `I will attend at least ${MIN_ATTENDANCE}% of the live community calls.` },
  { id: 'tasks', label: 'I will complete the tasks I am given, by the deadlines I am given.' },
  { id: 'niche', label: 'I will not change my niche, audience or core offer without written approval from The5th.' },
  { id: 'results', label: `I understand the only guarantee is the ${GUARANTEE_X}X guarantee, and it applies only if I meet every condition for the whole term.` },
  { id: 'extension', label: `I agree that The5th may extend my term, up to ${MAX_MONTHS} months in total, and that I cannot claim a refund until the final term has ended.` },
  { id: 'evidence', label: 'I will report my revenue every month with evidence, and I understand that revenue I cannot prove does not count.' },
  { id: 'claim', label: `I understand a refund claim must be made in writing within ${CLAIM_WINDOW_DAYS} days after my final term ends, and that a chargeback before then ends the guarantee.` },
  { id: 'confidential', label: 'I will keep calls, materials and other members’ information confidential, and I will not record or reshare them.' },
  { id: 'esign', label: 'I agree that my typed or drawn signature is legally binding.' },
]

export const TICK_IDS = TICKS.map((t) => t.id)

/* Fingerprint of the exact wording, stored with every signature. */
export const TERMS_HASH = crypto.createHash('sha256').update(JSON.stringify({ VERSION, CLAUSES, TICKS })).digest('hex')
