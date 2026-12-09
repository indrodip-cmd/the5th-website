import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { sanitizeName } from '@/lib/validation'
import { resultFromCode } from '@/lib/sales-gap/engine'
import { buildSalesGapPdf } from '@/lib/sales-gap/pdf'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* Instant PDF download, rebuilt from the answer code. No account, no wait. */
export async function GET(req: NextRequest) {
  const rl = await limit(`sgpdf:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many downloads. Please wait a few minutes.' }, { status: 429 })
  const sp = req.nextUrl.searchParams
  const result = resultFromCode(sp.get('c'))
  if (!result) return NextResponse.json({ error: 'Invalid report link.' }, { status: 400 })
  const name = sanitizeName(sp.get('n'))
  const first = name.split(' ')[0]
  const pdf = await buildSalesGapPdf({ name, result })
  const file = `${first || 'Your'}-Sales-Gap-Report.pdf`.replace(/[^a-zA-Z0-9 ._-]/g, '')
  return new NextResponse(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file}"`, 'Cache-Control': 'no-store' } })
}
