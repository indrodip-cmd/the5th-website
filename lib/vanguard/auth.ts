/* Operation Vanguard CRM: authorization.
   Reuses the existing admin OTP login (lib/session.ts: a5_admin HMAC cookie,
   admin_otps table, /api/admin/send-otp + /api/admin/verify-otp) and then
   narrows it to ONE person. The other admin allowlist entries do not pass.
   Fail-closed: missing SESSION_SECRET means nobody passes. */
import { verifyAdmin, sessionEnabled, ADMIN_COOKIE } from '../session'

export const OWNER_EMAIL = 'indrodip@10kroadmap.org'

export type AuthResult =
  | { ok: true; email: string }
  | { ok: false; status: 401 | 403 | 503; error: string }

export function authorizeToken(token: string | undefined | null): AuthResult {
  if (!sessionEnabled()) return { ok: false, status: 503, error: 'Not configured.' }
  if (!token) return { ok: false, status: 401, error: 'Unauthorized' }
  const email = verifyAdmin(token) // signature, expiry, role=admin, on admin allowlist
  if (!email) return { ok: false, status: 401, error: 'Unauthorized' }
  if (email.trim().toLowerCase() !== OWNER_EMAIL) return { ok: false, status: 403, error: 'Forbidden' }
  return { ok: true, email: OWNER_EMAIL }
}

export function authorizeCookieHeader(cookieHeader: string | null | undefined): AuthResult {
  const m = (cookieHeader || '').match(new RegExp(`(?:^|; )${ADMIN_COOKIE}=([^;]+)`))
  let token: string | null = null
  try { token = m ? decodeURIComponent(m[1]) : null } catch { token = null }
  return authorizeToken(token)
}
