/* Developer API keys (3I.9) — lets external software authenticate against
   /api/v1/* instead of this being a closed, admin-cookie-only system.
   The plaintext key is shown exactly once at creation and never stored;
   only its sha256 hash is kept, same posture as a password. */
import crypto from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase'

export const SCOPES = ['contacts:read', 'contacts:write', 'opportunities:read', 'opportunities:write', 'events:write'] as const
export type Scope = typeof SCOPES[number]

function hash(key: string): string { return crypto.createHash('sha256').update(key).digest('hex') }

/* Creates a key and returns the plaintext ONCE. Store it now — it cannot be
   retrieved again (only a new one can be issued). */
export async function createApiKey(name: string, scopes: string[], actor?: string): Promise<{ id: string; key: string; prefix: string }> {
  const secret = crypto.randomBytes(24).toString('hex') // 48 hex chars
  const prefix = `t5_live_${secret.slice(0, 8)}`
  const key = `${prefix}_${secret.slice(8)}`
  const { data, error } = await getSupabaseAdmin().from('api_keys').insert({
    name, key_prefix: prefix, key_hash: hash(key),
    scopes: scopes.filter((s) => (SCOPES as readonly string[]).includes(s)),
    created_by: actor || null,
  }).select('id').single()
  if (error || !data) throw new Error(error?.message || 'Could not create API key')
  return { id: data.id as string, key, prefix }
}

export async function listApiKeys() {
  const { data } = await getSupabaseAdmin().from('api_keys').select('id,name,key_prefix,scopes,created_by,created_at,last_used_at,revoked_at').order('created_at', { ascending: false })
  return data || []
}

export async function revokeApiKey(id: string) {
  await getSupabaseAdmin().from('api_keys').update({ revoked_at: new Date().toISOString() }).eq('id', id)
}

export interface VerifiedKey { id: string; scopes: string[] }

/* Verify the Authorization: Bearer <key> header on an /api/v1/* request.
   Fire-and-forget updates last_used_at so it never slows the request down. */
export async function verifyApiKey(req: Request): Promise<VerifiedKey | null> {
  const auth = req.headers.get('authorization') || ''
  const m = auth.match(/^Bearer\s+(t5_live_\S+)$/)
  if (!m) return null
  const db = getSupabaseAdmin()
  const { data } = await db.from('api_keys').select('id,scopes,revoked_at').eq('key_hash', hash(m[1])).maybeSingle()
  if (!data || data.revoked_at) return null
  db.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', data.id as string).then(() => {}, () => {})
  return { id: data.id as string, scopes: (data.scopes as string[]) || [] }
}

export function hasScope(key: VerifiedKey, scope: string): boolean { return key.scopes.includes(scope) }
