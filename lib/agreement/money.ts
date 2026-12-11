/* Money formatting and the income-goal guideline. Single source for form, API and PDF. */

export const GOAL_LOW_X = 2
export const GOAL_HIGH_X = 3
export const GOAL_MONTHS = 6

/* Monthly income assumed for the guideline when someone earns less than this (including 0).
   Illustrative starter bases per currency. Change here only. */
export const STARTER_BASE: Record<string, number> = {
  USD: 1000, GBP: 800, EUR: 900, AUD: 1500, NZD: 1600, CAD: 1400, SGD: 1400, AED: 3600, INR: 50000,
}

const locale = (cur: string) => (cur === 'INR' ? 'en-IN' : 'en-US')

/* 1234567.5 -> "1,234,567.5" (INR uses lakh grouping: 12,34,567.5) */
export function fmtNum(n: number, cur = 'USD', maxFrac = 2): string {
  return Number.isFinite(n) ? n.toLocaleString(locale(cur), { maximumFractionDigits: maxFrac }) : ''
}
export const fmtMoney = (n: number, cur: string, maxFrac = 2) => `${cur} ${fmtNum(n, cur, maxFrac)}`

/* Live formatting for a text input: keeps digits (and one decimal point if allowed), adds commas. */
export function formatInput(raw: string, cur: string, decimals = true): string {
  const clean = raw.replace(decimals ? /[^0-9.]/g : /\D/g, '')
  const [int, ...rest] = clean.split('.')
  const i = int.replace(/^0+(?=\d)/, '').slice(0, 12)
  const grouped = i ? Number(i).toLocaleString(locale(cur), { maximumFractionDigits: 0, useGrouping: true }) : ''
  if (!decimals || rest.length === 0) return grouped
  return `${grouped || '0'}.${rest.join('').slice(0, 2)}`
}
export const rawNumber = (s: string) => s.replace(/[^0-9.]/g, '')

/* Round to a tidy figure: keeps the first two significant digits. */
function nice(n: number): number {
  if (n < 100) return Math.round(n)
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1)
  return Math.round(n / p) * p
}

export interface Guideline { base: number; low: number; high: number; max: number }

/* current monthly income -> realistic range for the next GOAL_MONTHS months.
   max is the highest goal accepted: the top of the range, or a higher figure a coach suggested. */
export function guideline(current: number, currency: string, coach = 0): Guideline {
  const base = Math.max(Number.isFinite(current) ? current : 0, STARTER_BASE[currency] ?? 1000)
  const low = nice(base * GOAL_LOW_X), high = nice(base * GOAL_HIGH_X)
  return { base, low, high, max: Math.max(high, Number.isFinite(coach) ? coach : 0) }
}
