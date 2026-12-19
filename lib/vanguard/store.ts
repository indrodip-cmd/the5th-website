/* Operation Vanguard CRM: persistence on the existing Supabase project
   (service-role client, server only; tables have RLS on with no policies). */
import { getSupabaseAdmin } from '@/lib/supabase'
import { diffPerson, validatePatch, type EditableKey, type Person, type Source, SOURCES } from './logic'

export interface VEvent { id: string; person_id: string; at: string; actor: string; source: string; action: string; changes: Record<string, [unknown, unknown]> | null }
export interface VConfig { categories: Record<string, string>; pools: string[]; platforms: string[] }
export const DEFAULT_CONFIG: VConfig = { categories: { A: '', B: '', C: '', D: '', E: '' }, pools: [], platforms: [] }

const db = () => getSupabaseAdmin()
export const asSource = (v: unknown): Source => ((SOURCES as readonly string[]).includes(String(v)) ? (String(v) as Source) : 'manual')

export async function listPeople(): Promise<Person[]> {
  const { data, error } = await db().from('vanguard_people').select('*').order('updated_at', { ascending: false }).limit(5000)
  if (error) throw new Error(error.message)
  return (data || []) as Person[]
}

export async function getPerson(id: string) {
  const { data, error } = await db().from('vanguard_people').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const ev = await db().from('vanguard_events').select('*').eq('person_id', id).order('at', { ascending: false }).limit(200)
  return { person: data as Person, events: (ev.data || []) as VEvent[] }
}

function stamp(patch: Partial<Record<EditableKey, unknown>>, before: Person | null) {
  const now = new Date().toISOString()
  const out: Record<string, unknown> = { ...patch }
  if ('excluded' in patch) { if (patch.excluded && !before?.excluded) out.excluded_at = now; if (!patch.excluded) { out.excluded_at = null; out.excluded_reason = patch.excluded_reason ?? null } }
  if ('archived' in patch) out.archived_at = patch.archived ? (before?.archived ? before.archived_at : now) : null
  return out
}

export async function createPerson(patch: Partial<Record<EditableKey, unknown>>, actor: string, source: Source) {
  const row = { ...stamp(patch, null), source, updated_by: `${source}:${actor}` }
  const { data, error } = await db().from('vanguard_people').insert(row).select('*').single()
  if (error) throw new Error(error.message)
  await db().from('vanguard_events').insert({ person_id: data.id, actor, source, action: 'create', changes: diffPerson(null, patch) })
  return data as Person
}

export async function updatePerson(id: string, patch: Partial<Record<EditableKey, unknown>>, actor: string, source: Source) {
  const cur = await db().from('vanguard_people').select('*').eq('id', id).maybeSingle()
  if (cur.error) throw new Error(cur.error.message)
  if (!cur.data) return null
  const before = cur.data as Person
  const changes = diffPerson(before, patch)
  if (!Object.keys(changes).length) return { person: before, changed: false }
  const row = { ...stamp(patch, before), updated_by: `${source}:${actor}`, updated_at: new Date().toISOString() }
  const { data, error } = await db().from('vanguard_people').update(row).eq('id', id).select('*').single()
  if (error) throw new Error(error.message)
  const action = 'archived' in changes ? (patch.archived ? 'archive' : 'restore') : 'update'
  await db().from('vanguard_events').insert({ person_id: id, actor, source, action, changes })
  return { person: data as Person, changed: true }
}

export async function getConfig(): Promise<VConfig> {
  const { data } = await db().from('vanguard_config').select('key,value')
  const cfg: VConfig = JSON.parse(JSON.stringify(DEFAULT_CONFIG))
  for (const r of data || []) {
    if (r.key === 'categories' && r.value && typeof r.value === 'object') cfg.categories = { ...cfg.categories, ...(r.value as Record<string, string>) }
    if (r.key === 'pools' && Array.isArray(r.value)) cfg.pools = r.value as string[]
    if (r.key === 'platforms' && Array.isArray(r.value)) cfg.platforms = r.value as string[]
  }
  return cfg
}

export async function setConfig(input: unknown, actor: string) {
  const b = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const clean = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001F]/g, '').trim().slice(0, n)
  const rows: Array<{ key: string; value: unknown }> = []
  if (b.categories && typeof b.categories === 'object') {
    const c: Record<string, string> = {}
    for (const k of ['A', 'B', 'C', 'D', 'E']) c[k] = clean((b.categories as Record<string, unknown>)[k], 80)
    rows.push({ key: 'categories', value: c })
  }
  for (const k of ['pools', 'platforms'] as const) {
    if (Array.isArray(b[k])) rows.push({ key: k, value: [...new Set((b[k] as unknown[]).map((x) => clean(x, 60)).filter(Boolean))].slice(0, 50) })
  }
  for (const r of rows) {
    const { error } = await db().from('vanguard_config').upsert({ ...r, updated_at: new Date().toISOString(), updated_by: actor }, { onConflict: 'key' })
    if (error) throw new Error(error.message)
  }
  return getConfig()
}

export async function recentEvents(sinceISO: string): Promise<VEvent[]> {
  const { data, error } = await db().from('vanguard_events').select('*').gte('at', sinceISO).order('at', { ascending: false }).limit(2000)
  if (error) throw new Error(error.message)
  return (data || []) as VEvent[]
}

/* Apply validated import rows. Never deletes. Matches by id, else handle(+platform), else exact name (case-insensitive). */
export async function applyImport(rows: Array<{ row: { match?: { id?: string; handle?: string; platform?: string; name?: string } }; set: Partial<Record<EditableKey, unknown>> }>, actor: string, source: Source, dryRun: boolean) {
  const all = await listPeople()
  const norm = (s?: string | null) => (s || '').toLowerCase().replace(/^@/, '').trim()
  const result: Array<{ index: number; action: 'create' | 'update' | 'skip'; id?: string; reason?: string; changes?: Record<string, [unknown, unknown]> }> = []
  let i = 0
  for (const { row, set } of rows) {
    i++
    const m = row.match || {}
    const hits = all.filter((p) => (m.id ? p.id === m.id : m.handle ? norm(p.handle) === norm(m.handle) && (!m.platform || norm(p.platform) === norm(m.platform)) : norm(p.name) === norm(m.name)))
    if (hits.length > 1) { result.push({ index: i, action: 'skip', reason: `Ambiguous match (${hits.length} records). Use id.` }); continue }
    if (hits.length === 1) {
      const changes = diffPerson(hits[0], set)
      if (!Object.keys(changes).length) { result.push({ index: i, action: 'skip', id: hits[0].id, reason: 'No changes.' }); continue }
      if (!dryRun) await updatePerson(hits[0].id, set, actor, source)
      result.push({ index: i, action: 'update', id: hits[0].id, changes }); continue
    }
    if (m.id) { result.push({ index: i, action: 'skip', reason: 'id not found.' }); continue }
    const create = validatePatch({ name: m.name || m.handle, handle: m.handle, platform: m.platform, ...set }, { requireName: true })
    if (!create.ok) { result.push({ index: i, action: 'skip', reason: create.errors.join('; ') }); continue }
    if (!dryRun) { const p = await createPerson(create.value, actor, source); all.push(p); result.push({ index: i, action: 'create', id: p.id }) }
    else result.push({ index: i, action: 'create' })
  }
  return result
}
