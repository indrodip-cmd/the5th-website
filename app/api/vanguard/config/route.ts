import { requireOwner, json } from '@/lib/vanguard/guard'
import { getConfig, setConfig } from '@/lib/vanguard/store'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try { return json({ config: await getConfig() }) } catch (e) { console.error('vanguard config get', e); return json({ error: 'Server error' }, 500) }
}
export async function PUT(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try { return json({ config: await setConfig(await req.json().catch(() => ({})), a.email) }) } catch (e) { console.error('vanguard config put', e); return json({ error: 'Server error' }, 500) }
}
