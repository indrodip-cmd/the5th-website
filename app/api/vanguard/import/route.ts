import { requireOwner, json } from '@/lib/vanguard/guard'
import { applyImport, asSource } from '@/lib/vanguard/store'
import { validateImport } from '@/lib/vanguard/logic'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/* Body: { source: 'muse'|'duet'|'manual', dry_run?: boolean (default true), rows: [{ match, set }] }.
   Dry run by default; nothing is written unless dry_run is exactly false. Never deletes. */
export async function POST(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try {
    const b = await req.json().catch(() => ({}))
    const v = validateImport(b?.rows)
    if (!v.ok) return json({ error: 'Invalid import', details: v.errors.slice(0, 50) }, 400)
    const dry = b?.dry_run !== false
    const result = await applyImport(v.rows, a.email, asSource(b?.source), dry)
    return json({ dry_run: dry, source: asSource(b?.source), result, counts: { create: result.filter((r) => r.action === 'create').length, update: result.filter((r) => r.action === 'update').length, skip: result.filter((r) => r.action === 'skip').length } })
  } catch (e) { console.error('vanguard import', e); return json({ error: 'Server error' }, 500) }
}
