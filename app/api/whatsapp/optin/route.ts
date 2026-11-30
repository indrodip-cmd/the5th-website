import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { isValidEmail } from '@/lib/validation'
import { getSupabaseAdmin } from '@/lib/supabase'
import { upsertContact, addTag, removeTag, logActivity } from '@/lib/crm'
import { normalizePhone } from '@/lib/whatsapp'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Records explicit WhatsApp consent. Call it only when the person ticked the
   consent checkbox. Stores the number, the opt-in tag and an audit trail
   (time, source page, IP) on the CRM timeline. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = await limit(`waoptin:ip:${ip}`, 12, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many attempts. Please wait a moment.' }, { status: 429 })
  const b = await req.json().catch(() => ({}))
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const phone = normalizePhone(typeof b?.phone === 'string' ? b.phone : '')
  if (b?.consent !== true) return NextResponse.json({ error: 'Consent is required.' }, { status: 400 })
  if (!isValidEmail(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 })
  if (phone.length < 10 || phone.length > 15) return NextResponse.json({ error: 'Please enter a valid WhatsApp number with country code.' }, { status: 400 })
  const source = typeof b?.source === 'string' ? b.source.slice(0, 80) : 'site'

  await upsertContact(email, { phone: `+${phone}`, whatsapp: `+${phone}`, source })
  const { data: c } = await getSupabaseAdmin().from('crm_contacts').select('id').eq('email', email).maybeSingle()
  if (!c) return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 })
  await addTag(c.id as string, 'wa-optin'); await removeTag(c.id as string, 'wa-optout')
  await logActivity(email, 'whatsapp', 'Opted in to WhatsApp messages', `source: ${source}, ip: ${ip}, at: ${new Date().toISOString()}`)
  return NextResponse.json({ ok: true })
}
