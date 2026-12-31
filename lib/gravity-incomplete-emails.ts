/* The five "finish your booking" emails. Relative timing only: no dates, clock times or time zones. */
export interface ReminderVars { name?: string | null; link: string; unsubscribe: string; address?: string | null }

const STEPS: { subject: string; preview: string; body: string[]; button: string; after?: string[] }[] = [
  {
    subject: 'You are one step from your free call',
    preview: 'Your answers are saved. It takes about a minute to finish.',
    body: ['You started the form for a free call with Indrodip, then life happened. Your answers are saved. It takes about a minute to finish.', 'If you still want your own coaching business next to your job, pick up where you left off.'],
    button: 'Choose My Time',
    after: ['PS: No card. No obligation to buy. You get a written 16-page plan after the call.'],
  },
  {
    subject: 'Too many ideas, no offer?',
    preview: 'You do not have to choose alone.',
    body: ['Most new coaches are not missing talent. They have five ideas, so they have none.', 'On the call you tell Indrodip everything. He helps you choose one niche, one offer and one price. Then you can stop turning it over in your head at night.'],
    button: 'Help Me Choose My Offer',
  },
  {
    subject: 'What will they say at work?',
    preview: 'You can start quietly.',
    body: ['For many people, strangers are not the scary part. It is the colleague on LinkedIn, the sister, the in-laws at dinner.', 'You do not have to announce anything to begin. Your first weeks can be a clear offer and a few honest conversations. We can plan that together.'],
    button: 'Build It Quietly First',
  },
  {
    subject: 'Before you buy another course',
    preview: 'One hour about your niche, your offer and your price.',
    body: ['If you already paid for programs and still ask, "But what do I sell?", another course is rarely the answer.', 'Give it one free hour with a person who looks at your skills, your week and your idea. You keep the written plan, whatever you decide.'],
    button: 'Book My Free Offer Call',
  },
  {
    subject: 'Should I close your application?',
    preview: 'This is the last reminder.',
    body: ['This is the last reminder. If now is not the time, no hard feelings. You can ignore this email and we will close it quietly.', 'If you still want something of your own next to your job, choose your time and let us find your offer.'],
    button: 'Keep My Application Open',
    after: ['No more reminders after this one.'],
  },
]

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function reminderEmail(step: number, v: ReminderVars): { subject: string; html: string; text: string } {
  const s = STEPS[step - 1]
  if (!s) throw new Error(`no reminder ${step}`)
  const first = (v.name || '').trim().split(/\s+/)[0].slice(0, 30), hi = first ? `Hi ${first},` : 'Hi,'
  const why = 'You got this email because you applied for a free call at the5thglobal.consulting.'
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
