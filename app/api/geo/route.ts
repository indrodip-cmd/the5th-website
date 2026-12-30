import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH', 'NO'])

/* Suggests a region from the edge's country header. The visitor still confirms it. */
export async function GET(req: NextRequest) {
  const c = (req.headers.get('x-vercel-ip-country') || '').toUpperCase()
  const region = c === 'US' ? 'us' : c === 'IN' ? 'in' : c === 'AU' ? 'au' : c === 'NZ' ? 'nz' : EU.has(c) ? 'eu' : c ? 'gl' : null
  return NextResponse.json({ region, country: /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : null }, { headers: { 'Cache-Control': 'private, no-store' } })
}
