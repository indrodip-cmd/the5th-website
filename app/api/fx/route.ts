import { NextResponse } from 'next/server'

/* Indicative USD exchange rates for display only. Checkout is charged in USD. */
const FALLBACK = { INR: 90, EUR: 0.93, AUD: 1.55, NZD: 1.7 }

export const revalidate = 43200

export async function GET() {
  let rates: { INR: number; EUR: number; AUD: number; NZD: number } = FALLBACK
  let live = false
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { next: { revalidate: 43200 } })
    const j = await r.json()
    const { INR, EUR, AUD, NZD } = j?.rates || {}
    if ([INR, EUR, AUD, NZD].every((n) => typeof n === 'number' && n > 0)) { rates = { INR, EUR, AUD, NZD }; live = true }
  } catch { /* use fallback */ }
  return NextResponse.json({ rates, live }, { headers: { 'Cache-Control': 'public, s-maxage=43200, stale-while-revalidate=86400' } })
}
