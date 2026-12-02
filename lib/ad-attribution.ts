/* Visitor attribution (browser only). Captures ad-click parameters once and keeps
   them for 90 days so a lead who returns days later is still tied to the ad that
   brought them.
   - last touch: the most recent visit that carried marketing parameters
   - first touch: the first visit ever seen on this browser
   - fbclid / _fbc / _fbp: what Meta needs to match server-side events to the ad click
   Everything is stored in localStorage (key attr_v1) and flattened into the `utm`
   object that the funnel already sends with each lead. */

const KEY = 'attr_v1'
const TTL_MS = 90 * 24 * 3600 * 1000
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const
const IDS = ['campaign_id', 'adset_id', 'ad_id', 'placement'] as const
const CLICK = ['fbclid', 'gclid'] as const

type Touch = Record<string, string> & { at?: string; landing?: string; referrer?: string }
interface Stored { first?: Touch; last?: Touch; fbclid?: string; fbc?: string; exp?: number }

const clip = (v: string | null | undefined, n = 160) => (v || '').trim().slice(0, n)

function readCookie(name: string): string {
  try { return decodeURIComponent((document.cookie.split('; ').find((c) => c.startsWith(name + '=')) || '').slice(name.length + 1)) } catch { return '' }
}
function writeCookie(name: string, value: string, days: number) {
  try { document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${days * 86400}; path=/; SameSite=Lax; Secure` } catch { /* noop */ }
}
function load(): Stored {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}') as Stored
    if (s.exp && s.exp < Date.now()) return {}
    return s
  } catch { return {} }
}
function save(s: Stored) { try { localStorage.setItem(KEY, JSON.stringify({ ...s, exp: Date.now() + TTL_MS })) } catch { /* noop */ } }

/** Read the current URL, update the stored touches, return the flat map. Safe to call repeatedly. */
export function captureAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const s = load()
  const p = new URLSearchParams(window.location.search)
  const cur: Touch = {}
  for (const k of [...UTM, ...IDS, ...CLICK]) { const v = clip(p.get(k)); if (v) cur[k] = v }
  const marketing = Object.keys(cur).length > 0
  let ref = ''
  try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch { /* noop */ }
  if (ref && ref === window.location.hostname) ref = ''
  const base = { at: new Date().toISOString(), landing: clip(window.location.pathname), referrer: clip(ref) }

  if (marketing) {
    s.last = { ...cur, ...base }
    if (cur.fbclid) {
      s.fbclid = cur.fbclid
      s.fbc = `fb.1.${Date.now()}.${cur.fbclid}`
      if (!readCookie('_fbc')) writeCookie('_fbc', s.fbc, 90)
    }
  }
  if (!s.first) s.first = marketing ? { ...cur, ...base } : { utm_source: ref || 'direct', utm_medium: ref ? 'referral' : 'none', ...base }
  save(s)
  return flatten(s)
}

function flatten(s: Stored): Record<string, string> {
  const out: Record<string, string> = {}
  const last = s.last || {}
  for (const k of [...UTM, ...IDS, ...CLICK]) if (last[k]) out[k] = last[k]
  if (s.fbclid) out.fbclid = s.fbclid
  const fbc = readCookie('_fbc') || s.fbc || ''
  const fbp = readCookie('_fbp')
  if (fbc) out.fbc = clip(fbc, 200)
  if (fbp) out.fbp = clip(fbp, 200)
  const f = s.first || {}
  for (const k of UTM) if (f[k]) out['ft_' + k] = f[k]
  if (f.landing) out.ft_landing = f.landing
  if (f.at) out.ft_at = f.at
  if (f.referrer) out.ft_referrer = f.referrer
  return out
}

/** Flat attribution without touching the URL (for later steps). */
export function getAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  return flatten(load())
}

/** Server-side allow-list so only attribution keys are stored on a lead. */
export const ATTRIBUTION_KEYS = new Set<string>([
  ...UTM, ...IDS, ...CLICK, 'fbc', 'fbp', 'hero_variant',
  ...UTM.map((k) => 'ft_' + k), 'ft_landing', 'ft_at', 'ft_referrer',
])
export function cleanAttribution(input: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!input || typeof input !== 'object') return out
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (ATTRIBUTION_KEYS.has(k) && typeof v === 'string' && v) out[k] = v.slice(0, 200)
  }
  return out
}
