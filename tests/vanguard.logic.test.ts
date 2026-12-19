import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePatch, dashboard, personWarnings, findDuplicates, filterPeople, validateImport, weekRange, inQueue, nightlyReport, reportMarkdown, type Person } from '../lib/vanguard/logic.ts'

const base = (o: Partial<Person> = {}): Person => ({
  id: o.id || 'id' + Math.random(), name: 'Person', handle: null, pool: null, platform: null,
  seen_status: 'no', seen_at: null, reply_status: 'none', reply_at: null, reply_summary: null, category: null,
  next_action: null, followup_date: null, followup_status: 'none', call_status: 'none', call_at: null, call_outcome: null,
  sale_status: 'none', sale_at: null, sale_value: null, notes: null, excluded: false, excluded_reason: null, excluded_at: null,
  archived: false, archived_at: null, source: 'manual', updated_by: 'manual:x', created_at: '2026-01-05T10:00:00Z', updated_at: '2026-01-05T10:00:00Z',
  ...o,
} as Person)

test('validatePatch rejects bad enums, categories and values', () => {
  assert.equal(validatePatch({ name: 'A', category: 'Z' }, { requireName: true }).ok, false)
  assert.equal(validatePatch({ name: 'A', seen_status: 'maybe' }, { requireName: true }).ok, false)
  assert.equal(validatePatch({ name: 'A', sale_value: -5 }, { requireName: true }).ok, false)
  assert.equal(validatePatch({ name: 'A', seen_at: 'tomorrow' }, { requireName: true }).ok, false)
  assert.equal(validatePatch({}, { requireName: true }).ok, false)
  assert.equal(validatePatch({ name: 'A', category: 'C', seen_status: 'yes', seen_at: '2026-01-05' }, { requireName: true }).ok, true)
})

test('validatePatch ignores non-editable fields', () => {
  const r = validatePatch({ name: 'A', id: 'x', created_at: 'y', updated_by: 'z' }, { requireName: true })
  assert.deepEqual(Object.keys(r.value), ['name'])
})

test('weekRange is Monday to Sunday', () => {
  assert.deepEqual(weekRange('2026-01-07'), { from: '2026-01-05', to: '2026-01-11' })
})

test('excluded and archived people are out of queues', () => {
  assert.equal(inQueue(base({ excluded: true })), false)
  assert.equal(inQueue(base({ archived: true })), false)
  const d = dashboard([base({ followup_status: 'pending', followup_date: '2026-01-06', excluded: true, excluded_reason: 'asked to stop' })], { today: '2026-01-07', range: 'day' })
  assert.equal(d.queues.today.length, 0)
})

test('dashboard counts, overdue and conversion', () => {
  const ps = [
    base({ id: 'a', name: 'A', seen_status: 'yes', seen_at: '2026-01-07', reply_status: 'replied', reply_at: '2026-01-07', followup_status: 'pending', followup_date: '2026-01-07' }),
    base({ id: 'b', name: 'B', followup_status: 'pending', followup_date: '2026-01-02', next_action: 'x' }),
    base({ id: 'c', name: 'C', call_status: 'completed', call_at: '2026-01-07T09:00', sale_status: 'won', sale_at: '2026-01-07', sale_value: 100 }),
  ]
  const d = dashboard(ps, { today: '2026-01-07', range: 'day' })
  assert.equal(d.counts.seen, 1); assert.equal(d.counts.replies, 1)
  assert.equal(d.counts.followups_overdue, 1); assert.equal(d.counts.sales, 1); assert.equal(d.counts.sales_value, 100)
  assert.equal(d.queues.today.length, 2)
})

test('warnings: all documented conditions', () => {
  const t = '2026-01-20'
  const codes = (p: Person) => personWarnings(p, t).map((w) => w.code)
  assert.ok(codes(base({ followup_status: 'pending', followup_date: '2026-01-10', next_action: 'x' })).includes('overdue_followup'))
  assert.ok(codes(base({ seen_status: 'yes', seen_at: '2026-01-01' })).includes('stale_seen_no_reply'))
  assert.ok(codes(base({ reply_status: 'replied', reply_at: '2026-01-19' })).includes('reply_no_followup'))
  assert.ok(codes(base({ call_status: 'booked' })).includes('call_missing_detail'))
  assert.ok(codes(base({ sale_status: 'won' })).includes('sale_missing_detail'))
  assert.ok(codes(base({ seen_status: 'yes', seen_at: t })).includes('missing_followup'))
  assert.ok(codes(base({ seen_status: 'yes', seen_at: t })).includes('missing_next_action'))
})

test('excluded people flagged when still carrying a pending follow-up', () => {
  const ps = [base({ excluded: true, followup_status: 'pending', followup_date: '2026-01-19' })]
  const d = dashboard(ps, { today: '2026-01-20', range: 'week' })
  assert.ok(d.warnings.some((w) => w.code === 'excluded_in_queue'))
})

test('duplicates by handle+platform and by name', () => {
  const ps = [base({ id: '1', name: 'Jane Roe', handle: '@Jane', platform: 'IG' }), base({ id: '2', name: 'Other', handle: 'jane', platform: 'ig' }), base({ id: '3', name: 'Jane Roe' })]
  const m = findDuplicates(ps)
  assert.ok(m.get('1')!.includes('2')); assert.ok(m.get('1')!.includes('3'))
})

test('filterPeople search, archive and sort', () => {
  const ps = [base({ id: '1', name: 'Zed' }), base({ id: '2', name: 'Amy', archived: true }), base({ id: '3', name: 'Bob', notes: 'zebra' })]
  assert.equal(filterPeople(ps, { q: 'zebra' }, '2026-01-01').length, 1)
  assert.equal(filterPeople(ps, {}, '2026-01-01').length, 2)
  assert.equal(filterPeople(ps, { archived: 'only' }, '2026-01-01').length, 1)
  assert.deepEqual(filterPeople(ps, { sort: 'name_asc' }, '2026-01-01').map((p) => p.name), ['Bob', 'Zed'])
})

test('validateImport enforces limits and shape', () => {
  assert.equal(validateImport('x').ok, false)
  assert.equal(validateImport(new Array(501).fill({ match: { name: 'a' }, set: { name: 'a' } })).ok, false)
  assert.equal(validateImport([{ set: { seen_status: 'yes' } }]).ok, false)
  assert.equal(validateImport([{ match: { name: 'A' }, set: { seen_status: 'yes' } }]).ok, true)
  assert.equal(validateImport([{ match: { name: 'A' }, set: { category: 'Q' } }]).ok, false)
})

test('nightly report renders markdown with no data', () => {
  const md = reportMarkdown(nightlyReport([], [], '2026-01-07'))
  assert.ok(md.length > 20)
})
