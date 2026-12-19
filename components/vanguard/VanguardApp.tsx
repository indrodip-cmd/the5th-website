'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'

type P = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
interface Cfg { categories: Record<string, string>; pools: string[]; platforms: string[] }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
async function api(path: string, init?: RequestInit) {
  const r = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) }, cache: 'no-store' })
  const d = await r.json().catch(() => ({}))
  if (r.status === 401 || r.status === 403) location.reload()
  if (!r.ok) throw new Error(d.error || 'Request failed')
  return d
}
const WARN: Record<string, string> = {
  excluded_in_queue: 'Excluded but active', duplicate: 'Possible duplicate', missing_next_action: 'No next action', missing_followup: 'No follow-up date',
  overdue_followup: 'Follow-up overdue', stale_seen_no_reply: 'Seen, no reply (stale)', reply_no_followup: 'Reply, no follow-up', call_missing_detail: 'Call detail missing', sale_missing_detail: 'Sale detail missing',
}
const FIELDS = {
  seen_status: ['no', 'yes'], reply_status: ['none', 'replied', 'no_reply'], followup_status: ['none', 'pending', 'done'],
  call_status: ['none', 'booked', 'completed', 'no_show', 'cancelled'], sale_status: ['none', 'pending', 'won', 'lost'],
}

export default function VanguardApp() {
  const [tab, setTab] = useState<'dash' | 'people' | 'import' | 'settings'>('dash')
  const [cfg, setCfg] = useState<Cfg>({ categories: { A: '', B: '', C: '', D: '', E: '' }, pools: [], platforms: [] })
  const [edit, setEdit] = useState<string | 'new' | null>(null)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((t) => t + 1), [])
  useEffect(() => { api('/api/vanguard/config').then((d) => setCfg(d.config)).catch(() => {}) }, [tick])
  const catLabel = (k: string) => (k && cfg.categories[k] ? `${k}: ${cfg.categories[k]}` : k ? `${k}` : '(none)')
  const logout = async () => { try { await fetch('/api/admin/logout', { method: 'POST' }) } catch {} location.reload() }
  return (
    <div className="vg">
      <style>{CSS}</style>
      <header className="vg-top">
        <h1>Operation Vanguard</h1>
        <nav aria-label="Sections">
          {([['dash', 'Dashboard'], ['people', 'People'], ['import', 'Import'], ['settings', 'Settings']] as const).map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>
        <button className="ghost" onClick={logout}>Sign out</button>
      </header>
      <main className="vg-main">
        {tab === 'dash' && <Dash key={tick} onOpen={setEdit} />}
        {tab === 'people' && <People key={tick} cfg={cfg} catLabel={catLabel} onOpen={setEdit} />}
        {tab === 'import' && <Import onDone={reload} />}
        {tab === 'settings' && <Settings cfg={cfg} onSaved={(c) => setCfg(c)} />}
      </main>
      {edit && <Editor id={edit} cfg={cfg} catLabel={catLabel} onClose={() => setEdit(null)} onSaved={() => { reload() }} />}
    </div>
  )
}

function Stat({ l, v, sub }: { l: string; v: string | number; sub?: string }) { return <div className="stat"><div className="n">{v}</div><div className="l">{l}</div>{sub && <div className="s">{sub}</div>}</div> }

function Dash({ onOpen }: { onOpen: (id: string) => void }) {
  const [range, setRange] = useState<'day' | 'week'>('day')
  const [d, setD] = useState<P | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { setD(null); api(`/api/vanguard/dashboard?range=${range}&today=${today()}`).then(setD).catch((e) => setErr(e.message)) }, [range])
  if (err) return <p className="err" role="alert">{err}</p>
  if (!d) return <p>Loading</p>
  const c = d.counts; const cv = d.conversion
  const pct = (x: number | null) => (x === null ? 'n/a' : `${x}%`)
  const Q = ({ title, rows }: { title: string; rows: P[] }) => (
    <section className="card"><h2>{title}</h2>{rows.length === 0 ? <p className="empty">Nothing here.</p> : <ul className="q">{rows.map((r) => <li key={r.id}><button className="link" onClick={() => onOpen(r.id)}>{r.name}</button><span>{r.followup_date || (r.call_at ? String(r.call_at).slice(0, 16).replace('T', ' ') : '')}</span><em>{r.next_action || 'no next action'}</em></li>)}</ul>}</section>
  )
  const B = ({ title, rows }: { title: string; rows: P[] }) => (
    <section className="card"><h2>{title}</h2>{rows.length === 0 ? <p className="empty">No data yet.</p> : <div className="tw"><table><thead><tr><th>Group</th><th>People</th><th>Seen</th><th>Replies</th><th>Calls</th><th>Sales</th></tr></thead><tbody>{rows.map((r) => <tr key={r.key}><td>{r.key}</td><td>{r.people}</td><td>{r.seen}</td><td>{r.replies}</td><td>{r.calls}</td><td>{r.sales}</td></tr>)}</tbody></table></div>}</section>
  )
  return (
    <>
      <div className="bar"><div role="group" aria-label="Range"><button className={range === 'day' ? 'on' : ''} onClick={() => setRange('day')}>Today</button><button className={range === 'week' ? 'on' : ''} onClick={() => setRange('week')}>This week</button></div><span className="muted">{d.from}{d.from !== d.to ? ` to ${d.to}` : ''}</span></div>
      <div className="stats">
        <Stat l="New people" v={c.new_people} /><Stat l="Seen" v={c.seen} /><Stat l="Replies" v={c.replies} />
        <Stat l="Follow-ups due" v={c.followups_due} /><Stat l="Overdue" v={c.followups_overdue} /><Stat l="Calls booked" v={c.calls_booked} />
        <Stat l="Calls completed" v={c.calls_completed} /><Stat l="Sales" v={c.sales} sub={c.sales_value ? `value ${c.sales_value}` : undefined} />
      </div>
      <section className="card"><h2>Conversion (all time)</h2><p className="muted">{cv.totals.people} people, {cv.totals.seen} seen, {cv.totals.replied} replied, {cv.totals.calls_completed} calls completed, {cv.totals.won} won.</p><div className="stats small"><Stat l="Seen to reply" v={pct(cv.seen_to_reply_pct)} /><Stat l="Reply to call" v={pct(cv.reply_to_call_pct)} /><Stat l="Call to sale" v={pct(cv.call_to_sale_pct)} /><Stat l="Overall" v={pct(cv.overall_pct)} /></div></section>
      <div className="grid2"><Q title="Today's queue (due and overdue)" rows={d.queues.today} /><Q title="Rest of this week" rows={d.queues.this_week} /></div>
      <Q title="Upcoming calls" rows={d.queues.upcoming_calls} />
      <section className="card"><h2>Warnings ({d.warnings.length})</h2>{d.warnings.length === 0 ? <p className="empty">No warnings.</p> : <ul className="q">{d.warnings.slice(0, 80).map((w: P, i: number) => <li key={i}><button className="link" onClick={() => onOpen(w.person_id)}>{w.name}</button><span className="tag warn">{WARN[w.code] || w.code}</span><em>{w.message}</em></li>)}</ul>}</section>
      <div className="grid3"><B title="By pool" rows={d.by_pool} /><B title="By platform" rows={d.by_platform} /><B title="By problem A to E" rows={d.by_category} /></div>
      <p className="muted">{d.excluded_count} excluded people are held out of all queues.</p>
    </>
  )
}

function People({ cfg, catLabel, onOpen }: { cfg: Cfg; catLabel: (k: string) => string; onOpen: (id: string | 'new') => void }) {
  const [rows, setRows] = useState<P[] | null>(null)
  const [total, setTotal] = useState(0)
  const [f, setF] = useState({ q: '', pool: '', platform: '', category: '', status: '', sort: 'updated_desc', archived: 'hide', excluded: 'include' })
  const [err, setErr] = useState('')
  useEffect(() => {
    const t = setTimeout(() => {
      const sp = new URLSearchParams({ ...f, today: today() }); for (const [k, v] of [...sp]) if (!v) sp.delete(k)
      api(`/api/vanguard/people?${sp}`).then((d) => { setRows(d.people); setTotal(d.total) }).catch((e) => setErr(e.message))
    }, 200)
    return () => clearTimeout(t)
  }, [f])
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const pools = useMemo(() => [...new Set([...(cfg.pools || []), ...(rows || []).map((r) => r.pool).filter(Boolean)])], [cfg, rows])
  const plats = useMemo(() => [...new Set([...(cfg.platforms || []), ...(rows || []).map((r) => r.platform).filter(Boolean)])], [cfg, rows])
  return (
    <>
      <div className="bar"><h2 style={{ margin: 0 }}>People</h2><button className="primary" onClick={() => onOpen('new')}>Add person</button></div>
      <div className="filters">
        <label>Search<input type="search" value={f.q} onChange={set('q')} placeholder="Name, handle, notes" /></label>
        <label>Pool<select value={f.pool} onChange={set('pool')}><option value="">All</option>{pools.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Platform<select value={f.platform} onChange={set('platform')}><option value="">All</option>{plats.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Problem<select value={f.category} onChange={set('category')}><option value="">All</option>{['A', 'B', 'C', 'D', 'E'].map((k) => <option key={k} value={k}>{catLabel(k)}</option>)}<option value="(none)">(none)</option></select></label>
        <label>Status<select value={f.status} onChange={set('status')}><option value="">Any</option><option value="unseen">Not seen</option><option value="seen">Seen</option><option value="replied">Replied</option><option value="followup_due">Follow-up due</option><option value="call_booked">Call booked</option><option value="won">Won</option></select></label>
        <label>Sort<select value={f.sort} onChange={set('sort')}><option value="updated_desc">Recently updated</option><option value="created_desc">Newest</option><option value="name_asc">Name</option><option value="followup_asc">Follow-up date</option></select></label>
        <label>Archived<select value={f.archived} onChange={set('archived')}><option value="hide">Hide</option><option value="include">Include</option><option value="only">Only archived</option></select></label>
        <label>Excluded<select value={f.excluded} onChange={set('excluded')}><option value="include">Include</option><option value="hide">Hide</option><option value="only">Only excluded</option></select></label>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {rows === null ? <p>Loading</p> : rows.length === 0 ? <p className="empty">{total === 0 ? 'No people yet. Add the first person, or use Import.' : 'No people match these filters.'}</p> : (
        <div className="tw"><table><thead><tr><th>Name</th><th>Pool</th><th>Platform</th><th>Seen</th><th>Reply</th><th>Problem</th><th>Follow-up</th><th>Call</th><th>Sale</th><th>Flags</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className={r.archived ? 'arch' : r.excluded ? 'excl' : ''}>
              <td><button className="link" onClick={() => onOpen(r.id)}>{r.name}</button><div className="muted">{r.handle}</div></td>
              <td>{r.pool}</td><td>{r.platform}</td><td>{r.seen_status === 'yes' ? r.seen_at || 'yes' : '-'}</td><td>{r.reply_status === 'none' ? '-' : `${r.reply_status}${r.reply_at ? ' ' + r.reply_at : ''}`}</td>
              <td>{r.category || '-'}</td><td>{r.followup_status === 'pending' ? r.followup_date || 'pending' : r.followup_status === 'done' ? 'done' : '-'}</td>
              <td>{r.call_status === 'none' ? '-' : r.call_status}</td><td>{r.sale_status === 'none' ? '-' : `${r.sale_status}${r.sale_value !== null ? ' ' + r.sale_value : ''}`}</td>
              <td>{r.archived && <span className="tag">archived</span>}{r.excluded && <span className="tag">excluded</span>}{(r.warnings || []).map((w: string) => <span key={w} className="tag warn" title={WARN[w]}>{WARN[w] || w}</span>)}</td>
            </tr>))}</tbody></table></div>
      )}
    </>
  )
}

function Editor({ id, cfg, catLabel, onClose, onSaved }: { id: string; cfg: Cfg; catLabel: (k: string) => string; onClose: () => void; onSaved: () => void }) {
  const isNew = id === 'new'
  const [p, setP] = useState<P>({ seen_status: 'no', reply_status: 'none', followup_status: 'none', call_status: 'none', sale_status: 'none', excluded: false, archived: false })
  const [events, setEvents] = useState<P[]>([])
  const [warns, setWarns] = useState<P[]>([])
  const [dups, setDups] = useState<P[]>([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (!isNew) api(`/api/vanguard/people/${id}`).then((d) => { setP(d.person); setEvents(d.events); setWarns(d.warnings); setDups(d.duplicates) }).catch((e) => setErr(e.message)) }, [id, isNew])
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [onClose])
  const v = (k: string) => (p[k] === null || p[k] === undefined ? '' : String(p[k]))
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value })
  const save = async (extra: P = {}) => {
    setBusy(true); setErr('')
    try {
      const body: P = {}
      for (const k of ['name', 'handle', 'pool', 'platform', 'seen_status', 'seen_at', 'reply_status', 'reply_at', 'reply_summary', 'category', 'next_action', 'followup_date', 'followup_status', 'call_status', 'call_at', 'call_outcome', 'sale_status', 'sale_at', 'sale_value', 'notes', 'excluded', 'excluded_reason']) body[k] = p[k] === '' ? null : p[k]
      if (body.call_at) body.call_at = String(body.call_at).slice(0, 16)
      Object.assign(body, extra, { source: 'manual' })
      await api(isNew ? '/api/vanguard/people' : `/api/vanguard/people/${id}`, { method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(body) })
      onSaved(); onClose()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const L = ({ k, label, type = 'text', list }: { k: string; label: string; type?: string; list?: string }) => <label>{label}<input type={type} value={type === 'datetime-local' ? v(k).slice(0, 16) : v(k)} onChange={set(k)} list={list} /></label>
  const S = ({ k, label, opts }: { k: keyof typeof FIELDS; label: string; opts?: string[] }) => <label>{label}<select value={v(k)} onChange={set(k)}>{(opts || FIELDS[k]).map((o) => <option key={o}>{o}</option>)}</select></label>
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ed-h" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="bar"><h2 id="ed-h" style={{ margin: 0 }}>{isNew ? 'Add person' : p.name || 'Person'}</h2><button className="ghost" onClick={onClose} aria-label="Close">Close</button></div>
        {warns.length > 0 && <ul className="warns">{warns.map((w, i) => <li key={i}><span className="tag warn">{WARN[w.code]}</span> {w.message}</li>)}</ul>}
        {dups.length > 0 && <p className="muted">Possible duplicates: {dups.map((d) => `${d.name}${d.handle ? ' (' + d.handle + ')' : ''}`).join(', ')}</p>}
        <form onSubmit={(e) => { e.preventDefault(); save() }} className="form">
          <datalist id="pl">{cfg.pools.map((x) => <option key={x} value={x} />)}</datalist><datalist id="pf">{cfg.platforms.map((x) => <option key={x} value={x} />)}</datalist>
          <fieldset><legend>Who</legend>
            <label>Name *<input required value={v('name')} onChange={set('name')} /></label>{L({ k: 'handle', label: 'Contact handle' })}{L({ k: 'pool', label: 'Pool', list: 'pl' })}{L({ k: 'platform', label: 'Platform', list: 'pf' })}
            <label>Problem category<select value={v('category')} onChange={set('category')}><option value="">(none)</option>{['A', 'B', 'C', 'D', 'E'].map((k) => <option key={k} value={k}>{catLabel(k)}</option>)}</select></label>
          </fieldset>
          <fieldset><legend>Outreach</legend>
            {S({ k: 'seen_status', label: 'Seen' })}{L({ k: 'seen_at', label: 'Seen date', type: 'date' })}
            {S({ k: 'reply_status', label: 'Reply' })}{L({ k: 'reply_at', label: 'Reply date', type: 'date' })}
            <label className="wide">Reply summary<textarea rows={2} value={v('reply_summary')} onChange={set('reply_summary')} /></label>
          </fieldset>
          <fieldset><legend>Next steps</legend>
            <label className="wide">Next action<input value={v('next_action')} onChange={set('next_action')} /></label>
            {S({ k: 'followup_status', label: 'Follow-up status' })}{L({ k: 'followup_date', label: 'Follow-up date', type: 'date' })}
          </fieldset>
          <fieldset><legend>Call and sale</legend>
            {S({ k: 'call_status', label: 'Call' })}{L({ k: 'call_at', label: 'Call date and time', type: 'datetime-local' })}
            <label className="wide">Call outcome<textarea rows={2} value={v('call_outcome')} onChange={set('call_outcome')} /></label>
            {S({ k: 'sale_status', label: 'Sale' })}{L({ k: 'sale_at', label: 'Sale date', type: 'date' })}{L({ k: 'sale_value', label: 'Sale value', type: 'number' })}
          </fieldset>
          <fieldset><legend>Notes and exclusion</legend>
            <label className="wide">Notes<textarea rows={3} value={v('notes')} onChange={set('notes')} /></label>
            <label className="chk"><input type="checkbox" checked={!!p.excluded} onChange={(e) => setP({ ...p, excluded: e.target.checked })} /> Excluded (removed from action queues)</label>
            {p.excluded && <label className="wide">Exclusion reason<input value={v('excluded_reason')} onChange={set('excluded_reason')} /></label>}
            {!isNew && p.excluded_at && <p className="muted">Excluded on {String(p.excluded_at).slice(0, 10)}</p>}
          </fieldset>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="actions"><button className="primary" disabled={busy}>{busy ? 'Saving' : 'Save'}</button>
            {!isNew && (p.archived ? <button type="button" className="ghost" disabled={busy} onClick={() => save({ archived: false })}>Restore</button> : <button type="button" className="ghost" disabled={busy} onClick={() => save({ archived: true })}>Archive</button>)}</div>
        </form>
        {!isNew && <section><h3>Record</h3><p className="muted">Source {p.source}. Created {String(p.created_at || '').slice(0, 16).replace('T', ' ')}. Updated {String(p.updated_at || '').slice(0, 16).replace('T', ' ')} by {p.updated_by}.</p>
          <h3>Activity history</h3>{events.length === 0 ? <p className="empty">No history yet.</p> : <ul className="hist">{events.map((e) => <li key={e.id}><strong>{e.action}</strong> <span className="muted">{String(e.at).slice(0, 16).replace('T', ' ')} by {e.source}:{e.actor}</span>{e.changes && <div>{Object.entries(e.changes as Record<string, [unknown, unknown]>).map(([k, [a, b]]) => <div key={k} className="chg">{k}: {a === null || a === '' ? 'empty' : String(a)} to {b === null || b === '' ? 'empty' : String(b)}</div>)}</div>}</li>)}</ul>}</section>}
      </div>
    </div>
  )
}

const SAMPLE = `{
  "source": "muse",
  "dry_run": true,
  "rows": [
    { "match": { "handle": "@example", "platform": "Instagram" },
      "set": { "seen_status": "yes", "seen_at": "2026-01-01", "next_action": "Send follow-up" } }
  ]
}`
function Import({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState('')
  const [source, setSource] = useState('manual')
  const [out, setOut] = useState<P | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (dry: boolean) => {
    setErr(''); setBusy(true)
    try {
      const parsed = JSON.parse(text || '{}')
      const rows = Array.isArray(parsed) ? parsed : parsed.rows
      const d = await api('/api/vanguard/import', { method: 'POST', body: JSON.stringify({ rows, source, dry_run: dry }) })
      setOut(d); if (!dry) onDone()
    } catch (e) { setErr(e instanceof SyntaxError ? 'Invalid JSON.' : (e as Error).message) } finally { setBusy(false) }
  }
  return (
    <>
      <h2>Import or update</h2>
      <p className="muted">Paste the JSON update from Muse or Duet. Preview first; nothing is written until you apply. Import never deletes. See docs/vanguard-crm-runbook.md for the format.</p>
      <label className="blk">Source of this update<select value={source} onChange={(e) => setSource(e.target.value)}><option value="manual">manual</option><option value="muse">muse</option><option value="duet">duet</option></select></label>
      <label className="blk">Update JSON<textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} spellCheck={false} style={{ fontFamily: 'monospace' }} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="actions"><button className="ghost" disabled={busy || !text} onClick={() => run(true)}>Preview (no changes)</button><button className="primary" disabled={busy || !text || !out || !out.dry_run} onClick={() => run(false)}>Apply previewed update</button></div>
      {out && <section className="card"><h3>{out.dry_run ? 'Preview' : 'Applied'}: {out.counts.create} create, {out.counts.update} update, {out.counts.skip} skipped</h3><ul className="hist">{out.result.map((r: P) => <li key={r.index}>Row {r.index}: <strong>{r.action}</strong> {r.reason || ''}{r.changes && Object.entries(r.changes).map(([k, [a, b]]: any) => <div key={k} className="chg">{k}: {String(a ?? 'empty')} to {String(b ?? 'empty')}</div>)}</li>)}</ul></section>}
    </>
  )
}

function Settings({ cfg, onSaved }: { cfg: Cfg; onSaved: (c: Cfg) => void }) {
  const [c, setC] = useState(cfg); const [msg, setMsg] = useState('')
  useEffect(() => setC(cfg), [cfg])
  const save = async () => { setMsg(''); try { const d = await api('/api/vanguard/config', { method: 'PUT', body: JSON.stringify(c) }); onSaved(d.config); setMsg('Saved.') } catch (e) { setMsg((e as Error).message) } }
  return (
    <>
      <h2>Settings</h2>
      <section className="card"><h3>Problem categories A to E</h3><p className="muted">Name each category. Meanings are yours to define; none are preset.</p>
        <div className="form">{['A', 'B', 'C', 'D', 'E'].map((k) => <label key={k}>{k}<input value={c.categories[k] || ''} onChange={(e) => setC({ ...c, categories: { ...c.categories, [k]: e.target.value } })} maxLength={80} /></label>)}</div></section>
      <section className="card"><h3>Pools and platforms (suggestions)</h3><div className="form">
        <label className="wide">Pools, comma separated<input value={c.pools.join(', ')} onChange={(e) => setC({ ...c, pools: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></label>
        <label className="wide">Platforms, comma separated<input value={c.platforms.join(', ')} onChange={(e) => setC({ ...c, platforms: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></label></div></section>
      <div className="actions"><button className="primary" onClick={save}>Save settings</button>{msg && <span role="status">{msg}</span>}</div>
    </>
  )
}

const CSS = `
.vg{--p9:#2E1A35;--p7:#4B2C57;--gold:#C9A84C;--line:#E6CFD6;--bg:#FFF9F3;--rose:#F7E6EA;min-height:100vh;background:var(--bg);color:var(--p9);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.vg *{box-sizing:border-box;min-width:0}
.vg-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--p9);color:#fff;padding:10px 20px}
.vg-top h1{font-size:18px;margin:0;margin-right:auto}
.vg-top nav{display:flex;gap:6px;flex-wrap:wrap}
.vg button{font:inherit;cursor:pointer;min-height:40px;border-radius:999px;border:2px solid transparent;padding:6px 16px;background:transparent;color:inherit}
.vg-top nav button{color:#E6DCEC}.vg-top nav button.on{background:var(--gold);color:var(--p9);font-weight:700}
.vg button.ghost{border-color:var(--line);color:inherit}.vg-top button.ghost{border-color:rgba(255,255,255,.35)}
.vg button.primary{background:var(--p7);color:#fff;font-weight:700}
.vg button:disabled{opacity:.5;cursor:default}
.vg button.link{min-height:0;padding:0;border:0;border-radius:0;color:var(--p7);text-decoration:underline;font-weight:600;text-align:left}
.vg :focus-visible{outline:3px solid var(--p7);outline-offset:2px}.vg-top :focus-visible{outline-color:var(--gold)}
.vg-main{max-width:1200px;margin:0 auto;padding:20px}
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.bar [role=group] button{border-color:var(--line)}.bar [role=group] button.on{background:var(--p7);color:#fff}
.muted{color:#5E4A63;font-size:14px}.empty{color:#5E4A63;font-style:italic}.err{color:#9B1C31}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px}
.stat{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px}.stat .n{font-size:28px;font-weight:700}.stat .l{font-size:13px;color:#5E4A63}.stat .s{font-size:12px}
.stats.small .n{font-size:22px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:16px}.card h2,.card h3{margin:0 0 10px;font-size:18px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
@media(max-width:900px){.grid2,.grid3{grid-template-columns:1fr}}
.q{list-style:none;margin:0;padding:0;display:grid;gap:8px}.q li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;border-bottom:1px solid var(--rose);padding-bottom:6px}.q em{grid-column:1/-1;font-size:14px;color:#5E4A63}
.tw{overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--rose);vertical-align:top}th{background:var(--rose);white-space:nowrap}
tr.arch{opacity:.55}tr.excl td:first-child{border-left:4px solid var(--gold)}
.tag{display:inline-block;font-size:12px;border-radius:999px;padding:2px 8px;background:var(--rose);margin:0 4px 4px 0}.tag.warn{background:#FCE9C8}
.filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.vg label{display:block;font-size:13px;font-weight:600}.vg label.blk{margin-bottom:12px}
.vg input,.vg select,.vg textarea{display:block;width:100%;min-height:42px;margin-top:4px;padding:8px 10px;border:2px solid var(--line);border-radius:10px;font:inherit;background:#fff;color:var(--p9)}
.vg label.chk{display:flex;gap:8px;align-items:center}.vg label.chk input{width:auto;min-height:0;margin:0}
.modal{position:fixed;inset:0;background:rgba(46,26,53,.6);display:flex;justify-content:flex-end;z-index:50}
.sheet{background:var(--bg);width:100%;max-width:760px;height:100%;overflow:auto;padding:18px}
.form{display:grid;grid-template-columns:1fr 1fr;gap:10px}.form fieldset{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:10px;border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 10px;background:#fff}
.form legend{font-weight:700;padding:0 6px}.form .wide{grid-column:1/-1}
@media(max-width:600px){.form,.form fieldset{grid-template-columns:1fr}}
.actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0}
.warns{list-style:none;padding:10px;margin:0 0 12px;background:#FFF4DC;border-radius:10px}
.hist{list-style:none;padding:0;display:grid;gap:10px}.chg{font-size:13px;color:#5E4A63}
`
