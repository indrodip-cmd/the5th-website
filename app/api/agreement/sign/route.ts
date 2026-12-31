import { NextRequest, NextResponse, after } from 'next/server'
import { Resend } from 'resend'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeName, sanitizeText } from '@/lib/validation'
import { upsertContact, logActivity } from '@/lib/crm'
import { getSupabaseAdmin } from '@/lib/supabase'
import { FROM, REPLY_TO } from '@/lib/event-campaign'
import { CURRENCIES } from '@/lib/agreement/report'
import { COUNTRIES, INSTALMENT_OPTIONS, PROGRAMS, REGIONS, termsHash, ticksFor, versionFor, TITLE, isProgram } from '@/lib/agreement/terms'
import { guideline, fmtMoney } from '@/lib/agreement/money'
import { buildAgreementPdf } from '@/lib/agreement/pdf'
import { pdfUrl, reportUrl } from '@/lib/agreement/token'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req)
    const rl = await limit(`agsign:ip:${ip}`, 8, 600)
    if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 })
    const b = await req.json().catch(() => ({}))
    if (typeof b?.website === 'string' && b.website.trim()) return NextResponse.json({ ok: true })

    const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
    const name = sanitizeName(b?.name)
    if (!isValidEmail(email) || !name) return NextResponse.json({ error: 'Enter your full name and a valid email.' }, { status: 400 })
    const prog: unknown = b?.program
    if (!isProgram(prog)) return NextResponse.json({ error: 'Please choose your programme first.' }, { status: 400 })
    const program = prog
    const VERSION = versionFor(program)
    const addr = {
      address_line1: sanitizeText(b?.address?.line1, 120), address_line2: sanitizeText(b?.address?.line2, 120),
      city: sanitizeText(b?.address?.city, 80), state: sanitizeText(b?.address?.state, 80),
      postal_code: sanitizeText(b?.address?.postal, 20), country: sanitizeText(b?.address?.country, 80),
    }
    if (!addr.address_line1 || !addr.city || !addr.postal_code) return NextResponse.json({ error: 'Please enter your full address: street, city and postal code.' }, { status: 400 })
    const feeAmount = Number(b?.fee?.amount)
    const feeCurrency = CURRENCIES.includes(b?.fee?.currency) ? b.fee.currency : null
    const feeStatus = b?.fee?.status === 'paid' ? 'paid' : b?.fee?.status === 'will_pay' ? 'will_pay' : b?.fee?.status === 'installments' ? 'installments' : null
    const instalments = feeStatus === 'installments' ? Number(b?.fee?.months) : null
    const feeDays = feeStatus === 'will_pay' ? Number(b?.fee?.days) : null
    if (!Number.isFinite(feeAmount) || feeAmount <= 0 || feeAmount > 100_000_000 || !feeCurrency || !feeStatus || (feeStatus === 'will_pay' && !(Number.isInteger(feeDays) && (feeDays as number) >= 1 && (feeDays as number) <= 365)) || (feeStatus === 'installments' && !INSTALMENT_OPTIONS.includes(instalments as 3 | 6 | 12))) return NextResponse.json({ error: 'Enter the amount of your Programme fee, the currency, and whether you have paid or will pay (and in how many days).' }, { status: 400 })
    const incCur = Number(b?.income?.current), incTarget = Number(b?.income?.target)
    const incCoach = b?.income?.coach === '' || b?.income?.coach == null ? 0 : Number(b.income.coach)
    const LIM = 1_000_000_000
    if (![incCur, incTarget, incCoach].every((n) => Number.isFinite(n) && n >= 0 && n <= LIM) || incTarget <= 0) return NextResponse.json({ error: 'Enter what you earn per month now (0 is fine) and the monthly income you want to reach.' }, { status: 400 })
    const gl = guideline(incCur, feeCurrency, incCoach)
    if (incTarget > gl.max) return NextResponse.json({ error: `Your income goal is above the realistic guideline of ${fmtMoney(gl.high, feeCurrency, 0)} per month. Lower it, or enter the higher figure your coach suggested.` }, { status: 400 })
    const region = REGIONS.find((r) => r === b?.region)
    if (!region) return NextResponse.json({ error: 'Please choose your country or continent.' }, { status: 400 })
    if (!COUNTRIES[region].includes(addr.country)) return NextResponse.json({ error: 'Please choose your country from the list.' }, { status: 400 })
    if (b?.version !== VERSION) return NextResponse.json({ error: 'This agreement was updated. Please reload the page and read it again.' }, { status: 409 })
    const ticks: string[] = Array.isArray(b?.ticks) ? b.ticks.filter((t: unknown) => typeof t === 'string') : []
    if (!ticksFor(program).every((t) => ticks.includes(t.id))) return NextResponse.json({ error: 'Please tick every box.' }, { status: 400 })

    const type = b?.signatureType === 'drawn' ? 'drawn' : 'typed'
    const typed = sanitizeName(b?.signatureText)
    if (!typed || norm(typed) !== norm(name)) return NextResponse.json({ error: 'Your signature name must match your full name exactly.' }, { status: 400 })
    const rawPng: string = type === 'drawn' && typeof b?.signaturePng === 'string' ? b.signaturePng : ''
    if (type === 'drawn' && (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(rawPng) || rawPng.length > 250_000 || rawPng.length < 800)) return NextResponse.json({ error: 'Please draw your signature in the box.' }, { status: 400 })
    const png: string | null = type === 'drawn' ? rawPng : null

    const signedAt = new Date()
    const { data, error } = await getSupabaseAdmin().from('agreements').insert({
      name, email, region, ...addr, fee_amount: feeAmount, fee_currency: feeCurrency, fee_status: feeStatus, fee_days: feeDays, fee_installments: instalments, income_current: incCur, income_target: incTarget, income_coach: incCoach || null, program, terms_version: VERSION, terms_hash: termsHash(program), ticks, signature_type: type, signature_text: typed,
      signature_png: png, ip, user_agent: (req.headers.get('user-agent') || '').slice(0, 300), signed_at: signedAt.toISOString(),
    }).select('id').single()
    if (error || !data) { console.error('agreement insert failed', error); return NextResponse.json({ error: 'Could not save your signature. Please try again.' }, { status: 500 }) }
    const id = data.id as string

    after(async () => {
      try {
        await upsertContact(email, { name, source: 'agreement', tags: ['agreement-signed', `program-${program}`, `region-${region.toLowerCase().replace(/\s+/g, '-')}`] })
        await logActivity(email, 'agreement', 'Signed the Programme Participation Agreement', `${PROGRAMS[program].name}. Version ${VERSION}, ${type} signature, region ${region}. Fee ${fmtMoney(feeAmount, feeCurrency)}, income now ${fmtMoney(incCur, feeCurrency, 0)} per month, goal ${fmtMoney(incTarget, feeCurrency, 0)} per month, ${feeStatus === 'paid' ? 'paid' : feeStatus === 'installments' ? `${instalments} monthly instalments` : `to pay within ${feeDays} days`}. Agreement ${id}.`)
      } catch (e) { console.error('agreement: CRM mirror failed', e) }
      try {
        if (!process.env.RESEND_API_KEY) return
        const first = name.split(' ')[0]
        const pdf = await buildAgreementPdf({ id, program, version: VERSION, name, email, region, address: addr, fee: { amount: feeAmount, currency: feeCurrency, status: feeStatus, days: feeDays, instalments }, signedAt, ticks, signatureType: type, signatureText: typed, signaturePng: png, ip, income: { current: incCur, target: incTarget, coach: incCoach || null, currency: feeCurrency } })
        const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://the5thglobal.consulting').replace(/\/$/, '')
        const link = `${base}${pdfUrl(id)}`, rlink = `${base}${reportUrl(id)}`
        const st = 'margin:0 0 14px;font-size:16px;line-height:1.6;color:#222'
        await new Resend(process.env.RESEND_API_KEY).emails.send({
          from: FROM, to: email, replyTo: REPLY_TO, subject: `CONFIDENTIAL: Your signed ${PROGRAMS[program].name} ${TITLE}`, headers: { Sensitivity: 'Private', 'X-Priority': '1' },
          html: `<!doctype html><html><body style="margin:0;padding:16px;font-family:Arial,Helvetica,sans-serif;color:#222"><div style="max-width:560px"><p style="margin:0 0 18px;padding:10px 14px;border:1px solid #A8892F;background:#FBF8F1;font-size:13px;font-weight:bold;letter-spacing:.04em;color:#231029">CONFIDENTIAL. FOR YOUR EYES ONLY.</p><p style="${st}">Hi ${first.replace(/[<>&"]/g, '')},</p><p style="${st}">Thank you for signing. Your signed copy is attached, and you can download it again any time <a href="${link}" style="color:#1a55c4">here</a>.</p><p style="${st}">Each month, report your revenue and evidence <a href="${rlink}" style="color:#1a55c4">on your revenue report page</a>. Keep this email so you can find the link.</p><p style="${st}">If you have a question about anything in it, just reply to this email.</p><p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#777">This email and its attachment are confidential and meant only for the person named above. They contain your signed agreement and personal details. Do not forward or share them. If you received this by mistake, please delete it and tell us by replying.</p><p style="${st}">Indrodip<br><span style="font-size:13px;color:#777">The5th Global Consulting</span></p></div></body></html>`,
          text: `CONFIDENTIAL. FOR YOUR EYES ONLY.\n\nHi ${first},\n\nThank you for signing. Your signed copy is attached. Download it again: ${link}\n\nMonthly revenue report: ${rlink}\n\nIndrodip\n\nThis email and its attachment are confidential and meant only for you. Do not forward or share them. If you received this by mistake, delete it and tell us.`,
          attachments: [{ filename: 'The5th-Participation-Agreement.pdf', content: pdf }],
        })
      } catch (e) { console.error('agreement: email failed', e) }
    })

    return NextResponse.json({ ok: true, id, pdf: pdfUrl(id), report: reportUrl(id) })
  } catch (e) {
    console.error('agreement sign: unhandled', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
