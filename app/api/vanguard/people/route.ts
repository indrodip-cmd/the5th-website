import { requireOwner, json } from '@/lib/vanguard/guard'
import { listPeople, createPerson, asSource } from '@/lib/vanguard/store'
import { filterPeople, validatePatch, findDuplicates, personWarnings, todayISO, type ListFilter } from '@/lib/vanguard/logic'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try {
    const sp = new URL(req.url).searchParams
    const f: ListFilter = {
      q: sp.get('q') || undefined, pool: sp.get('pool') || undefined, platform: sp.get('platform') || undefined,
      category: sp.get('category') || undefined, status: sp.get('status') || undefined, sort: sp.get('sort') || undefined,
      archived: (['only', 'include', 'hide'].includes(sp.get('archived') || '') ? sp.get('archived') : 'hide') as ListFilter['archived'],
      excluded: (['only', 'hide', 'include'].includes(sp.get('excluded') || '') ? sp.get('excluded') : 'include') as ListFilter['excluded'],
    }
    const today = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('today') || '') ? sp.get('today')! : todayISO()
    const all = await listPeople()
    const dups = findDuplicates(all)
    const people = filterPeople(all, f, today).map((p) => ({ ...p, warnings: personWarnings(p, today, dups.get(p.id) || []).map((w) => w.code) }))
    return json({ people, total: all.length })
  } catch (e) { console.error('vanguard people list', e); return json({ error: 'Server error' }, 500) }
}

export async function POST(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try {
    const b = await req.json().catch(() => ({}))
    const v = validatePatch(b, { requireName: true })
    if (!v.ok) return json({ error: v.errors.join('; ') }, 400)
    const p = await createPerson(v.value, a.email, asSource(b?.source))
    return json({ person: p }, 201)
  } catch (e) { console.error('vanguard people create', e); return json({ error: 'Server error' }, 500) }
}
