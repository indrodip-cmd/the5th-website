import { NextRequest, NextResponse, after } from 'next/server'
import { Resend } from 'resend'
import { limit, clientIp } from '@/lib/rateLimit'
import { getSupabaseAdmin } from '@/lib/supabase'
import { logActivity } from '@/lib/crm'
import { FROM, REPLY_TO } from '@/lib/event-campaign'
import { verifyId } from '@/lib/agreement/token'
import { CURRENCIES, monthOptions } from '@/lib/agreement/report'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const rl = await limit(`agrep:ip:${clientIp(req)}`, 30, 600)
    if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 })
    const b = await req.json().catch(() => ({}))
    const id = typeof b?.id === 'string' ? b.id : ''
    if (!/^[0-9a-f-]{36}$/i.test(id) || !verifyId(id, String(b?.t || ''))) return NextResponse.json({ error: 'This link is not valid.' }, { status: 403 })

    const db = getSupabaseAdmin()
    const { data: ag } = await db.from('agreements').select('id,name,email,signed_at').eq('id', id).single()
    if (!ag) return NextResponse.json({ error: 'Agreement not found.' }, { status: 404 })

    const month = String(b?.month || '')
    if (!monthOptions(new Date(ag.signed_at)).some((m) => m.value === month)) return NextResponse.json({ error: 'Choose a month from your term that has already started.' }, { status: 400 })
    const amount = Number(b?.amount)
    if (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000) return NextResponse.json({ error: 'Enter the revenue you received, as a number. Use 0 if none.' }, { status: 400 })
    const currency = CURRENCIES.includes(b?.currency) ? b.currency : null
    if (!currency) return NextResponse.json({ error: 'Choose a currency.' }, { status: 400 })
    const newClients = Number.isInteger(Number(b?.newClients)) && Number(b.newClients) >= 0 && Number(b.newClients) < 10000 ? Number(b.newClients) : null
    if (newClients === null) return NextResponse.json({ error: 'Enter the number of new clients you won this month.' }, { status: 400 })
    const links: string[] = (Array.isArray(b?.links) ? b.links : []).map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 8)
    if (links.some((l) => !/^https:\/\/[^\s]{4,500}$/.test(l))) return NextResponse.json({ error: 'Evidence links must start with https://.' }, { status: 400 })
    if (amount > 0 && links.length === 0) return NextResponse.json({ error: 'Add at least one link to evidence (invoice, bank or payment-processor statement). Revenue without evidence does not count.' }, { status: 400 })
    const note = typeof b?.note === 'string' ? b.note.trim().slice(0, 1500) : ''

    const { data: existing } = await db.from('agreement_revenue_reports').select('id,status').eq('agreement_id', id).eq('month', month).maybeSingle()
    if (existing?.status === 'verified') return NextResponse.json({ error: 'This month is already verified and cannot be changed. Reply to our email if something is wrong.' }, { status: 409 })

    const { error } = await db.from('agreement_revenue_reports').upsert({
      agreement_id: id, month, amount, currency, new_clients: newClients, evidence_links: links, note: note || null,
      status: 'submitted', admin_note: null, updated_at: new Date().toISOString(),
    }, { onConflict: 'agreement_id,month' })
    if (error) { console.error('agreement report upsert failed', error); return NextResponse.json({ error: 'Could not save your report. Please try again.' }, { status: 500 }) }

    after(async () => {
      try { await logActivity(ag.email, 'agreement', `Revenue report for ${month.slice(0, 7)}`, `${currency} ${amount}, ${newClients} new clients, ${links.length} evidence link(s). Agreement ${id}.`) } catch (e) { console.error('agreement report: CRM log failed', e) }
      try {
        if (!process.env.RESEND_API_KEY) return
        await new Resend(process.env.RESEND_API_KEY).emails.send({
          from: FROM, to: REPLY_TO, replyTo: ag.email, subject: `CONFIDENTIAL: Revenue report, ${ag.name}, ${month.slice(0, 7)}`, headers: { Sensitivity: 'Private' },
          text: `CONFIDENTIAL. Internal use only.\n\n${ag.name} (${ag.email}) reported ${currency} ${amount} for ${month.slice(0, 7)}, ${newClients} new clients.\n\nEvidence:\n${links.join('\n') || '(none)'}\n\nNote: ${note || '-'}\n\nAgreement ${id}. Status: submitted, awaiting verification.`,
        })
      } catch (e) { console.error('agreement report: notify email failed', e) }
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('agreement report: unhandled', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
