/* Meta Pixel helpers (India funnel). The pixel id is public by design.
   fbq is defined synchronously by the base snippet in
   app/10k-roadmap/india/MetaPixel.tsx; these helpers wait briefly for it so
   page-level effects that run before the snippet never drop an event. */
export const META_PIXEL_ID = '1588284333057366'

type Fbq = (...args: unknown[]) => void
function getFbq(): Fbq | null {
  if (typeof window === 'undefined') return null
  const f = (window as unknown as { fbq?: Fbq }).fbq
  return typeof f === 'function' ? f : null
}

/* Fire a standard event. Retries for up to ~5s if the pixel has not loaded yet.
   `onceKey` dedupes per browser tab session so a refresh does not double count. */
export function pixelTrack(event: string, params?: Record<string, unknown>, onceKey?: string) {
  if (typeof window === 'undefined') return
  if (onceKey) {
    try { if (sessionStorage.getItem(`px_${onceKey}`)) return } catch { /* noop */ }
  }
  let tries = 0
  const go = () => {
    const f = getFbq()
    if (f) {
      try {
        if (params) f('track', event, params); else f('track', event)
        if (onceKey) { try { sessionStorage.setItem(`px_${onceKey}`, '1') } catch { /* noop */ } }
      } catch { /* never break the page */ }
      return
    }
    if (++tries < 25) setTimeout(go, 200)
  }
  go()
}
