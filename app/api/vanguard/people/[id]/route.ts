import { requireOwner, json } from '@/lib/vanguard/guard'
import { getPerson, updatePerson, listPeople, asSource } from '@/lib/vanguard/store'
import { validatePatch, findDuplicates, personWarnings, todayISO } from '@/lib/vanguard/logic'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = requireOwner(req); if (a instanceof Response) return a
  const { id } = await ctx.params
  if (!UUID.test(id)) return json({ error: 'Not found' }, 404)
  try {
    const d = await getPerson(id)
    if (!d) return json({ error: 'Not found' }, 404)
    const all = await listPeople()
    const dups = findDuplicates(all)
    const today = todayISO()
    return json({ ...d, warnings: personWarnings(d.person, today, dups.get(id) || []), duplicates: all.filter((p) => (dups.get(id) || []).includes(p.id)).map((p) => ({ id: p.id, name: p.name, handle: p.handle, platform: p.platform })) })
  } catch (e) { console.error('vanguard person get', e); return json({ error: 'Server error' }, 500) }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = requireOwner(req); if (a instanceof Response) return a
  const { id } = await ctx.params
  if (!UUID.test(id)) return json({ error: 'Not found' }, 404)
  try {
    const b = await req.json().catch(() => ({}))
    const v = validatePatch(b)
    if (!v.ok) return json({ error: v.errors.join('; ') }, 400)
    const r = await updatePerson(id, v.value, a.email, asSource(b?.source))
    if (!r) return json({ error: 'Not found' }, 404)
    return json(r)
  } catch (e) { console.error('vanguard person patch', e); return json({ error: 'Server error' }, 500) }
}
