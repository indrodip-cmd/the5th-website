import { NextRequest, NextResponse } from 'next/server'
import { requireScope } from '@/lib/api-v1'
import { resolveOrCreateContact, listContacts } from '@/lib/crm'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* GET /api/v1/contacts?q=&limit=50 — list/search contacts. Scope: contacts:read */
export async function GET(req: NextRequest) {
  const auth = await requireScope(req, 'contacts:read')
  if ('error' in auth) return auth.error
  const sp = new URL(req.url).searchParams
  const result = await listContacts({
    q: sp.get('q') || undefined,
    page: Number(sp.get('page')) || 1,
    pageSize: Math.min(200, Number(sp.get('limit')) || 50),
  })
  return NextResponse.json(result)
}

/* POST /api/v1/contacts { email, name?, phone?, source?, tags?, ... }
   Find-or-create: an existing contact (by email) is merged, not duplicated.
   Scope: contacts:write */
export async function POST(req: NextRequest) {
  const auth = await requireScope(req, 'contacts:write')
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  if (!b?.email || typeof b.email !== 'string') return NextResponse.json({ error: 'email is required.' }, { status: 400 })
  const contact = await resolveOrCreateContact(b, { source: typeof b.source === 'string' ? b.source : 'api' })
  if (!contact) return NextResponse.json({ error: 'Could not create contact.' }, { status: 500 })
  return NextResponse.json({ contact }, { status: 201 })
}
