/* Local-currency display for the Income Blocker assessment.
   Scoring stays in USD internally (so a profile is the same everywhere); only what
   the visitor SEES changes: income and goal ranges, the income gap, and the price of
   the call. Rates are fixed, rounded planning figures, not live FX. */

export interface Cur {
  code: string
  symbol: string
  /** Local units per 1 USD (rounded planning rate). */
  rate: number
  /** Locale used for digit grouping (en-IN gives lakh grouping). */
  locale: string
  /** The call offered in this visitor's market: free (/gravity) everywhere except India (paid audit). */
  audit: { label: string; amount: string; note: string; href: string; global: boolean }
}

const GLOBAL_AUDIT = { label: 'Free', amount: 'Free', note: 'no obligation to buy', href: '/gravity', global: true }
const INDIA_AUDIT = { label: '₹199', amount: '₹199', note: 'one-time', href: 'https://rzp.io/rzp/the5thglobal', global: false }

const USD: Cur = { code: 'USD', symbol: '$', rate: 1, locale: 'en-US', audit: GLOBAL_AUDIT }
const BY_COUNTRY: Record<string, Cur> = {
  us: USD,
  ca: { code: 'CAD', symbol: 'CA$', rate: 1.38, locale: 'en-CA', audit: GLOBAL_AUDIT },
  uk: { code: 'GBP', symbol: '£', rate: 0.78, locale: 'en-GB', audit: GLOBAL_AUDIT },
  de: { code: 'EUR', symbol: '€', rate: 0.92, locale: 'en-IE', audit: GLOBAL_AUDIT },
  fr: { code: 'EUR', symbol: '€', rate: 0.92, locale: 'en-IE', audit: GLOBAL_AUDIT },
  it: { code: 'EUR', symbol: '€', rate: 0.92, locale: 'en-IE', audit: GLOBAL_AUDIT },
  be: { code: 'EUR', symbol: '€', rate: 0.92, locale: 'en-IE', audit: GLOBAL_AUDIT },
  pt: { code: 'EUR', symbol: '€', rate: 0.92, locale: 'en-IE', audit: GLOBAL_AUDIT },
  in: { code: 'INR', symbol: '₹', rate: 88, locale: 'en-IN', audit: INDIA_AUDIT },
  au: { code: 'AUD', symbol: 'A$', rate: 1.52, locale: 'en-AU', audit: GLOBAL_AUDIT },
  nz: { code: 'NZD', symbol: 'NZ$', rate: 1.68, locale: 'en-NZ', audit: GLOBAL_AUDIT },
  id: { code: 'IDR', symbol: 'Rp', rate: 16000, locale: 'id-ID', audit: GLOBAL_AUDIT },
}

export const curFor = (country?: string): Cur => BY_COUNTRY[country || ''] || USD

const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10]
/** Round to a number a person would actually say: 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8 x 10^n. */
export function nice(x: number): number {
  if (x <= 0) return 0
  const e = Math.pow(10, Math.floor(Math.log10(x)))
  const m = x / e
  let best = STEPS[0], d = Infinity
  for (const s of STEPS) { const dd = Math.abs(s - m); if (dd < d) { d = dd; best = s } }
  return Math.round(best * e)
}

/** Exact formatting of a local amount (no rounding to a nice figure). */
export function fmtLocal(n: number, cur: Cur): string {
  return cur.symbol + Math.round(n).toLocaleString(cur.locale)
}
/** USD amount -> nicely rounded local amount, formatted. */
export function fromUsd(usd: number, cur: Cur): string {
  return fmtLocal(cur.code === 'USD' ? Math.round(usd) : nice(usd * cur.rate), cur)
}
export const localNum = (usd: number, cur: Cur): number => (cur.code === 'USD' ? Math.round(usd) : nice(usd * cur.rate))

/** Visible labels for the income and goal questions, in the visitor's currency. */
export function bandLabels(cur: Cur): { income: Record<string, string>; goal: Record<string, string> } {
  const f = (u: number) => fromUsd(u, cur)
  return {
    income: { none: 'Nothing yet', u1k: `Under ${f(1000)}`, '1-3k': `${f(1000)} to ${f(3000)}`, '3-10k': `${f(3000)} to ${f(10000)}`, '10k+': `${f(10000)} or more` },
    goal: { '1-3k': `${f(1000)} to ${f(3000)}`, '3-5k': `${f(3000)} to ${f(5000)}`, '5-10k': `${f(5000)} to ${f(10000)}`, '10k+': `${f(10000)} or more` },
  }
}
