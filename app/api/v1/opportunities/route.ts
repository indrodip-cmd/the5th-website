import { NextRequest, NextResponse } from 'next/server'
import { requireScope } from '@/lib/api-v1'
import { getSupabaseAdmin } from '@/lib/supabase'
import { createOpportunity } from '@/lib/sales'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* GET /api/v1/opportunities?contact_id=&limit=50 — Scope: opportunities:read */
export async function GET(req: NextRequest) {
  const auth = await requireScope(req, 'opportunities:read')
  if ('error' in auth) return auth.error
  const sp = new URL(req.url).searchParams
  const limitN = Math.min(200, Number(sp.get('limit')) || 50)
  let q = getSupabaseAdmin().from('crm_opportunities')
    .select('*, contact:crm_contacts(id,name,email), stage:crm_pipeline_stages(name,key,color)')
    .is('deleted_at', null).order('updated_at', { ascending: false }).limit(limitN)
  if (sp.get('contact_id')) q = q.eq('contact_id', sp.get('contact_id'))
  const { data } = await q
  return NextResponse.json({ opportunities: data || [] })
}

/* POST /api/v1/opportunities { contact_id, name?, value?, currency?, stage_id?, ... }
   Scope: opportunities:write */
export async function POST(req: NextRequest) {
  const auth = await requireScope(req, 'opportunities:write')
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  if (!b?.contact_id || typeof b.contact_id !== 'string') return NextResponse.json({ error: 'contact_id is required.' }, { status: 400 })
  const opp = await createOpportunity(b, `api:${auth.key.id}`)
  if (!opp) return NextResponse.json({ error: 'Could not create opportunity.' }, { status: 500 })
  return NextResponse.json({ opportunity: opp }, { status: 201 })
}
