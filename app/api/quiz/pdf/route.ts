import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { decode, score } from '@/lib/quiz/engine'
import { buildReportPdf } from '@/lib/quiz/pdf'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/* Download the branded PDF for a report. The share code carries no personal data;
   the first name is cosmetic and comes from the query string. */
export async function GET(req: NextRequest) {
  const rl = await limit(`quizpdf:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests. Please wait a few minutes.' }, { status: 429 })
  const u = new URL(req.url)
  const answers = decode(u.searchParams.get('r') || '')
  if (!answers) return NextResponse.json({ error: 'Invalid report code.' }, { status: 400 })
  const name = (u.searchParams.get('n') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 40)
  const result = score(answers)
  const pdf = await buildReportPdf({ name: name || 'Your', result })
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Income-Blocker-Profile-${result.profileId}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
