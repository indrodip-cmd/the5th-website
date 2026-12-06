import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getSecret } from '@/lib/comm/config'
import { resolveOrCreateContact, addTag, logActivity } from '@/lib/crm'
import { getDefaultPipeline, ensurePrimaryOpportunity, ensureStage, moveOpportunityToStageKey } from '@/lib/sales'
import { recordRevenueEvent } from '@/lib/revenue'
import { normalizePhone, sendTemplate } from '@/lib/whatsapp'
import { joinLink } from '@/lib/wa-reminders'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Razorpay webhook: the ₹199 India audit deposit is a hosted Payment Page
   (rzp.io), so this is the ONLY place a payment becomes a fact the CRM knows
   about. On payment.captured: resolve/create the contact, record the sale
   (LTV + revenue dashboard via lib/revenue), move their pipeline card to
   "Paid", and — if they haven't booked yet — send the WhatsApp nudge to pick
   a slot. Idempotent: recordRevenueEvent dedupes on (provider, external_id).

   Set up in Razorpay Dashboard > Account & Settings > Webhooks:
     URL:    https://the5thglobal.consulting/api/webhooks/razorpay
     Events: payment.captured
     Secret: any string you choose, saved as env var RAZORPAY_WEBHOOK_SECRET
   Without the secret set, this endpoint accepts (so Razorpay doesn't see
   failures while it's being configured) but does nothing — same pattern as
   the cal.com webhook. */

interface RzpPaymentEntity {
  id: string
  order_id?: string | null
  amount: number // paise
  currency: string
  status: string
  email?: string
  contact?: string
  method?: string
  created_at: number
  notes?: Record<string, string>
}

export async function POST(req: NextRequest) {
  const raw = await req.text()
  const secret = await getSecret('RAZORPAY_WEBHOOK_SECRET')
  const db = getSupabaseAdmin()

  if (!secret) return NextResponse.json({ ok: true, ignored: 'RAZORPAY_WEBHOOK_SECRET not set' })

  const sig = req.headers.get('x-razorpay-signature') || ''
  const want = crypto.createHmac('sha256', secret).update(raw).digest('hex')
  let validSig = false
  try { validSig = sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)) } catch { validSig = false }

  let body: { event?: string; payload?: { payment?: { entity?: RzpPaymentEntity } } } = {}
  try { body = JSON.parse(raw) } catch { /* ignore */ }

  try {
    await db.from('integration_webhooks').insert({ provider: 'razorpay', event_type: body?.event || 'unknown', status: validSig ? 'processed' : 'rejected', signature_valid: validSig, payload: body, received_at: new Date().toISOString() })
  } catch (e) { console.error('razorpay webhook log failed', e) }

  if (!validSig) return NextResponse.json({ ok: false }, { status: 401 })

  const event = body?.event || ''
  const p = body?.payload?.payment?.entity
  if (event !== 'payment.captured' || !p) return NextResponse.json({ ok: true, ignored: event || 'no payload' })

  try {
    const email = (p.email || '').trim().toLowerCase() || undefined
    const phone = p.contact ? normalizePhone(p.contact) : ''
    const name = p.notes?.name || p.notes?.Name || email?.split('@')[0] || 'there'
    const amount = Math.round((p.amount || 0) / 100 * 100) / 100 // paise -> rupees
    const product = p.notes?.product || 'India Business Audit Deposit'

    const contact = await resolveOrCreateContact({ email, phone: phone ? `+${phone}` : undefined, name }, { source: 'razorpay' })
    const contactId = (contact?.id as string) || null

    await recordRevenueEvent({
      provider: 'razorpay', external_id: p.id, type: 'sale', email,
      product, amount, currency: p.currency || 'INR',
      occurred_at: new Date(p.created_at * 1000).toISOString(),
      meta: { order_id: p.order_id || null, method: p.method || null },
    })

    if (contactId) {
      const def = await getDefaultPipeline()
      if (def) {
        const opp = await ensurePrimaryOpportunity(contactId, { name: product, source: 'razorpay' })
        const paidStage = await ensureStage(def.pipelineId, 'paid', 'Paid', { color: '#2563eb' })
        if (opp?.id && paidStage?.id) await moveOpportunityToStageKey(opp.id as string, def.pipelineId, 'paid', 'system')
      }
    }

    // Nudge to book, only if we have a usable number. Doesn't require prior
    // WhatsApp opt-in: this is a transactional reply to the payment they just
    // made, using an approved UTILITY template.
    if (phone.length >= 10 && phone.length <= 15) {
      await sendTemplate(phone, { name: 'audit_book_slot', language: 'en', params: [name, joinLink(null)] }).catch((e) => console.error('razorpay wa nudge failed', e))
      if (contactId) {
        await addTag(contactId, 'wa-optin').catch(() => null)
        if (email) await logActivity(email, 'whatsapp', 'Payment received — sent booking nudge', `₹${amount}`, { payment_id: p.id }, 'system').catch(() => null)
      }
    }

    return NextResponse.json({ ok: true, contact_id: contactId, amount })
  } catch (e) {
    console.error('razorpay webhook processing failed', e)
    return NextResponse.json({ ok: true, error: 'processing failed, logged' })
  }
}
