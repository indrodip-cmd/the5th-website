/* The five "finish your booking" emails. Relative timing only: no dates, clock times or time zones. */
export interface ReminderVars { name?: string | null; link: string; unsubscribe: string; address?: string | null }

const STEPS: { subject: string; preview: string; body: string[]; button: string; after?: string[] }[] = [
  {
    subject: 'Your audit application is almost done',
    preview: 'Your answers are saved. It takes about a minute to finish.',
    body: ['You started applying for a free audit with Indrodip, then life happened. Your answers are saved. It takes about a minute to finish.', 'If silent readers and steady $5K months are still on your mind, pick up where you left off.'],
    button: 'Finish My Application',
    after: ['PS: No card. No obligation. Written 16-page plan if you book and attend.'],
  },
  {
    subject: 'They read. They just never book.',
    preview: 'Your free audit finds the missing bridge.',
    body: ['Most coaches Indrodip meets do not have a visibility problem. They have silent readers and a missing bridge to a conversation.', 'Your free audit finds that bridge, in your business, with your words. Finish your application and pick a time that suits you.'],
    button: 'Book My Free Audit',
  },
  {
    subject: 'Before you buy another course',
    preview: 'One honest look at what you already have.',
    body: ['If you already paid for programs and still feel stuck, another course is rarely the answer. One honest look at your offer, content and price conversation usually is.', 'That is the audit. Free call, written plan, no pitch unless you ask.'],
    button: 'Get One Honest Look',
  },
  {
    subject: 'Sell without feeling salesy',
    preview: 'Selling can sound like care.',
    body: ['You do not have to become pushy to get steady clients. Selling can sound like care.', 'On your audit, Indrodip will help you name your offer and invitation in words that sound like you. Your application is still saved.'],
    button: 'Finish And Pick A Time',
  },
  {
    subject: 'Should I close your application?',
    preview: 'This is the last reminder.',
    body: ['This is the last reminder. If now is not the season, no hard feelings. Reply and tell us, or simply ignore this and we will close it quietly.', 'If steady clients toward $5K months still matter, finish today and choose your time.'],
    button: 'Yes, Keep My Application Open',
    after: ['No more reminders after this one.'],
  },
]

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function reminderEmail(step: number, v: ReminderVars): { subject: string; html: string; text: string } {
  const s = STEPS[step - 1]
  if (!s) throw new Error(`no reminder ${step}`)
  const first = (v.name || '').trim().split(/\s+/)[0].slice(0, 30), hi = first ? `Hi ${first},` : 'Hi,'
  const why = 'You got this email because you applied for a free audit at the5thglobal.consulting.'
  const p = (t: string) => `<p style="margin:0 0 18px">${esc(t)}</p>`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.subject)}</title></head><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.55;color:#0A0A0A"><div style="display:none;max-height:0;overflow:hidden">${esc(s.preview)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 18px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px"><tr><td style="text-align:left">
${p(hi)}${s.body.map(p).join('')}
<p style="margin:26px 0"><a href="${esc(v.link)}" style="display:inline-block;padding:16px 28px;border-radius:8px;background:#FD7D52;color:#0A0A0A;font-weight:700;text-decoration:none">${esc(s.button)}</a></p>
${(s.after || []).map(p).join('')}<p style="margin:0 0 30px">Indrodip<br>The5th Global Consulting</p>
<p style="margin:0;padding-top:18px;border-top:1px solid #E6E3DF;font-size:14px;color:#4F4B47">${esc(why)}<br>Do not want these emails? <a href="${esc(v.unsubscribe)}" style="color:#4F4B47">Unsubscribe here</a>.${v.address ? `<br>${esc(v.address)}` : ''}</p>
</td></tr></table></td></tr></table></body></html>`
  const text = [hi, ...s.body, `${s.button}: ${v.link}`, ...(s.after || []), 'Indrodip\nThe5th Global Consulting', `${why}\nUnsubscribe: ${v.unsubscribe}${v.address ? `\n${v.address}` : ''}`].join('\n\n')
  return { subject: s.subject, html, text }
}
