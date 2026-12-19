'use client'
import { useState } from 'react'

/* Sign-in for the CRM. Reuses the existing admin email-code login
   (/api/admin/send-otp and /api/admin/verify-otp). No password exists. */
export default function VanguardGate({ state }: { state: 'signin' | 'forbidden' | 'unconfigured' }) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const post = async (url: string, body: unknown) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { ok: r.ok, d: (await r.json().catch(() => ({}))) as { error?: string; success?: boolean } }
  }
  const send = async () => { setErr(''); setBusy(true); try { const x = await post('/api/admin/send-otp', { email }); if (!x.ok) setErr(x.d.error || 'Something went wrong.'); else setStep('code') } catch { setErr('Network error.') } finally { setBusy(false) } }
  const verify = async () => { setErr(''); setBusy(true); try { const x = await post('/api/admin/verify-otp', { email, otp }); if (!x.ok || !x.d.success) setErr(x.d.error || 'Invalid code.'); else location.reload() } catch { setErr('Network error.') } finally { setBusy(false) } }
  const logout = async () => { try { await post('/api/admin/logout', {}) } catch {} location.reload() }
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#2E1A35', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 28, width: '100%', maxWidth: 380 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 22, color: '#2E1A35' }}>Operation Vanguard</h1>
        {state === 'unconfigured' && <p style={{ color: '#5E4A63' }}>Not available. Server authentication is not configured.</p>}
        {state === 'forbidden' && (<><p style={{ color: '#5E4A63' }}>This area is restricted. Your account does not have access.</p><button onClick={logout} style={btn}>Sign out</button></>)}
        {state === 'signin' && (<>
          <p style={{ color: '#5E4A63', margin: '0 0 16px', fontSize: 14 }}>{step === 'email' ? 'Sign in with your email code.' : 'Enter the 6-digit code sent to your email.'}</p>
          <label htmlFor="v-in" style={{ display: 'block', fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{step === 'email' ? 'Email' : 'Code'}</label>
          {step === 'email'
            ? <input id="v-in" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} style={inp} />
            : <input id="v-in" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} onKeyDown={(e) => e.key === 'Enter' && verify()} style={inp} />}
          {err && <p role="alert" style={{ color: '#9B1C31', fontSize: 14 }}>{err}</p>}
          <button onClick={step === 'email' ? send : verify} disabled={busy || (step === 'email' ? !email : otp.length < 6)} style={{ ...btn, marginTop: 14 }}>{busy ? 'Please wait' : step === 'email' ? 'Send code' : 'Verify'}</button>
        </>)}
      </div>
    </main>
  )
}
const inp: React.CSSProperties = { width: '100%', minHeight: 46, padding: '8px 12px', border: '2px solid #E6CFD6', borderRadius: 10, fontSize: 16, boxSizing: 'border-box' }
const btn: React.CSSProperties = { width: '100%', minHeight: 46, border: 0, borderRadius: 999, background: '#4B2C57', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }
