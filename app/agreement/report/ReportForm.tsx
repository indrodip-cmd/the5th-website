'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CURRENCIES } from '@/lib/agreement/report'

type Row = { month: string; amount: number | string; currency: string; new_clients: number; status: string; admin_note: string | null }

export default function ReportForm({ id, t, name, months, history, x, defaultCurrency }: { id: string; t: string; name: string; months: { value: string; label: string }[]; history: Row[]; x: number | null; defaultCurrency: string }) {
  const router = useRouter()
  const [month, setMonth] = useState(months[months.length - 1]?.value || '')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(defaultCurrency)
  const [clients, setClients] = useState('')
  const [links, setLinks] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(''); setOk(false)
    try {
      const res = await fetch('/api/agreement/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, t, month, amount, currency, newClients: clients, links: links.split(/\s+/).filter(Boolean), note }) })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) { setErr(j.error || 'Something went wrong. Please try again.'); return }
      setOk(true); setAmount(''); setClients(''); setLinks(''); setNote(''); router.refresh()
    } catch { setErr('Network problem. Please try again.') } finally { setBusy(false) }
  }

  return (
    <>
      <header className="sg-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/the5th-global-logo-plum.png" alt="The5th Global Consulting" width={160} height={32} />
      </header>
      <main className="ag-wrap" id="main">
        <h1>Monthly revenue report</h1>
        <p className="ag-lead">{name.split(' ')[0]}, report each month here. {x ? `Only revenue with evidence counts toward the ${x}X guarantee.` : 'Add evidence for the revenue you report.'} You can send a month again to correct it until we verify it.</p>

        <form className="ag-sign" onSubmit={submit}>
          <h2>Report a month</h2>
          <div className="ag-row">
            <label>Month<select value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
            <label>New clients won this month<input type="text" inputMode="numeric" value={clients} onChange={(e) => setClients(e.target.value)} placeholder="0" /></label>
          </div>
          <div className="ag-row" style={{ marginTop: 'var(--space-md)' }}>
            <label>Revenue received<input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0" /></label>
            <label>Currency<select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          </div>
          <label className="ag-type">Links to evidence, one per line
            <textarea rows={4} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://drive.google.com/... (invoices, bank or payment-processor statements)" />
          </label>
          <label className="ag-type">Note for us (optional)
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything we should know about this month" />
          </label>
          {err && <p className="ag-err" role="alert">{err}</p>}
          {ok && <p className="ag-ok" role="status">Saved. We will verify it and update the status below.</p>}
          <button className="sg-btn" type="submit" disabled={busy || !month || !amount || !clients} aria-busy={busy || undefined}>{busy ? 'Saving...' : 'Submit this month'}</button>
        </form>

        <h2 className="ag-h2">Your reports</h2>
        {history.length === 0 ? <p className="ag-note">Nothing reported yet.</p> : (
          <table className="ag-table">
            <thead><tr><th>Month</th><th>Revenue</th><th>New clients</th><th>Status</th></tr></thead>
            <tbody>{history.map((r) => (
              <tr key={r.month}>
                <td>{new Date(r.month).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</td>
                <td>{r.currency} {Number(r.amount).toLocaleString('en-US')}</td>
                <td>{r.new_clients}</td>
                <td>{r.status}{r.admin_note ? `: ${r.admin_note}` : ''}</td>
              </tr>))}</tbody>
          </table>
        )}
      </main>
    </>
  )
}
