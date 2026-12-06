/* Shared auth + rate-limit guard for every /api/v1/* route. One place so
   every endpoint enforces the same contract: valid key, required scope,
   120 requests/minute per key. */
import { NextResponse } from 'next/server'
import { verifyApiKey, hasScope, type VerifiedKey } from '@/lib/api-keys'
import { limit } from '@/lib/rateLimit'

export async function requireScope(req: Request, scope: string): Promise<{ key: VerifiedKey } | { error: NextResponse }> {
  const key = await verifyApiKey(req)
  if (!key) return { error: NextResponse.json({ error: 'Invalid or missing API key. Send Authorization: Bearer <key>.' }, { status: 401 }) }
  const rl = await limit(`apikey:${key.id}`, 120, 60)
  if (!rl.ok) return { error: NextResponse.json({ error: 'Rate limit exceeded (120 requests/minute).' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }) }
  if (!hasScope(key, scope)) return { error: NextResponse.json({ error: `This key does not have the "${scope}" scope.` }, { status: 403 }) }
  return { key }
}
