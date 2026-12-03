'use client'

import { useMemo, useState } from 'react'
import { FACEBOOK_GROUPS } from '@/lib/facebookGroups'
import LeadGate from './LeadGate'

const PLUM = '#3D2645'
const PLUM_DARK = '#2E1A35'
const GOLD = '#C9A84C'
const GOLD_DEEP = '#B0902F'
const BORDER = '#E2DCD2'
const INK_SOFT = '#4a4038'
const MUTED = '#8A8075'

type Filter = 'all' | 'free' | 'paid'

export default function Directory() {
  const [unlocked, setUnlocked] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FACEBOOK_GROUPS.filter((g) => {
      if (filter === 'free' && !g.freePromo) return false
      if (filter === 'paid' && !g.paidPromo) return false
      if (q && !g.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [query, filter])

  const chip = (active: boolean): React.CSSProperties => ({
    appearance: 'none', border: `1px solid ${active ? GOLD_DEEP : BORDER}`, cursor: 'pointer',
    background: active ? GOLD : '#fff', color: active ? PLUM_DARK : INK_SOFT, fontWeight: active ? 800 : 600,
    fontSize: 13.5, borderRadius: 999, padding: '8px 16px', fontFamily: 'inherit', letterSpacing: '.01em',
  })

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', margin: '0 0 22px' }}>
        <input
          aria-label="Search groups"
          placeholder="Search by group name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: '1 1 240px', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, color: PLUM_DARK, fontSize: 15, padding: '12px 16px', fontFamily: 'inherit', outline: 'none' }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={chip(filter === 'all')} onClick={() => setFilter('all')}>All {FACEBOOK_GROUPS.length}</button>
          <button style={chip(filter === 'free')} onClick={() => setFilter('free')}>Free promo</button>
          <button style={chip(filter === 'paid')} onClick={() => setFilter('paid')}>Paid promo</button>
        </div>
      </div>

      {!unlocked && (
        <div style={{ marginBottom: 28 }}>
          <LeadGate onUnlock={() => setUnlocked(true)} />
        </div>
      )}

      {unlocked && (
        <a
          href="/api/resources/facebook-groups/pdf"
          download
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 20,
            background: `linear-gradient(180deg, ${GOLD_DEEP}, ${GOLD})`, color: PLUM_DARK, fontWeight: 800,
            fontSize: 14.5, borderRadius: 12, padding: '12px 20px', textDecoration: 'none', fontFamily: 'inherit',
          }}
        >
          Download the full PDF →
        </a>
      )}

      <div style={{ display: 'grid', gap: 10, position: 'relative' }}>
        {rows.slice(0, unlocked ? rows.length : 6).map((g, i) => (
          <div key={`${g.name}-${i}`} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                <div style={{ fontFamily: 'Georgia, serif', fontSize: 17.5, color: PLUM_DARK, lineHeight: 1.3, marginBottom: 4 }}>{g.name}</div>
                {g.admin && <div style={{ fontSize: 13, color: MUTED }}>Admin: {g.admin}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: '0 0 auto' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: PLUM, background: '#F4EFE6', borderRadius: 999, padding: '5px 12px' }}>{g.size} members</span>
                {g.freePromo && <span style={{ fontSize: 12.5, fontWeight: 700, color: '#2E6B3E', background: '#E7F4EA', borderRadius: 999, padding: '5px 12px' }}>Free promo{typeof g.freePromo === 'string' && g.freePromo !== '✔️' ? `: ${g.freePromo.replace('✔️', '').trim()}` : ''}</span>}
                {g.paidPromo && <span style={{ fontSize: 12.5, fontWeight: 700, color: GOLD_DEEP, background: '#FBF3DD', borderRadius: 999, padding: '5px 12px' }}>Paid promo{typeof g.paidPromo === 'string' && g.paidPromo !== '✔️' ? `: ${g.paidPromo.replace('✔️', '').trim()}` : ''}</span>}
              </div>
            </div>
            {g.notes && <p style={{ fontSize: 14.5, lineHeight: 1.55, color: INK_SOFT, margin: '12px 0 0' }}>{g.notes}</p>}
            {g.membershipLink && (
              <a href={g.membershipLink} target="_blank" rel="noopener noreferrer nofollow" style={{ display: 'inline-block', marginTop: 10, fontSize: 13.5, fontWeight: 700, color: GOLD_DEEP, textDecoration: 'underline' }}>
                Paid promo membership →
              </a>
            )}
          </div>
        ))}

        {!unlocked && rows.length > 6 && (
          <div style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, height: 220,
            background: 'linear-gradient(180deg, rgba(250,246,240,0), #FAF6F0 70%)', pointerEvents: 'none',
          }} />
        )}
      </div>

      {!unlocked && rows.length > 6 && (
        <p style={{ textAlign: 'center', color: MUTED, fontSize: 14, margin: '16px 0 0' }}>
          + {rows.length - 6} more groups above, unlocked once you join the list.
        </p>
      )}
    </div>
  )
}
