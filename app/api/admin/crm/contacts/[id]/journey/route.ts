import { NextRequest, NextResponse } from 'next/server'
import { adminEmail } from '@/lib/session'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

/* GET — the Lead Journey: every funnel fact for this contact in one place.
   A contact's email is the join key across systems that predate the unified
   CRM (vsl_leads holds qualification answers, deep-diagnostic answers,
   payment and booking per funnel — 10k-roadmap, quiz, workbook — in its
   typeform_payload JSONB; crm_meetings holds the actual scheduled call).
   Nothing here is synthesized: this reads the same rows the funnel code
   itself writes, so it can never show stale or invented data. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!adminEmail(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const db = getSupabaseAdmin()

  const { data: contact } = await db.from('crm_contacts').select('id,email,utm_source,utm_medium,utm_campaign,source').eq('id', id).maybeSingle()
  if (!contact?.email) return NextResponse.json({ funnels: [], meetings: [] })

  const [{ data: leads }, { data: meetings }] = await Promise.all([
    db.from('vsl_leads')
      .select('source,status,segment,utm,typeform_payload,call_booked_at,opted_in_at,city,country,created_at')
      .eq('email', String(contact.email).toLowerCase()).order('created_at', { ascending: false }),
    db.from('crm_meetings')
      .select('id,provider,title,starts_at,ends_at,status,join_url,duration_min,recording_url')
      .eq('contact_id', id).is('deleted_at', null).order('starts_at', { ascending: false }),
  ])

  // Each vsl_leads row is one funnel run (the lead may have gone through the
  // same or different funnels more than once). Flatten typeform_payload.audit
  // into a shape the UI can render generically, whatever funnel wrote it.
  const funnels = (leads || []).map((l) => {
    const audit = (l.typeform_payload as Record<string, unknown>)?.audit as Record<string, unknown> | undefined
    const payload = l.typeform_payload as Record<string, unknown>
    return {
      source: l.source, status: l.status, segment: l.segment,
      utm: l.utm, city: l.city, country: l.country,
      opted_in_at: l.opted_in_at, call_booked_at: l.call_booked_at, created_at: l.created_at,
      qualification: (audit?.qualification as Record<string, unknown>) || null,
      verdict: (audit?.verdict as string) || null,
      reject_reason: (audit?.reject_reason as string) || null,
      deep: (audit?.deep as Record<string, unknown>) || null,
      payment: (audit?.payment as Record<string, unknown>) || null,
      booking: (audit?.booking as Record<string, unknown>) || null,
      meeting_consent: (audit?.meeting_consent as Record<string, unknown>) || null,
      // Non-audit funnels (quiz, workbook) keep their own top-level answer shapes.
      answers: audit ? null : payload || null,
    }
  })

  return NextResponse.json({
    contact_utm: { source: contact.utm_source, medium: contact.utm_medium, campaign: contact.utm_campaign, lead_source: contact.source },
    funnels, meetings: meetings || [],
  })
}
