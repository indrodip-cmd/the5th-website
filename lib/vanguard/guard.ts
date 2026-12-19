import { NextResponse } from 'next/server'
import { authorizeCookieHeader, type AuthResult } from './auth'

export const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE_HEADERS })
}

/* Call first in EVERY Vanguard handler. Returns the owner email or a ready 401/403/503 response. */
export function requireOwner(req: Request): { email: string } | NextResponse {
  const r: AuthResult = authorizeCookieHeader(req.headers.get('cookie'))
  if (!r.ok) return json({ error: r.error }, r.status)
  return { email: r.email }
}
