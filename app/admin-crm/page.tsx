import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { ADMIN_COOKIE } from '@/lib/session'
import { authorizeToken } from '@/lib/vanguard/auth'
import VanguardApp from '@/components/vanguard/VanguardApp'
import VanguardGate from '@/components/vanguard/VanguardGate'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Operation Vanguard', robots: { index: false, follow: false, nocache: true, noarchive: true } }

/* Server-side gate: the CRM bundle and every data call are only reachable with
   an a5_admin session whose email is the owner. Everyone else gets a sign-in
   form (no data, no CRM code). Fail-closed when auth is not configured. */
export default async function Page() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value
  const r = authorizeToken(token)
  if (r.ok) return <VanguardApp />
  return <VanguardGate state={r.status === 403 ? 'forbidden' : r.status === 503 ? 'unconfigured' : 'signin'} />
}
