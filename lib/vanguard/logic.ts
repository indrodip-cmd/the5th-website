/* Operation Vanguard CRM: pure logic (validation, diffs, warnings, dashboard).
   No imports, no I/O, so it is unit-testable and safe to reuse server side. */

export const SOURCES = ['manual', 'muse', 'duet'] as const
export type Source = (typeof SOURCES)[number]

export const SEEN_STATUS = ['no', 'yes'] as const
export const REPLY_STATUS = ['none', 'replied', 'no_reply'] as const
export const FOLLOWUP_STATUS = ['none', 'pending', 'done'] as const
export const CALL_STATUS = ['none', 'booked', 'completed', 'no_show', 'cancelled'] as const
export const SALE_STATUS = ['none', 'pending', 'won', 'lost'] as const
export const CATEGORY_KEYS = ['A', 'B', 'C', 'D', 'E'] as const

export interface Person {
  id: string
  name: string
  handle: string | null
  pool: string | null
  platform: string | null
  seen_status: string
  seen_at: string | null
  reply_status: string
  reply_at: string | null
  reply_summary: string | null
  category: string | null
  next_action: string | null
  followup_date: string | null
  followup_status: string
  call_status: string
  call_at: string | null
  call_outcome: string | null
  sale_status: string
  sale_at: string | null
  sale_value: number | null
  notes: string | null
  excluded: boolean
  excluded_reason: string | null
  excluded_at: string | null
  archived: boolean
  archived_at: string | null
  source: string
  updated_by: string | null
  created_at: string
  updated_at: string
}

/* Editable fields (whitelist). Anything else in a payload is ignored. */
export const EDITABLE = [
  'name', 'handle', 'pool', 'platform', 'seen_status', 'seen_at', 'reply_status', 'reply_at', 'reply_summary',
  'category', 'next_action', 'followup_date', 'followup_status', 'call_status', 'call_at', 'call_outcome',
  'sale_status', 'sale_at', 'sale_value', 'notes', 'excluded', 'excluded_reason', 'archived',
] as const
export type EditableKey = (typeof EDITABLE)[number]

const TEXT_MAX: Record<string, number> = {
  name: 160, handle: 200, pool: 80, platform: 60, reply_summary: 2000, next_action: 500, call_outcome: 1000,
  notes: 8000, excluded_reason: 500,
}
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/

function isDate(v: string) {
  if (!DATE_RE.test(v)) return false
  const d = new Date(v + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}
function cleanText(v: unknown, max: number): string | null {
  if (v === null || v === undefined) return null
  const s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim()
  return s ? s.slice(0, max) : null
}

export interface ValidationResult { ok: boolean; value: Partial<Record<EditableKey, unknown>>; errors: string[] }

/* Validate a partial payload. Unknown keys dropped. enums/dates/numbers checked. */
export function validatePatch(input: unknown, opts: { requireName?: boolean } = {}): ValidationResult {
  const errors: string[] = []
  const out: Partial<Record<EditableKey, unknown>> = {}
  const b = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const enumCheck = (k: EditableKey, list: readonly string[]) => {
    if (!(k in b)) return
    const v = String(b[k] ?? '').trim().toLowerCase()
    if (!list.includes(v)) errors.push(`${k} must be one of: ${list.join(', ')}`)
    else out[k] = v
  }
  for (const k of ['name', 'handle', 'pool', 'platform', 'reply_summary', 'next_action', 'call_outcome', 'notes', 'excluded_reason'] as const) {
    if (k in b) out[k] = cleanText(b[k], TEXT_MAX[k])
  }
  if (opts.requireName && !out.name) errors.push('name is required')
  if ('name' in b && !out.name) errors.push('name cannot be empty')
  enumCheck('seen_status', SEEN_STATUS)
  enumCheck('reply_status', REPLY_STATUS)
  enumCheck('followup_status', FOLLOWUP_STATUS)
  enumCheck('call_status', CALL_STATUS)
  enumCheck('sale_status', SALE_STATUS)
  for (const k of ['seen_at', 'reply_at', 'followup_date', 'sale_at'] as const) {
    if (!(k in b)) continue
    const v = b[k]
    if (v === null || v === '' || v === undefined) out[k] = null
    else if (typeof v === 'string' && isDate(v.slice(0, 10)) && v.length === 10) out[k] = v
    else errors.push(`${k} must be a date (YYYY-MM-DD)`)
  }
  if ('call_at' in b) {
    const v = b.call_at
    if (v === null || v === '' || v === undefined) out.call_at = null
    else if (typeof v === 'string' && DATETIME_RE.test(v) && !Number.isNaN(new Date(v).getTime())) out.call_at = v
    else errors.push('call_at must be a date or date-time')
  }
  if ('category' in b) {
    const v = b.category
    if (v === null || v === '' || v === undefined) out.category = null
    else if (typeof v === 'string' && (CATEGORY_KEYS as readonly string[]).includes(v.trim().toUpperCase())) out.category = v.trim().toUpperCase()
    else errors.push('category must be one of A, B, C, D, E')
  }
  if ('sale_value' in b) {
    const v = b.sale_value
    if (v === null || v === '' || v === undefined) out.sale_value = null
    else {
      const n = typeof v === 'number' ? v : Number(String(v).replace(/[, $]/g, ''))
      if (Number.isFinite(n) && n >= 0 && n < 1e9) out.sale_value = Math.round(n * 100) / 100
      else errors.push('sale_value must be a non-negative number')
    }
  }
  for (const k of ['excluded', 'archived'] as const) {
    if (k in b) {
      if (typeof b[k] === 'boolean') out[k] = b[k]
      else errors.push(`${k} must be true or false`)
    }
  }
  return { ok: errors.length === 0, value: out, errors }
}

/* Field-by-field diff of the editable fields. */
export function diffPerson(before: Partial<Person> | null, patch: Partial<Record<EditableKey, unknown>>): Record<string, [unknown, unknown]> {
  const out: Record<string, [unknown, unknown]> = {}
  for (const k of Object.keys(patch) as EditableKey[]) {
    const a = before ? (before as Record<string, unknown>)[k] ?? null : null
    const b = patch[k] ?? null
    if (String(a) !== String(b)) out[k] = [a, b]
  }
  return out
}

/* ── Dates (UTC calendar days; the UI sends the viewer's date) ── */
export function todayISO(now = new Date()): string { return now.toISOString().slice(0, 10) }
export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10)
}
/* Week = Monday..Sunday containing `iso`. */
export function weekRange(iso: string): { from: string; to: string } {
  const d = new Date(iso + 'T00:00:00Z'); const dow = (d.getUTCDay() + 6) % 7
  const from = addDays(iso, -dow); return { from, to: addDays(from, 6) }
}
const day = (v: string | null | undefined) => (v ? v.slice(0, 10) : null)
const inRange = (v: string | null | undefined, from: string, to: string) => { const d = day(v); return !!d && d >= from && d <= to }

/* ── Warnings ── */
export type WarningCode =
  | 'excluded_in_queue' | 'duplicate' | 'missing_next_action' | 'missing_followup' | 'overdue_followup'
  | 'stale_seen_no_reply' | 'reply_no_followup' | 'call_missing_detail' | 'sale_missing_detail'
export interface Warning { code: WarningCode; person_id: string; message: string }
export const STALE_DAYS = 3

function normKey(s: string | null | undefined) { return (s || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9]+/g, '') }

export function inQueue(p: Person): boolean {
  return !p.archived && !p.excluded
}

/* Duplicate groups: same normalised handle (+platform when both set) or same normalised name. */
export function findDuplicates(people: Person[]): Map<string, string[]> {
  const byKey = new Map<string, string[]>()
  for (const p of people) {
    if (p.archived) continue
    const keys: string[] = []
    const h = normKey(p.handle); if (h) keys.push(`h:${h}:${normKey(p.platform)}`)
    const n = normKey(p.name); if (n.length >= 3) keys.push(`n:${n}`)
    for (const k of keys) byKey.set(k, [...(byKey.get(k) || []), p.id])
  }
  const dup = new Map<string, string[]>()
  for (const ids of byKey.values()) if (ids.length > 1) for (const id of ids) dup.set(id, [...new Set([...(dup.get(id) || []), ...ids.filter((x) => x !== id)])])
  return dup
}

export function personWarnings(p: Person, today: string, dupIds: string[] = []): Warning[] {
  const w: Warning[] = []
  const add = (code: WarningCode, message: string) => w.push({ code, person_id: p.id, message })
  if (p.archived) return w
  if (dupIds.length) add('duplicate', `Possible duplicate of ${dupIds.length} other record${dupIds.length > 1 ? 's' : ''}.`)
  if (p.excluded) return w // excluded people are out of the action logic
  if (!p.next_action) add('missing_next_action', 'No next action set.')
  if (p.followup_status !== 'done' && !p.followup_date && p.seen_status === 'yes') add('missing_followup', 'No follow-up date set.')
  if (p.followup_status === 'pending' && p.followup_date && p.followup_date < today) add('overdue_followup', `Follow-up overdue since ${p.followup_date}.`)
  if (p.seen_status === 'yes' && p.reply_status === 'none' && p.seen_at && addDays(p.seen_at.slice(0, 10), STALE_DAYS) < today && p.sale_status !== 'won') add('stale_seen_no_reply', `Seen ${p.seen_at.slice(0, 10)} with no reply for over ${STALE_DAYS} days.`)
  if (p.reply_status === 'replied' && p.followup_status === 'none' && !p.followup_date && p.call_status === 'none' && p.sale_status !== 'won') add('reply_no_followup', 'Replied but no follow-up scheduled.')
  if ((p.call_status === 'booked' && !p.call_at) || (p.call_status === 'completed' && (!p.call_at || !p.call_outcome))) add('call_missing_detail', p.call_status === 'booked' ? 'Call booked without a date/time.' : 'Call completed without a date or outcome.')
  if (p.sale_status === 'won' && (!p.sale_at || p.sale_value === null)) add('sale_missing_detail', 'Sale marked won without a date or value.')
  return w
}

/* Excluded people sitting in an action state (due follow-up, booked call, pending sale) are flagged separately for visibility. */
export function excludedInQueueWarnings(people: Person[], today: string): Warning[] {
  const out: Warning[] = []
  for (const p of people) {
    if (p.archived || !p.excluded) continue
    const live = (p.followup_status === 'pending' && p.followup_date && p.followup_date <= today) || p.call_status === 'booked' || p.sale_status === 'pending'
    if (live) out.push({ code: 'excluded_in_queue', person_id: p.id, message: `Excluded${p.excluded_reason ? ` (${p.excluded_reason})` : ''} but still has live follow-up/call/sale state. Held out of queues.` })
  }
  return out
}

export function allWarnings(people: Person[], today: string): Warning[] {
  const dups = findDuplicates(people)
  const out: Warning[] = []
  for (const p of people) out.push(...personWarnings(p, today, dups.get(p.id) || []))
  out.push(...excludedInQueueWarnings(people, today))
  return out
}

/* ── Dashboard ── */
export interface Counts { new_people: number; seen: number; replies: number; followups_due: number; followups_overdue: number; calls_booked: number; calls_completed: number; sales: number; sales_value: number }
export interface Breakdown { key: string; people: number; seen: number; replies: number; calls: number; sales: number }

export function dashboard(people: Person[], opts: { today: string; range: 'day' | 'week' }) {
  const { today } = opts
  const { from, to } = opts.range === 'week' ? weekRange(today) : { from: today, to: today }
  const live = people.filter((p) => !p.archived)
  const queue = live.filter(inQueue)
  const counts: Counts = {
    new_people: live.filter((p) => inRange(p.created_at, from, to)).length,
    seen: live.filter((p) => p.seen_status === 'yes' && inRange(p.seen_at, from, to)).length,
    replies: live.filter((p) => p.reply_status === 'replied' && inRange(p.reply_at, from, to)).length,
    followups_due: queue.filter((p) => p.followup_status === 'pending' && p.followup_date && p.followup_date >= from && p.followup_date <= to).length,
    followups_overdue: queue.filter((p) => p.followup_status === 'pending' && p.followup_date && p.followup_date < today).length,
    calls_booked: queue.filter((p) => p.call_status === 'booked' && inRange(p.call_at, from, to)).length,
    calls_completed: live.filter((p) => p.call_status === 'completed' && inRange(p.call_at, from, to)).length,
    sales: live.filter((p) => p.sale_status === 'won' && inRange(p.sale_at, from, to)).length,
    sales_value: live.filter((p) => p.sale_status === 'won' && inRange(p.sale_at, from, to)).reduce((s, p) => s + (p.sale_value || 0), 0),
  }
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null)
  const everSeen = live.filter((p) => p.seen_status === 'yes').length
  const everReplied = live.filter((p) => p.reply_status === 'replied').length
  const everCalled = live.filter((p) => p.call_status === 'completed').length
  const everWon = live.filter((p) => p.sale_status === 'won').length
  const conversion = {
    note: 'All-time, non-archived people. Rates are null when the denominator is 0.',
    seen_to_reply_pct: pct(everReplied, everSeen),
    reply_to_call_pct: pct(everCalled, everReplied),
    call_to_sale_pct: pct(everWon, everCalled),
    overall_pct: pct(everWon, live.length),
    totals: { people: live.length, seen: everSeen, replied: everReplied, calls_completed: everCalled, won: everWon },
  }
  const breakdown = (get: (p: Person) => string | null | undefined): Breakdown[] => {
    const m = new Map<string, Breakdown>()
    for (const p of live) {
      const k = get(p) || '(none)'
      const b = m.get(k) || { key: k, people: 0, seen: 0, replies: 0, calls: 0, sales: 0 }
      b.people++; if (p.seen_status === 'yes') b.seen++; if (p.reply_status === 'replied') b.replies++
      if (p.call_status === 'completed') b.calls++; if (p.sale_status === 'won') b.sales++
      m.set(k, b)
    }
    return [...m.values()].sort((a, b) => b.people - a.people || a.key.localeCompare(b.key))
  }
  const sortDue = (a: Person, b: Person) => (a.followup_date || '9999').localeCompare(b.followup_date || '9999')
  const queues = {
    today: queue.filter((p) => p.followup_status === 'pending' && p.followup_date && p.followup_date <= today).sort(sortDue).map((p) => p.id),
    this_week: queue.filter((p) => p.followup_status === 'pending' && p.followup_date && p.followup_date > today && p.followup_date <= weekRange(today).to).sort(sortDue).map((p) => p.id),
    upcoming_calls: queue.filter((p) => p.call_status === 'booked').sort((a, b) => (a.call_at || '9999').localeCompare(b.call_at || '9999')).map((p) => p.id),
  }
  return {
    range: opts.range, from, to, today, counts, conversion, queues,
    by_pool: breakdown((p) => p.pool), by_platform: breakdown((p) => p.platform), by_category: breakdown((p) => p.category),
    excluded_count: live.filter((p) => p.excluded).length,
    warnings: allWarnings(people, today),
  }
}

/* ── Filtering / sorting for the list ── */
export interface ListFilter { q?: string; pool?: string; platform?: string; category?: string; status?: string; archived?: 'only' | 'include' | 'hide'; excluded?: 'only' | 'hide' | 'include'; sort?: string }
export function filterPeople(people: Person[], f: ListFilter, today: string): Person[] {
  const q = (f.q || '').trim().toLowerCase()
  let out = people.filter((p) => {
    if ((f.archived || 'hide') === 'hide' && p.archived) return false
    if (f.archived === 'only' && !p.archived) return false
    if ((f.excluded || 'include') === 'hide' && p.excluded) return false
    if (f.excluded === 'only' && !p.excluded) return false
    if (f.pool && p.pool !== f.pool) return false
    if (f.platform && p.platform !== f.platform) return false
    if (f.category && (f.category === '(none)' ? p.category : p.category !== f.category)) return false
    if (q && ![p.name, p.handle, p.notes, p.next_action, p.reply_summary].some((v) => (v || '').toLowerCase().includes(q))) return false
    switch (f.status) {
      case 'seen': if (p.seen_status !== 'yes') return false; break
      case 'unseen': if (p.seen_status === 'yes') return false; break
      case 'replied': if (p.reply_status !== 'replied') return false; break
      case 'followup_due': if (!(p.followup_status === 'pending' && p.followup_date && p.followup_date <= today)) return false; break
      case 'call_booked': if (p.call_status !== 'booked') return false; break
      case 'won': if (p.sale_status !== 'won') return false; break
    }
    return true
  })
  const key = f.sort || 'updated_desc'
  const cmp: Record<string, (a: Person, b: Person) => number> = {
    updated_desc: (a, b) => b.updated_at.localeCompare(a.updated_at),
    created_desc: (a, b) => b.created_at.localeCompare(a.created_at),
    name_asc: (a, b) => a.name.localeCompare(b.name),
    followup_asc: (a, b) => (a.followup_date || '9999').localeCompare(b.followup_date || '9999'),
  }
  out = out.sort(cmp[key] || cmp.updated_desc)
  return out
}

/* ── Safe import/update format ──
   Each row: { match: { id? | handle+platform? | name? }, set: {...editable fields} , source }
   Import never deletes. Archive/exclude only when set explicitly. */
export interface ImportRow { match?: { id?: string; handle?: string; platform?: string; name?: string }; set?: unknown }
export function validateImport(rows: unknown): { ok: boolean; rows: Array<{ row: ImportRow; set: Partial<Record<EditableKey, unknown>> }>; errors: string[] } {
  const errors: string[] = []
  if (!Array.isArray(rows)) return { ok: false, rows: [], errors: ['Body must be { rows: [...] }.'] }
  if (rows.length === 0) return { ok: false, rows: [], errors: ['No rows.'] }
  if (rows.length > 500) return { ok: false, rows: [], errors: ['Maximum 500 rows per import.'] }
  const out: Array<{ row: ImportRow; set: Partial<Record<EditableKey, unknown>> }> = []
  rows.forEach((r, i) => {
    const row = (r && typeof r === 'object' ? r : {}) as ImportRow
    const v = validatePatch(row.set, {})
    if (!v.ok) { errors.push(`Row ${i + 1}: ${v.errors.join('; ')}`); return }
    const m = row.match || {}
    if (!m.id && !m.handle && !m.name) { errors.push(`Row ${i + 1}: match needs id, handle or name.`); return }
    out.push({ row, set: v.value })
  })
  return { ok: errors.length === 0, rows: out, errors }
}

/* ── Nightly report (data for the Muse/Duet -> Indrodip report) ── */
export interface ReportEvent { person_id: string; at: string; actor: string; source: string; action: string; changes: Record<string, [unknown, unknown]> | null }
export function nightlyReport(people: Person[], events: ReportEvent[], today: string) {
  const live = people.filter((p) => !p.archived)
  const byId = new Map(people.map((p) => [p.id, p]))
  const label = (id: string) => byId.get(id)?.name || 'Unknown'
  const d = dashboard(people, { today, range: 'day' })
  const w = dashboard(people, { today, range: 'week' })
  const queue = live.filter(inQueue)
  const warnings = d.warnings
  const warnByCode: Record<string, number> = {}
  for (const x of warnings) warnByCode[x.code] = (warnByCode[x.code] || 0) + 1
  const changes = { total: events.length, by_source: {} as Record<string, number>, by_action: {} as Record<string, number> }
  for (const e of events) { changes.by_source[e.source] = (changes.by_source[e.source] || 0) + 1; changes.by_action[e.action] = (changes.by_action[e.action] || 0) + 1 }
  return {
    date: today,
    changes,
    today_counts: d.counts,
    week_counts: w.counts,
    due_today: d.queues.today.filter((id) => (byId.get(id)?.followup_date || '') === today).map(label),
    overdue: queue.filter((p) => p.followup_status === 'pending' && p.followup_date && p.followup_date < today).map((p) => `${p.name} (since ${p.followup_date})`),
    calls: queue.filter((p) => p.call_status === 'booked').map((p) => `${p.name} (${p.call_at || 'no date'})`),
    sales: live.filter((p) => p.sale_status === 'won' && p.sale_at && p.sale_at >= weekRange(today).from).map((p) => `${p.name} (${p.sale_at}${p.sale_value !== null ? `, ${p.sale_value}` : ', value missing'})`),
    warnings_by_code: warnByCode,
    warnings: warnings.slice(0, 50).map((x) => `${label(x.person_id)}: ${x.message}`),
  }
}

export function reportMarkdown(r: ReturnType<typeof nightlyReport>): string {
  const L = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join('\n') : '- none')
  const c = r.today_counts
  return [
    `# Vanguard CRM nightly report, ${r.date}`,
    '',
    `## Changes (last 24h): ${r.changes.total}`,
    Object.entries(r.changes.by_source).map(([k, v]) => `- ${k}: ${v}`).join('\n') || '- none',
    '',
    `## Today: new ${c.new_people}, seen ${c.seen}, replies ${c.replies}, calls completed ${c.calls_completed}, sales ${c.sales}`,
    '',
    '## Follow-ups due today', L(r.due_today),
    '',
    '## Overdue', L(r.overdue),
    '',
    '## Calls booked', L(r.calls),
    '',
    '## Sales this week', L(r.sales),
    '',
    '## Warnings', L(r.warnings),
  ].join('\n')
}
