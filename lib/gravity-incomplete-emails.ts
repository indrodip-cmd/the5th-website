/* The five "finish your booking" emails. Relative timing only: no dates, clock times or time zones. */
export interface ReminderVars { name?: string | null; link: string; unsubscribe: string; address?: string | null }

const STEPS: { subject: string; preview: string; body: string[]; button: string; after?: string[] }[] = [
  {
    subject: 'You did not pick a time yet',
    preview: 'Your answers are saved. Only one step is left.',
    body: ['Thank you for filling in the form for a free call with me.', 'You did not pick a time yet. Maybe something came up. That happens to all of us.', 'Your answers are saved, so you do not need to fill in anything again. Just pick a time that suits you.'],
    button: 'Pick my call time',
    after: ['Did something on the page not work? Reply to this email and tell me. I will help you.'],
  },
  {
    subject: 'What we will do on your free call',
    preview: 'A simple look at your business, one to one.',
    body: ['Yesterday you asked for a free call with me. Your place is not booked yet, so here is what will happen on the call.', 'We look at your business together. You tell me what feels hard right now. I tell you what I would fix first, and why.', 'You also get a personalized 16-page audit of your business.', 'It is free. You do not need a card, and there is no obligation to buy anything.'],
    button: 'Choose my time',
  },
  {
    subject: 'Not sure if this call is for you?',
    preview: 'You do not need to prepare anything.',
    body: ['A couple of days ago you started booking a call with me. If you are not sure about it, that is okay.', 'You do not need slides, a perfect offer or a big plan. Come as you are, and tell me the truth about your business.', 'If I am not the right person to help you, I will tell you that too.'],
    button: 'See open times',
  },
  {
    subject: 'Can I ask you something?',
    preview: 'One short reply is enough.',
    body: ['What stopped you from picking a time?', 'Maybe you are busy. Maybe you did not find a time that works. Maybe you have a question first.', 'Reply to this email with one line. I would like to know, and I will try to help.', 'And if you are ready now, your answers are still saved.'],
    button: 'Finish my booking',
  },
  {
    subject: 'My last reminder about your call',
    preview: 'No pressure. The link is here if you want it.',
    body: ['This is my last reminder about your free call. I do not want to fill your inbox.', 'If now is not the right time, that is fine. I wish you and your business well.', 'If you still want the call and your 16-page audit, you can pick a time here.'],
    button: 'Pick my call time',
    after: ['Thank you for telling me about your business.'],
  },
]

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function reminderEmail(step: number, v: ReminderVars): { subject: string; html: string; text: string } {
  const s = STEPS[step - 1]
  if (!s) throw new Error(`no reminder ${step}`)
  const first = (v.name || '').trim().split(/\s+/)[0].slice(0, 30), hi = first ? `Hi ${first},` : 'Hi,'
  const why = 'You got this email because you filled in the form for a free call at the5thglobal.consulting.'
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
