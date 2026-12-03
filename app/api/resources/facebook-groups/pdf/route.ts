import { NextRequest, NextResponse } from 'next/server'
import { limit, clientIp } from '@/lib/rateLimit'
import { buildFacebookGroupsPdf } from '@/lib/facebookGroupsPdf'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/* Branded PDF download for the 106 Facebook Groups directory — same data as
   the on-page directory, rendered server-side so it always stays in sync. */
export async function GET(req: NextRequest) {
  const rl = await limit(`fbgroupspdf:ip:${clientIp(req)}`, 20, 600)
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests. Please wait a few minutes.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })

  const pdf = await buildFacebookGroupsPdf()
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="The5th-106-Facebook-Groups-Directory.pdf"',
      'Cache-Control': 'no-store',
    },
  })
}
