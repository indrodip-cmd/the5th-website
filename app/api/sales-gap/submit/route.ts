import { NextRequest, NextResponse, after } from 'next/server'
import { Resend } from 'resend'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeName } from '@/lib/validation'
import { upsertContact, logActivity } from '@/lib/crm'
import { isUnsubscribed, unsubscribeUrl } from '@/lib/comm/unsubscribe'
import { FROM, REPLY_TO } from '@/lib/event-campaign'
import { decode, score } from '@/lib/sales-gap/engine'
import { DIMS } from '@/lib/sales-gap/content'
import { reportEmail } from '@/lib/sales-gap/email'
import { buildSalesGapPdf } from '@/lib/sales-gap/pdf'

export const dynamic = 'force-dynamic'

/* Sales Gap Quiz lead capture. The result is computed in the browser from the answer
   code and shown instantly. This route saves the lead to the CRM and emails the PDF. */
export async function POST(req: NextRequest) {
  try {
    const rl = await limit(`sgsub:ip:${clientIp(req)}`, 12, 600)
    if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 })

    const body = await req.json().catch(() => ({}))
    if (typeof body?.website === 'string' && body.website.trim()) return NextResponse.json({ ok: true }) // honeypot
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const name = sanitizeName(body?.name)
    if (!isValidEmail(email) || !name) return NextResponse.json({ error: 'Please enter your first name and a valid email.' }, { status: 400 })
    const picks = decode(body?.code)
    if (!picks) return NextResponse.json({ error: 'Something went wrong with your answers. Please retake the quiz.' }, { status: 400 })

    const result = score(picks)
    const first = name.split(' ')[0]
    const utm = typeof body?.utm === 'string' ? body.utm.slice(0, 200) : ''

    after(async () => {
      try {
        await upsertContact(email, { name, source: 'sales-gap-quiz', tags: ['sales-gap-quiz', `sgq-leak-${result.primary}`] })
        await logActivity(email, 'lead', 'Completed the Sales Gap Quiz', `Score ${result.pct}/100 (${result.band}). Biggest leak: ${DIMS[result.primary].name}; next: ${DIMS[result.secondary].name}. Code ${result.code}.${utm ? ` Source: ${utm}.` : ''}`)
      } catch (e) { console.error('sales-gap submit: CRM mirror failed', e) }
      try {
        if (await isUnsubscribed(email)) return
        const send = await limit(`sgrep:email:${email}`, 3, 3600)
        if (!send.ok || !process.env.RESEND_API_KEY) return
        const mail = reportEmail(first, result, unsubscribeUrl(email))
        let attachments: { filename: string; content: Buffer }[] | undefined
        try { attachments = [{ filename: `${first || 'Your'}-Sales-Gap-Report.pdf`.replace(/[^a-zA-Z0-9 ._-]/g, ''), content: await buildSalesGapPdf({ name, result }) }] } catch (e) { console.error('sales-gap submit: pdf build failed (sending without it)', e) }
        await new Resend(process.env.RESEND_API_KEY).emails.send({ from: FROM, to: email, replyTo: REPLY_TO, subject: mail.subject, html: mail.html, text: mail.text, attachments })
      } catch (e) { console.error('sales-gap submit: report email failed', e) }
    })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('sales-gap submit: unhandled', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
