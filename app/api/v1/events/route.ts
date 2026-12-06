import { NextRequest, NextResponse } from 'next/server'
import { requireScope } from '@/lib/api-v1'
import { resolveOrCreateContact } from '@/lib/crm'
import { emitEvent } from '@/lib/events'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* POST /api/v1/events { type, email?, phone?, name?, ...data }
   The universal connector: any external software can push a fact into this
   platform without a dedicated integration being built first. If an email or
   phone is present it is resolved/merged into the CRM contact exactly like
   every other entry point (cal.com, WhatsApp, Razorpay); then the event fans
   out to the Automation Studio AND every outbound webhook subscribed to it —
   so connecting a new tool is one POST, not a bespoke webhook endpoint.
   Scope: events:write */
export async function POST(req: NextRequest) {
  const auth = await requireScope(req, 'events:write')
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({})) as Record<string, unknown>
  const type = typeof b?.type === 'string' ? b.type.trim() : ''
  if (!type) return NextResponse.json({ error: 'type is required, e.g. "lead_captured" or a custom name of your own.' }, { status: 400 })

  const email = typeof b.email === 'string' ? b.email : undefined
  const phone = typeof b.phone === 'string' ? b.phone : undefined
  let contactId: string | null = null
  if (email || phone) {
    const contact = await resolveOrCreateContact(b, { source: typeof b.source === 'string' ? b.source : 'api' })
    contactId = (contact?.id as string) || null
  }

  const { type: _t, ...data } = b
  void _t
  await emitEvent(type, { ...data, email, phone, contact_id: contactId })
  return NextResponse.json({ ok: true, contact_id: contactId }, { status: 202 })
}
