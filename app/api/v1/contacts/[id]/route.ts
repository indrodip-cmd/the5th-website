import { NextRequest, NextResponse } from 'next/server'
import { requireScope } from '@/lib/api-v1'
import { getSupabaseAdmin } from '@/lib/supabase'
import { updateContact } from '@/lib/crm'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* GET /api/v1/contacts/:id — Scope: contacts:read */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireScope(req, 'contacts:read')
  if ('error' in auth) return auth.error
  const { id } = await ctx.params
  const { data: contact } = await getSupabaseAdmin().from('crm_contacts').select('*').eq('id', id).maybeSingle()
  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ contact })
}

/* PATCH /api/v1/contacts/:id — Scope: contacts:write */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireScope(req, 'contacts:write')
  if ('error' in auth) return auth.error
  const { id } = await ctx.params
  const patch = await req.json().catch(() => ({}))
  const contact = await updateContact(id, patch, `api:${auth.key.id}`)
  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ contact })
}
