'use client'
import { useEffect, useRef, useState } from 'react'
import { CURRENCIES } from '@/lib/agreement/report'
import { formatInput, rawNumber, guideline, fmtMoney, fmtNum, GOAL_LOW_X, GOAL_HIGH_X, GOAL_MONTHS } from '@/lib/agreement/money'
import { geoIso, stateLabel, zipLabel, type Geo } from '@/lib/agreement/geo'
import { clausesFor, ticksFor, PROGRAMS, type ProgramId, COUNTRIES, INSTALMENT_OPTIONS, REGIONS, REGION_CURRENCY, type Region, TITLE, versionFor, MIN_ATTENDANCE } from '@/lib/agreement/terms'

type Mode = 'typed' | 'drawn'

export default function Agreement({ program, initialName, initialEmail }: { program: ProgramId; initialName: string; initialEmail: string }) {
  const CLAUSES = clausesFor(program), TICKS = ticksFor(program), VERSION = versionFor(program)
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [region, setRegion] = useState('')
  const [fee, setFee] = useState({ amount: '', currency: 'USD', status: '' as '' | 'paid' | 'will_pay' | 'installments', days: '', months: '' })
  const [inc, setInc] = useState({ current: '', target: '', coach: '' })
  const OTHER = '__other__'
  const [geo, setGeo] = useState<Geo | null>(null)
  const [stateOther, setStateOther] = useState(false)
  const [cityOther, setCityOther] = useState(false)
  const [adr, setAdr] = useState({ line1: '', line2: '', city: '', state: '', postal: '', country: '' })
  const setA = (k: keyof typeof adr) => (e: React.ChangeEvent<HTMLInputElement>) => setAdr((p) => ({ ...p, [k]: e.target.value }))
  const [ticks, setTicks] = useState<Set<string>>(new Set())
  const [mode, setMode] = useState<Mode>('typed')
  const [typed, setTyped] = useState('')
  const [hasInk, setHasInk] = useState(false)
  const [hp, setHp] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ pdf: string; report: string } | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const countryList = COUNTRIES[region as Region] || []
  const hasStates = !!geo && geo.s.length > 0
  const stateObj = geo?.s.find((x) => x.n === adr.state)
  const cities = geo ? (hasStates ? (stateObj?.c || []) : (geo.c || [])) : []
  const total = CLAUSES.length
  const readAll = seen.size >= total
  const pct = Math.round((seen.size / total) * 100)

  /* A clause counts as read once it has been on screen. The signing block opens after the last one. */
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-clause]')
    const io = new IntersectionObserver((entries) => {
      setSeen((prev) => {
        const next = new Set(prev)
        for (const en of entries) if (en.isIntersecting) next.add((en.target as HTMLElement).dataset.clause!)
        return next.size === prev.size ? prev : next
      })
    }, { threshold: 0.6 })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  /* Signature canvas */
  useEffect(() => {
    if (mode !== 'drawn' || !canvas.current) return
    const c = canvas.current, dpr = Math.min(window.devicePixelRatio || 1, 2)
    const r = c.getBoundingClientRect()
    c.width = r.width * dpr; c.height = r.height * dpr
    const x = c.getContext('2d')!
    x.scale(dpr, dpr); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0A0A0A'
  }, [mode, readAll])
  const pos = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const }
  const down = (e: React.PointerEvent) => { drawing.current = true; canvas.current!.setPointerCapture(e.pointerId); const x = canvas.current!.getContext('2d')!; const [px, py] = pos(e); x.beginPath(); x.moveTo(px, py) }
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const x = canvas.current!.getContext('2d')!; const [px, py] = pos(e); x.lineTo(px, py); x.stroke(); setHasInk(true) }
  const up = () => { drawing.current = false }
  const clearInk = () => { const c = canvas.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setHasInk(false) }

  const loadGeo = async (country: string) => {
    setGeo(null); setStateOther(false); setCityOther(false)
    const code = geoIso(country)
    if (!code) { setGeo({ s: [] }); return }
    try {
      const r = await fetch(`/geo/${code}.json`)
      const g: Geo = await r.json()
      setGeo(g)
    } catch { setGeo({ s: [] }) }
  }
  const pickCountry = (c: string) => { setAdr((p) => ({ ...p, country: c, state: '', city: '' })); if (c) void loadGeo(c); else setGeo(null) }
  const pickState = (v: string) => {
    setCityOther(false)
    if (v === OTHER) { setStateOther(true); setAdr((p) => ({ ...p, state: '', city: '' })) } else { setStateOther(false); setAdr((p) => ({ ...p, state: v, city: '' })) }
  }
  const pickCity = (v: string) => { if (v === OTHER) { setCityOther(true); setAdr((p) => ({ ...p, city: '' })) } else setAdr((p) => ({ ...p, city: v })) }
  const pickRegion = (r: string) => {
    setRegion(r)
    const list = COUNTRIES[r as Region] || []
    setAdr((p) => ({ ...p, country: list.length === 1 ? list[0] : '', state: '', city: '' }))
    if (list.length === 1) void loadGeo(list[0]); else { setGeo(null); setStateOther(false); setCityOther(false) }
    if (REGION_CURRENCY[r as Region]) setFee((p) => ({ ...p, currency: REGION_CURRENCY[r as Region] }))
  }
  const toggle = (id: string) => setTicks((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const allTicked = TICKS.every((t) => ticks.has(t.id))
  const nameOk = name.trim().length > 1 && typed.trim().toLowerCase().replace(/\s+/g, ' ') === name.trim().toLowerCase().replace(/\s+/g, ' ')
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const sigOk = nameOk && (mode === 'typed' || hasInk)
  const incCur = Number(inc.current), incTarget = Number(inc.target), incCoach = Number(inc.coach || 0)
  const gl = guideline(incCur || 0, fee.currency, incCoach)
  const goalOk = inc.current !== '' && incTarget > 0 && incTarget <= gl.max
  const ready = readAll && goalOk && allTicked && emailOk && !!region && Number(fee.amount) > 0 && !!fee.status && (fee.status === 'paid' || (fee.status === 'will_pay' && Number(fee.days) >= 1) || (fee.status === 'installments' && Number(fee.months) > 0)) && !!adr.line1.trim() && !!adr.city.trim() && !!adr.postal.trim() && !!adr.country.trim() && (!hasStates || !!adr.state.trim()) && sigOk && !busy
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!ready) return
    setBusy(true); setErr('')
    try {
      const res = await fetch('/api/agreement/sign', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ program, name, email, region, address: adr, fee, income: inc, version: VERSION, ticks: [...ticks], signatureType: mode, signatureText: typed, signaturePng: mode === 'drawn' ? canvas.current!.toDataURL('image/png') : undefined, website: hp }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.ok) { setErr(j.error || 'Something went wrong. Please try again.'); return }
      setDone({ pdf: j.pdf, report: j.report })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch { setErr('Network problem. Please try again.') } finally { setBusy(false) }
  }

  const header = (
    <header className="sg-top">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/the5th-global-logo-plum.png" alt="The5th Global Consulting" width={160} height={32} />
    </header>
  )

  if (done) return (
    <>{header}
      <main className="ag-wrap ag-done" id="main">
        <h1>You have signed.</h1>
        <p className="ag-lead">Your signed, branded copy is ready. We also emailed it to {email.trim()}.</p>
        <p><a className="sg-btn" href={done.pdf}>Download your signed agreement</a></p>
        <p><a className="sg-btn ghost" href={done.report}>Open your monthly revenue report</a></p>
        <p className="ag-note">Bookmark the revenue report link. You report your revenue there every month, with evidence. Keep your signed copy somewhere safe. The attendance of {MIN_ATTENDANCE}% on live community calls, the tasks and the fixed niche now apply to your Programme.</p>
      </main>
    </>
  )

  return (
    <>
      {header}
      <div className="ag-prog" role="progressbar" aria-label="Reading progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
      <main className="ag-wrap" id="main">
        <h1>{TITLE}</h1>
        <p className="ag-prog-tag"><strong>{PROGRAMS[program].name}</strong> ({PROGRAMS[program].kind}) <a href={`/agreement?n=${encodeURIComponent(initialName)}&e=${encodeURIComponent(initialEmail)}`}>Change programme</a></p>
        <p className="ag-lead">Read every section below. The signing form opens after you have read the whole agreement, then you tick, sign and download your branded copy.</p>
        <p className="ag-count" aria-live="polite">{readAll ? 'You have read every section. Scroll down to sign.' : `${seen.size} of ${total} sections read`}</p>

        <ol className="ag-clauses">
          {CLAUSES.map((c, i) => (
            <li key={c.id} data-clause={c.id} className="ag-clause">
              <h2><span>{i + 1}.</span> {c.title}</h2>
              <ul>{c.body.map((p, k) => <li key={k}>{p}</li>)}</ul>
            </li>
          ))}
        </ol>

        <form className="ag-sign" onSubmit={submit} aria-labelledby="sign-h" data-locked={!readAll}>
          <h2 id="sign-h">Sign the agreement</h2>
          {!readAll && <p className="ag-lock">Locked until you have read all {total} sections. Scroll back up to finish reading.</p>}
          <fieldset disabled={!readAll} className="ag-fs">
            <div className="ag-row">
              <label>Full name<input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full legal name" /></label>
              <label>Email<input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            </div>
 <label className="ag-type">Country or continent
              <select value={region} onChange={(e) => pickRegion(e.target.value)} aria-required="true">
                <option value="">Choose your country or continent</option>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <h3>Your address</h3>
            <p className="ag-note ag-tight">This is a legal contract, so we record where you live or run your business.</p>
            <label>Address line 1<input type="text" autoComplete="address-line1" value={adr.line1} onChange={setA('line1')} placeholder="Street and number" /></label>
            <label className="ag-type">Address line 2 (optional)<input type="text" autoComplete="address-line2" value={adr.line2} onChange={setA('line2')} placeholder="Apartment, suite, area" /></label>
            <div className="ag-row ag-gap">
              <label>Country
                {countryList.length === 1
                  ? <input type="text" value={adr.country} readOnly aria-readonly="true" />
                  : <select value={adr.country} onChange={(e) => pickCountry(e.target.value)} disabled={!region} aria-required="true">
                      <option value="">{region ? `Choose your country in ${region}` : 'Choose your region first'}</option>
                      {countryList.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>}
              </label>
              {hasStates ? (
                <label>{stateLabel(adr.country)}
                  <select value={stateOther ? OTHER : adr.state} onChange={(e) => pickState(e.target.value)} disabled={!geo} aria-required="true">
                    <option value="">{geo ? `Choose your ${stateLabel(adr.country).toLowerCase()}` : 'Loading...'}</option>
                    {geo?.s.map((st) => <option key={st.n} value={st.n}>{st.n}</option>)}
                    <option value={OTHER}>Other (type it)</option>
                  </select>
                  {stateOther && <input type="text" className="ag-other" autoComplete="address-level1" value={adr.state} onChange={setA('state')} placeholder={`Type your ${stateLabel(adr.country).toLowerCase()}`} aria-label={stateLabel(adr.country)} />}
                </label>
              ) : <div />}
            </div>
            <div className="ag-row ag-gap">
              <label>City
                {cities.length > 0 && !cityOther
                  ? <select value={adr.city} onChange={(e) => pickCity(e.target.value)} disabled={hasStates && !adr.state} aria-required="true">
                      <option value="">{hasStates && !adr.state ? `Choose your ${stateLabel(adr.country).toLowerCase()} first` : 'Choose your city'}</option>
                      {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                      <option value={OTHER}>My city is not listed</option>
                    </select>
                  : <input type="text" autoComplete="address-level2" value={adr.city} onChange={setA('city')} placeholder="Type your city" disabled={!adr.country} />}
              </label>
              <label>{zipLabel(adr.country)}<input type="text" autoComplete="postal-code" value={adr.postal} onChange={setA('postal')} /></label>
            </div>
            <h3>Your payment</h3>
            <p className="ag-note ag-tight">Enter the Programme fee you paid or agreed to pay.</p>
            <div className="ag-row">
              <label>Total Programme fee<input type="text" inputMode="decimal" value={formatInput(fee.amount, fee.currency)} onChange={(e) => setFee((p) => ({ ...p, amount: rawNumber(e.target.value) }))} placeholder="0" /></label>
              <label>Currency<select value={fee.currency} onChange={(e) => setFee((p) => ({ ...p, currency: e.target.value }))}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <div className="ag-radios" role="radiogroup" aria-label="Payment status">
              <label><input type="radio" name="feestatus" checked={fee.status === 'paid'} onChange={() => setFee((p) => ({ ...p, status: 'paid', days: '', months: '' }))} /><span>I have paid in full</span></label>
              <label><input type="radio" name="feestatus" checked={fee.status === 'will_pay'} onChange={() => setFee((p) => ({ ...p, status: 'will_pay', months: '' }))} /><span>I will pay within <input type="text" inputMode="numeric" className="ag-days" aria-label="Number of days" value={fee.days} disabled={fee.status !== 'will_pay'} onChange={(e) => setFee((p) => ({ ...p, days: e.target.value.replace(/\D/g, '').slice(0, 3) }))} placeholder="7" /> days of signing</span></label>
              <label><input type="radio" name="feestatus" checked={fee.status === 'installments'} onChange={() => setFee((p) => ({ ...p, status: 'installments', days: '' }))} /><span>I will pay in monthly instalments
                <select className="ag-inst" aria-label="Number of monthly instalments" value={fee.months} disabled={fee.status !== 'installments'} onChange={(e) => setFee((p) => ({ ...p, months: e.target.value }))}>
                  <option value="">Choose</option>
                  {INSTALMENT_OPTIONS.map((m) => <option key={m} value={m}>{m} months</option>)}
                </select></span></label>
              {fee.status === 'installments' && Number(fee.months) > 0 && Number(fee.amount) > 0 && <p className="ag-note ag-tight">{fee.months} payments of about {fmtMoney(Number(fee.amount) / Number(fee.months), fee.currency)} each, one per month.</p>}
            </div>
            <h3>Your income goal</h3>
            <p className="ag-note ag-tight">Amounts are per month, in {fee.currency}. Enter 0 if you earn nothing from this yet.</p>
            <div className="ag-row">
              <label>What you earn per month now<input type="text" inputMode="numeric" value={formatInput(inc.current, fee.currency, false)} onChange={(e) => setInc((p) => ({ ...p, current: rawNumber(e.target.value).split('.')[0] }))} placeholder="0" /></label>
              <label>What you realistically want to earn per month<input type="text" inputMode="numeric" value={formatInput(inc.target, fee.currency, false)} onChange={(e) => setInc((p) => ({ ...p, target: rawNumber(e.target.value).split('.')[0] }))} placeholder="0" aria-invalid={inc.target !== '' && !goalOk ? true : undefined} /></label>
            </div>
            {inc.current !== '' && (
              <p className="ag-note ag-tight">Our guideline for you: about {fmtMoney(gl.low, fee.currency, 0)} to {fmtMoney(gl.high, fee.currency, 0)} per month within {GOAL_MONTHS} months ({GOAL_LOW_X} to {GOAL_HIGH_X} times your starting level{incCur < gl.base ? `, from a starter base of ${fmtMoney(gl.base, fee.currency, 0)}` : ''}). This is an illustration based on past client results. It is not a promise.</p>
            )}
            {inc.target !== '' && inc.current !== '' && incTarget > gl.max && <p className="ag-err" role="status">That is above the guideline. Enter {fmtNum(gl.max, fee.currency, 0)} or less, or add the higher figure your coach suggested below.</p>}
            <label>Higher figure your coach or consultant suggested (optional)<input type="text" inputMode="numeric" value={formatInput(inc.coach, fee.currency, false)} onChange={(e) => setInc((p) => ({ ...p, coach: rawNumber(e.target.value).split('.')[0] }))} placeholder="Only if they named a higher amount" /></label>
            <input className="sg-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={hp} onChange={(e) => setHp(e.target.value)} />

            <h3>Confirm each promise</h3>
            <ul className="ag-ticks">
              {TICKS.map((t) => (
                <li key={t.id}><label><input type="checkbox" checked={ticks.has(t.id)} onChange={() => toggle(t.id)} /><span>{t.label}</span></label></li>
              ))}
            </ul>

            <h3>Your signature</h3>
            <div className="ag-tabs" role="group" aria-label="Signature method">
              <button type="button" aria-pressed={mode === 'typed'} onClick={() => setMode('typed')}>Type it</button>
              <button type="button" aria-pressed={mode === 'drawn'} onClick={() => setMode('drawn')}>Draw it</button>
            </div>
            <label className="ag-type">Type your full name again to sign
              <input type="text" className={mode === 'typed' ? 'ag-sig' : ''} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your full name" aria-invalid={typed.length > 0 && !nameOk ? true : undefined} />
            </label>
            {typed.length > 0 && !nameOk && <p className="ag-err" role="status">This must match the full name above exactly.</p>}
            {mode === 'drawn' && (
              <div className="ag-draw">
                <canvas ref={canvas} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Draw your signature here" />
                <button type="button" className="ag-clear" onClick={clearInk}>Clear</button>
              </div>
            )}
            <p className="ag-date">Date: <strong>{today}</strong></p>

            {err && <p className="ag-err" role="alert">{err}</p>}
            <button className="sg-btn" type="submit" disabled={!ready} aria-busy={busy || undefined}>{busy ? 'Signing...' : 'Sign and download my copy'}</button>
          </fieldset>
        </form>
      </main>
    </>
  )
}
