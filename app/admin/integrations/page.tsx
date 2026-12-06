'use client'
/* Integration Center — connection status, health, last sync, logs, sync now. */
import { useState } from 'react'
import { T, Card, Button, EmptyState, Drawer, Modal, Field, Input, PageHeader, useAdminFetch, adminSend, fmtDate } from '@/components/admin/ui'

type Row = Record<string, unknown>
interface Integ { provider: string; label: string; category: string; configured: boolean; has_sync: boolean; status: string; last_sync_at: string | null; last_error: string | null; enabled: boolean }

const STATUS: Record<string, { color: string; label: string }> = {
  connected: { color: '#16a34a', label: 'Connected' },
  disconnected: { color: '#9ca3af', label: 'Not connected' },
  error: { color: '#dc2626', label: 'Error' },
}
const ICON: Record<string, string> = { whop: '🟣', ai: '🤖', clarity: '🔍', ga4: '📊', gsc: '🔎', meta_ads: '📣', google_ads: '🅖', calcom: '📅', zoom: '🎥', fathom: '📝' }

export default function IntegrationCenter() {
  const { data, loading, reload } = useAdminFetch<{ integrations: Integ[]; recent: Row[] }>('/api/admin/integrations')
  const [logsFor, setLogsFor] = useState<string | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [view, setView] = useState<'integrations' | 'events' | 'developer'>('integrations')
  const integrations = data?.integrations || []
  const byCat = (c: string) => integrations.filter((i) => i.category === c)

  const sync = async (provider: string) => {
    setSyncing(provider)
    try { await adminSend('/api/admin/integrations', 'POST', { provider, action: 'sync' }); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setSyncing(null) }
  }
  const backfill = async (provider: string) => {
    setSyncing(provider)
    try { const r = await adminSend('/api/admin/integrations', 'POST', { provider, action: 'backfill' }) as { imported?: number }; alert(`Imported ${r?.imported ?? 0} historical payments. Re-run to continue if truncated.`); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setSyncing(null) }
  }
  const syncWhopEntity = async (kind: 'members' | 'products') => {
    setSyncing('whop')
    try { const r = await adminSend(`/api/admin/crm/${kind}`, 'POST') as { records?: number }; alert(`Synced ${r?.records ?? 0} ${kind}.`) }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setSyncing(null) }
  }
  const analyzeCoaching = async () => {
    setSyncing('fathom')
    try { const r = await adminSend('/api/admin/coaching', 'POST') as { analyzed?: number; remaining?: number }; alert(`Analyzed ${r?.analyzed ?? 0} calls into coaching intelligence. ${r?.remaining ? `${r.remaining} left — click again to continue.` : 'All caught up.'}`) }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setSyncing(null) }
  }

  const Section = ({ title, cat }: { title: string; cat: string }) => (
    <div style={{ marginBottom: 26 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: T.sub, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 12 }}>{title}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 14 }}>
        {byCat(cat).map((i) => {
          const st = STATUS[i.status] || STATUS.disconnected
          return (
            <Card key={i.provider} pad={18}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <span style={{ fontSize: 26 }}>{ICON[i.provider] || '🔌'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: T.ink }}>{i.label}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: st.color }} />
                    <span style={{ fontSize: 12.5, color: st.color, fontWeight: 600 }}>{st.label}</span>
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 12 }}>
                {i.last_sync_at ? `Last sync ${fmtDate(i.last_sync_at)}` : i.configured ? 'Ready — never synced' : 'Add credentials to connect'}
                {i.last_error ? <div style={{ color: T.danger, marginTop: 4 }}>{String(i.last_error).slice(0, 80)}</div> : null}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {i.has_sync && <Button variant={i.configured ? 'primary' : 'ghost'} disabled={!i.configured || syncing === i.provider} onClick={() => sync(i.provider)}>{syncing === i.provider ? 'Syncing…' : 'Sync now'}</Button>}
                {i.provider === 'whop' && i.configured && <Button variant="ghost" disabled={syncing === i.provider} onClick={() => backfill(i.provider)}>Backfill history</Button>}
                {i.provider === 'whop' && i.configured && <Button variant="ghost" disabled={syncing === i.provider} onClick={() => syncWhopEntity('members')}>Sync members</Button>}
                {i.provider === 'whop' && i.configured && <Button variant="ghost" disabled={syncing === i.provider} onClick={() => syncWhopEntity('products')}>Sync products</Button>}
                {i.provider === 'fathom' && <Button variant="ghost" disabled={syncing === i.provider} onClick={analyzeCoaching}>{syncing === 'fathom' ? 'Analyzing…' : 'Analyze calls'}</Button>}
                <Button variant="ghost" onClick={() => setLogsFor(i.provider)}>Logs</Button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )

  return (
    <>
      <PageHeader title="Integrations" subtitle="Every external system, in one place" />
      <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
        {(['integrations', 'events', 'developer'] as const).map((t) => (
          <button key={t} className="tab-btn" onClick={() => setView(t)} style={{ background: view === t ? T.green2 : '#fff', color: view === t ? '#fff' : T.sub, border: `1px solid ${view === t ? T.green2 : T.border}`, textTransform: 'capitalize' }}>{t === 'events' ? 'Event Center' : t === 'developer' ? 'Developer API' : 'Integrations'}</button>
        ))}
      </div>
      {view === 'events' ? <EventCenter /> : view === 'developer' ? <DeveloperApi /> : loading && !data ? <div className="skeleton" style={{ height: 200, borderRadius: 14 }} /> : (
        <>
          <Section title="Payments" cat="payments" />
          <Section title="Analytics" cat="analytics" />
          <Section title="Marketing" cat="marketing" />
          <Section title="Meetings" cat="meetings" />
        </>
      )}
      <Drawer open={!!logsFor} onClose={() => setLogsFor(null)}>
        {logsFor && <LogsPanel provider={logsFor} onClose={() => setLogsFor(null)} />}
      </Drawer>
    </>
  )
}

function EventCenter() {
  const { data, loading } = useAdminFetch<{ webhooks: Row[]; syncs: Row[] }>('/api/admin/events')
  const pill = (s: string) => <span className="a-pill" style={{ background: s === 'processed' || s === 'success' ? '#dcfce7' : s === 'error' ? '#fee2e2' : s === 'duplicate' ? '#f3f4f6' : '#e0f2fe', color: s === 'processed' || s === 'success' ? '#16a34a' : s === 'error' ? '#dc2626' : s === 'duplicate' ? T.sub : '#0369a1' }}>{s}</span>
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 18 }}>
      <Card>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: T.ink, marginBottom: 12 }}>Incoming webhooks</h3>
        {loading ? <div className="skeleton" style={{ height: 40 }} /> : (data?.webhooks || []).length === 0 ? <EmptyState title="No webhooks yet" /> : data!.webhooks.map((w) => (
          <div key={w.id as string} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: '1px solid #f4f5f4' }}>
            <span style={{ fontSize: 16 }}>{ICON[w.provider as string] || '🔌'}</span>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink }}>{(w.event_type as string) || 'event'}</div><div style={{ fontSize: 12, color: T.muted }}>{new Date(w.received_at as string).toLocaleString()}</div></div>
            {pill(w.status as string)}
          </div>
        ))}
      </Card>
      <Card>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: T.ink, marginBottom: 12 }}>Sync jobs</h3>
        {loading ? <div className="skeleton" style={{ height: 40 }} /> : (data?.syncs || []).length === 0 ? <EmptyState title="No sync jobs yet" /> : data!.syncs.map((s) => (
          <div key={s.id as string} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: '1px solid #f4f5f4' }}>
            <span style={{ fontSize: 16 }}>{ICON[s.provider as string] || '🔌'}</span>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink, textTransform: 'capitalize' }}>{s.provider as string}</div><div style={{ fontSize: 12, color: T.muted }}>{s.records as number} records · {new Date(s.started_at as string).toLocaleString()}</div></div>
            {pill(s.status as string)}
          </div>
        ))}
      </Card>
    </div>
  )
}

const EVENT_TYPES = ['*', 'contact.created', 'contact.updated', 'opportunity.created', 'opportunity.stage_changed', 'opportunity.won', 'opportunity.lost', 'meeting.booked', 'meeting.cancelled', 'payment.captured']

function DeveloperApi() {
  const [tab, setTab] = useState<'keys' | 'webhooks' | 'deliveries'>('keys')
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
        {(['keys', 'webhooks', 'deliveries'] as const).map((t) => (
          <button key={t} className="tab-btn" onClick={() => setTab(t)} style={{ background: tab === t ? '#fff' : 'transparent', color: tab === t ? T.ink : T.sub, border: `1px solid ${tab === t ? T.border : 'transparent'}`, textTransform: 'capitalize' }}>{t === 'keys' ? 'API Keys' : t === 'webhooks' ? 'Webhook Subscriptions' : 'Delivery Log'}</button>
        ))}
      </div>
      {tab === 'keys' && <ApiKeysPanel />}
      {tab === 'webhooks' && <WebhooksPanel />}
      {tab === 'deliveries' && <DeliveriesPanel />}
    </div>
  )
}

interface ApiKeyRow { id: string; name: string; key_prefix: string; scopes: string[]; created_by: string | null; created_at: string; last_used_at: string | null; revoked_at: string | null }

function ApiKeysPanel() {
  const { data, loading, reload } = useAdminFetch<{ keys: ApiKeyRow[]; scopes: string[] }>('/api/admin/developer?view=keys')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [newKey, setNewKey] = useState<string | null>(null)
  const keys = data?.keys || []

  const toggleScope = (s: string) => setScopes((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))

  const create = async () => {
    if (!scopes.length) { alert('Pick at least one scope.'); return }
    setBusy(true)
    try {
      const r = await adminSend('/api/admin/developer', 'POST', { action: 'create_key', name: name || 'Untitled key', scopes }) as { key: string }
      setNewKey(r.key); setCreating(false); setName(''); setScopes([]); reload()
    } catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setBusy(false) }
  }
  const revoke = async (id: string) => {
    if (!confirm('Revoke this key? Any software using it will stop working immediately.')) return
    try { await adminSend('/api/admin/developer', 'POST', { action: 'revoke_key', id }); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: T.muted }}>Issue keys for external software to call <code>/api/v1/*</code>.</div>
        <Button onClick={() => setCreating(true)}>+ New key</Button>
      </div>
      <Card pad={0}>
        {loading ? <div className="skeleton" style={{ height: 60 }} /> : keys.length === 0 ? <EmptyState title="No API keys yet" hint="Create one for the first external tool you connect." /> : keys.map((k) => (
          <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${T.border}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: T.ink }}>{k.name} {k.revoked_at && <span className="a-pill" style={{ background: '#fee2e2', color: '#dc2626', marginLeft: 6 }}>Revoked</span>}</div>
              <div style={{ fontSize: 12, color: T.muted, fontFamily: 'monospace' }}>{k.key_prefix}…</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {k.scopes.map((s) => <span key={s} className="a-pill" style={{ background: '#f0fdf4', color: T.green2 }}>{s}</span>)}
              </div>
            </div>
            <div style={{ fontSize: 12, color: T.muted, textAlign: 'right' }}>
              {k.last_used_at ? `Used ${fmtDate(k.last_used_at)}` : 'Never used'}<br />Created {fmtDate(k.created_at)}
            </div>
            {!k.revoked_at && <Button variant="ghost" onClick={() => revoke(k.id)}>Revoke</Button>}
          </div>
        ))}
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="New API key">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zapier, our mobile app" /></Field>
        <Field label="Scopes">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(data?.scopes || []).map((s) => (
              <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: T.text, cursor: 'pointer' }}>
                <input type="checkbox" checked={scopes.includes(s)} onChange={() => toggleScope(s)} />{s}
              </label>
            ))}
          </div>
        </Field>
        <div style={{ marginTop: 16 }}><Button onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create key'}</Button></div>
      </Modal>

      <Modal open={!!newKey} onClose={() => setNewKey(null)} title="Your new API key">
        <div style={{ fontSize: 13, color: T.danger, marginBottom: 10, fontWeight: 600 }}>Copy this now — it will never be shown again.</div>
        <div style={{ padding: 12, borderRadius: 8, background: '#fafbfa', border: `1px solid ${T.border}`, fontFamily: 'monospace', fontSize: 13, wordBreak: 'break-all', userSelect: 'all' }}>{newKey}</div>
        <div style={{ marginTop: 16 }}><Button onClick={() => { navigator.clipboard?.writeText(newKey || ''); }}>Copy</Button></div>
      </Modal>
    </div>
  )
}

interface WebhookRow { id: string; name: string; url: string; events: string[]; enabled: boolean; created_at: string; last_delivery_at: string | null; last_status: string | null; fail_count: number }

function WebhooksPanel() {
  const { data, loading, reload } = useAdminFetch<{ subscriptions: WebhookRow[] }>('/api/admin/developer?view=webhooks')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [newSecret, setNewSecret] = useState<string | null>(null)
  const subs = data?.subscriptions || []

  const toggleEvent = (s: string) => setEvents((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))

  const create = async () => {
    if (!events.length) { alert('Pick at least one event.'); return }
    setBusy(true)
    try {
      const r = await adminSend('/api/admin/developer', 'POST', { action: 'create_webhook', name: name || 'Untitled webhook', url, events }) as { secret: string }
      setNewSecret(r.secret); setCreating(false); setName(''); setUrl(''); setEvents([]); reload()
    } catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setBusy(false) }
  }
  const toggle = async (id: string, enabled: boolean) => {
    try { await adminSend('/api/admin/developer', 'POST', { action: 'toggle_webhook', id, enabled }); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) }
  }
  const del = async (id: string) => {
    if (!confirm('Delete this webhook subscription?')) return
    try { await adminSend('/api/admin/developer', 'POST', { action: 'delete_webhook', id }); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: T.muted }}>Push events to any URL — Zapier, Make, your own server.</div>
        <Button onClick={() => setCreating(true)}>+ New webhook</Button>
      </div>
      <Card pad={0}>
        {loading ? <div className="skeleton" style={{ height: 60 }} /> : subs.length === 0 ? <EmptyState title="No webhook subscriptions yet" /> : subs.map((s) => (
          <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${T.border}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: T.ink }}>{s.name}</div>
              <div style={{ fontSize: 12, color: T.muted, fontFamily: 'monospace', wordBreak: 'break-all' }}>{s.url}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {s.events.map((e) => <span key={e} className="a-pill" style={{ background: '#eff6ff', color: '#2563eb' }}>{e}</span>)}
              </div>
            </div>
            <div style={{ fontSize: 12, color: T.muted, textAlign: 'right' }}>
              {s.last_delivery_at ? <>Last {s.last_status} {fmtDate(s.last_delivery_at)}</> : 'No deliveries yet'}
              {s.fail_count > 0 && <div style={{ color: T.danger }}>{s.fail_count} recent failures</div>}
            </div>
            <Button variant="ghost" onClick={() => toggle(s.id, !s.enabled)}>{s.enabled ? 'Disable' : 'Enable'}</Button>
            <Button variant="ghost" onClick={() => del(s.id)}>Delete</Button>
          </div>
        ))}
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="New webhook subscription">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zapier" /></Field>
        <Field label="URL"><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.zapier.com/..." /></Field>
        <Field label="Events">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
            {EVENT_TYPES.map((s) => (
              <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: T.text, cursor: 'pointer' }}>
                <input type="checkbox" checked={events.includes(s)} onChange={() => toggleEvent(s)} />{s === '*' ? 'Everything' : s}
              </label>
            ))}
          </div>
        </Field>
        <div style={{ marginTop: 16 }}><Button onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create webhook'}</Button></div>
      </Modal>

      <Modal open={!!newSecret} onClose={() => setNewSecret(null)} title="Webhook signing secret">
        <div style={{ fontSize: 13, color: T.danger, marginBottom: 10, fontWeight: 600 }}>Copy this now — it will never be shown again. Use it to verify the X-The5th-Signature header.</div>
        <div style={{ padding: 12, borderRadius: 8, background: '#fafbfa', border: `1px solid ${T.border}`, fontFamily: 'monospace', fontSize: 13, wordBreak: 'break-all', userSelect: 'all' }}>{newSecret}</div>
        <div style={{ marginTop: 16 }}><Button onClick={() => { navigator.clipboard?.writeText(newSecret || ''); }}>Copy</Button></div>
      </Modal>
    </div>
  )
}

interface DeliveryRow { id: string; subscription_id: string; event_type: string; status: string; attempts: number; response_code: number | null; created_at: string; delivered_at: string | null }

function DeliveriesPanel() {
  const { data, loading, reload } = useAdminFetch<{ deliveries: DeliveryRow[] }>('/api/admin/developer?view=deliveries')
  const [resending, setResending] = useState<string | null>(null)
  const deliveries = data?.deliveries || []
  const pill = (s: string) => <span className="a-pill" style={{ background: s === 'delivered' ? '#dcfce7' : s === 'failed' ? '#fee2e2' : '#f3f4f6', color: s === 'delivered' ? '#16a34a' : s === 'failed' ? '#dc2626' : T.sub }}>{s}</span>

  const resend = async (id: string) => {
    setResending(id)
    try { await adminSend('/api/admin/developer', 'POST', { action: 'resend_delivery', id }); reload() }
    catch (e) { alert(String(e instanceof Error ? e.message : e)) } finally { setResending(null) }
  }

  return (
    <Card pad={0}>
      {loading ? <div className="skeleton" style={{ height: 60 }} /> : deliveries.length === 0 ? <EmptyState title="No deliveries yet" /> : deliveries.map((d) => (
        <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: `1px solid ${T.border}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink }}>{d.event_type}</div>
            <div style={{ fontSize: 12, color: T.muted }}>{fmtDate(d.created_at)} · {d.attempts} attempt{d.attempts === 1 ? '' : 's'}{d.response_code ? ` · HTTP ${d.response_code}` : ''}</div>
          </div>
          {pill(d.status)}
          {d.status === 'failed' && <Button variant="ghost" disabled={resending === d.id} onClick={() => resend(d.id)}>{resending === d.id ? 'Resending…' : 'Resend'}</Button>}
        </div>
      ))}
    </Card>
  )
}

function LogsPanel({ provider, onClose }: { provider: string; onClose: () => void }) {
  const { data, loading } = useAdminFetch<{ logs: Row[] }>(`/api/admin/integrations/${provider}/logs`)
  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: T.ink }}>{provider} · sync logs</h2>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, color: T.sub, cursor: 'pointer' }}>×</button>
      </div>
      {loading ? <div className="skeleton" style={{ height: 60 }} /> : (data?.logs || []).length === 0 ? <EmptyState title="No sync history" /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data!.logs.map((l) => (
            <div key={l.id as string} style={{ padding: 12, borderRadius: 8, background: '#fafbfa', border: `1px solid ${T.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="a-pill" style={{ background: l.status === 'success' ? '#dcfce7' : l.status === 'error' ? '#fee2e2' : '#f3f4f6', color: l.status === 'success' ? '#16a34a' : l.status === 'error' ? '#dc2626' : T.sub }}>{l.status as string}</span>
                <span style={{ fontSize: 12, color: T.muted }}>{new Date(l.started_at as string).toLocaleString()}</span>
              </div>
              <div style={{ fontSize: 13, color: T.text, marginTop: 6 }}>{l.records as number} records</div>
              {l.error ? <div style={{ fontSize: 12, color: T.danger, marginTop: 4 }}>{l.error as string}</div> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
