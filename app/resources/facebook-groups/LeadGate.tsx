'use client'

import { useState } from 'react'

const PLUM = '#3D2645'
const PLUM_DARK = '#2E1A35'
const GOLD = '#C9A84C'
const GOLD_DEEP = '#B0902F'
const BORDER = '#E2DCD2'
const INK_SOFT = '#4a4038'

export default function LeadGate({ onUnlock }: { onUnlock: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'loading') return
    setState('loading'); setMsg('')
    try {
      const r = await fetch('/api/leads/capture', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, source: 'facebook-groups-directory', tags: ['freebie', 'facebook-groups'] }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setState('error'); setMsg(j?.error || 'Something went wrong. Please try again.'); return }
      onUnlock()
    } catch {
      setState('error'); setMsg('Network error. Please try again.')
    }
  }

  const field: React.CSSProperties = {
    width: '100%', background: '#fff', border: `1px solid ${BORDER}`,
    borderRadius: 12, color: PLUM_DARK, fontSize: 15.5, padding: '14px 16px', fontFamily: 'inherit', outline: 'none',
  }

  return (
    <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderLeft: `3px solid ${GOLD}`, borderRadius: 16, padding: '28px 26px', margin: '0 0 8px', boxShadow: '0 22px 50px -34px rgba(46,26,53,.25)' }}>
      <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', color: GOLD_DEEP, marginBottom: 10 }}>Unlock the full directory</div>
      <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(20px, 2.8vw, 26px)', color: PLUM_DARK, margin: '0 0 10px', lineHeight: 1.2 }}>
        Enter your email to see all 106 groups
      </h2>
      <p style={{ fontSize: 15.5, lineHeight: 1.6, color: INK_SOFT, margin: '0 0 20px' }}>
        Sizes, promo rules, admins and membership links — the full list, free.
      </p>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }} className="lg-row">
          <input aria-label="First name" placeholder="First name" value={name} onChange={(e) => setName(e.target.value)} style={field} />
          <input aria-label="Email address" type="email" required placeholder="you@work.com" value={email} onChange={(e) => setEmail(e.target.value)} style={field} />
        </div>
        <button type="submit" disabled={state === 'loading'} style={{
          appearance: 'none', border: 'none', cursor: state === 'loading' ? 'wait' : 'pointer',
          background: `linear-gradient(180deg, ${GOLD_DEEP}, ${GOLD})`, color: PLUM_DARK, fontWeight: 800,
          fontSize: 16, borderRadius: 12, padding: '15px 20px', fontFamily: 'inherit', letterSpacing: '.01em',
          opacity: state === 'loading' ? 0.7 : 1,
        }}>
          {state === 'loading' ? 'Unlocking…' : 'Show me the groups →'}
        </button>
        {state === 'error' && <p style={{ color: '#b23a3a', fontSize: 13.5, margin: 0 }}>{msg}</p>}
        <p style={{ color: '#8A8075', fontSize: 12.5, margin: '2px 0 0', lineHeight: 1.5 }}>
          No spam. Unsubscribe anytime.
        </p>
      </form>
      <style>{`@media(max-width:520px){.lg-row{grid-template-columns:1fr!important}}`}</style>
    </div>
  )
}
