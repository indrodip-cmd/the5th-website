import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { verifyId } from '@/lib/agreement/token'
import { buildAgreementPdf } from '@/lib/agreement/pdf'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') || ''
  const t = req.nextUrl.searchParams.get('t') || ''
  if (!/^[0-9a-f-]{36}$/i.test(id) || !verifyId(id, t)) return new NextResponse('Not found', { status: 404 })
  const { data } = await getSupabaseAdmin().from('agreements').select('*').eq('id', id).single()
  if (!data) return new NextResponse('Not found', { status: 404 })
  const pdf = await buildAgreementPdf({ id, name: data.name, email: data.email, region: data.region, signedAt: new Date(data.signed_at), ticks: data.ticks, signatureType: data.signature_type, signatureText: data.signature_text, signaturePng: data.signature_png, ip: data.ip })
  return new NextResponse(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="The5th-Participation-Agreement.pdf"', 'Cache-Control': 'private, no-store' } })
}
