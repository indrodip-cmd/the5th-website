/* Programme Participation Agreement: the single source for the page, the PDF and the audit hash.
   Change the wording here only. Bump VERSION whenever any clause changes so every signed copy
   records exactly which wording it agreed to. */
import crypto from 'node:crypto'

export const VERSION = '1.0'
export const COMPANY = 'The5th Global Consulting'
export const TITLE = 'Programme Participation Agreement'
export const MIN_ATTENDANCE = 80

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
  { id: 'results', title: 'No guarantee of results',
    body: [
      'We commit to delivering the Programme with care. We do not promise or guarantee any income, number of clients, revenue or other business result.',
      'Any examples, numbers or case studies we share show what is possible, not what you will get. Your results depend on your effort, your market, your offer and decisions only you make.',
      'You are responsible for your own business, your own legal and tax obligations, and the choices you make with what you learn. The Programme is education and coaching, not legal, tax, financial or investment advice.',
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
      'The fee for the Programme, and any payment terms, are those you agreed with us when you enrolled. This agreement does not change them.',
      'Signing this agreement is a condition of participating in the Programme. It is separate from, and does not replace, any payment receipt or enrolment confirmation.',
    ] },
  { id: 'ending', title: 'Ending this agreement',
    body: [
      'You may stop participating at any time by telling us in writing. We may end your participation by written notice if you seriously or repeatedly break this agreement and do not fix it within the 14 days we give you, or immediately for serious misconduct.',
      'Whatever has been agreed about fees at enrolment continues to apply as it was agreed. The clauses on confidentiality, our materials and no guarantee of results continue after the agreement ends.',
    ] },
  { id: 'privacy', title: 'Your data and this signed record',
    body: [
      'When you sign, we record your name, email address, the time, the wording version you signed and the network address and browser details of your device, so that we can show the agreement was signed by you.',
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
  { id: 'results', label: 'I understand that no income or result is guaranteed and I am responsible for my own business.' },
  { id: 'confidential', label: 'I will keep calls, materials and other members’ information confidential, and I will not record or reshare them.' },
  { id: 'esign', label: 'I agree that my typed or drawn signature is legally binding.' },
]

export const TICK_IDS = TICKS.map((t) => t.id)

/* Fingerprint of the exact wording, stored with every signature. */
export const TERMS_HASH = crypto.createHash('sha256').update(JSON.stringify({ VERSION, CLAUSES, TICKS })).digest('hex')
