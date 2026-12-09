/* Sales Gap Quiz: scoring. Pure and deterministic, so the browser, the PDF and the
   email always agree. The whole result is encoded as a 25-digit answer code. */
import { DIM_IDS, QUESTIONS, Q_COUNT, type DimId } from './questions'

export type DimBand = 'strong' | 'developing' | 'weak'
export type OverallBand = 'critical' | 'leaking' | 'uneven' | 'strong'

export interface DimScore { id: DimId; score: number; max: number; pct: number; band: DimBand }
export interface Flag { qid: string; dim: DimId; question: string; answer: string; text: string }
export interface Numbers {
  bookings: number; showPct: number; closePct: number; price: number
  closeUntracked: boolean
  closed: number; revenue: number
  potential: number; gap: number
  showGain: number; closeGain: number; volumeGain: number
}
export interface Result {
  code: string
  dims: Record<DimId, DimScore>
  order: DimId[]            /* weakest first */
  primary: DimId
  secondary: DimId
  pct: number               /* overall 0-100, higher is stronger */
  band: OverallBand
  flags: Flag[]
  numbers: Numbers
}

export const TARGET_SHOW = 85
export const TARGET_CLOSE = 30

export const encode = (picks: number[]) => picks.join('')

export function decode(code: unknown): number[] | null {
  if (typeof code !== 'string' || code.length !== Q_COUNT || !/^[0-9]+$/.test(code)) return null
  const picks = code.split('').map(Number)
  for (let i = 0; i < Q_COUNT; i++) if (picks[i] >= QUESTIONS[i].opts.length) return null
  return picks
}

const dimBand = (pct: number): DimBand => (pct >= 75 ? 'strong' : pct >= 50 ? 'developing' : 'weak')
const overallBand = (pct: number): OverallBand => (pct < 40 ? 'critical' : pct < 60 ? 'leaking' : pct < 80 ? 'uneven' : 'strong')

/* Round money to a figure a person would say aloud. */
export function niceMoney(n: number): number {
  if (n < 100) return Math.round(n / 10) * 10
  if (n < 1000) return Math.round(n / 50) * 50
  if (n < 10000) return Math.round(n / 100) * 100
  return Math.round(n / 500) * 500
}

export function score(picks: number[]): Result {
  const sums: Record<DimId, { s: number; m: number }> = { lead: { s: 0, m: 0 }, prep: { s: 0, m: 0 }, disc: { s: 0, m: 0 }, pitch: { s: 0, m: 0 }, close: { s: 0, m: 0 }, follow: { s: 0, m: 0 } }
  const flags: Flag[] = []
  let total = 0
  const val: Record<string, number> = {}
  let closeUntracked = false

  QUESTIONS.forEach((q, i) => {
    const o = q.opts[picks[i]]
    sums[q.dim].s += o.s
    sums[q.dim].m += 3
    total += o.s
    if (o.v !== undefined) val[q.id] = o.v
    if (q.id === 'closerate' && picks[i] === 0) closeUntracked = true
    if (o.s <= 1) flags.push({ qid: q.id, dim: q.dim, question: q.text, answer: o.t, text: q.flag })
  })

  const dims = {} as Record<DimId, DimScore>
  for (const id of DIM_IDS) {
    const pct = Math.round((sums[id].s / sums[id].m) * 100)
    dims[id] = { id, score: sums[id].s, max: sums[id].m, pct, band: dimBand(pct) }
  }
  const order = [...DIM_IDS].sort((a, b) => dims[a].pct - dims[b].pct || DIM_IDS.indexOf(a) - DIM_IDS.indexOf(b))
  const pct = Math.round((total / (Q_COUNT * 3)) * 100)
  flags.sort((a, b) => order.indexOf(a.dim) - order.indexOf(b.dim))

  const B = val.bookings, S = val.show, C = val.closerate, P = val.price
  const closed = (B * S * C) / 10000
  const revenue = closed * P
  const tS = Math.max(S, TARGET_SHOW), tC = Math.max(C, TARGET_CLOSE)
  const potential = (B * tS * tC * P) / 10000
  const numbers: Numbers = {
    bookings: B, showPct: S, closePct: C, price: P, closeUntracked,
    closed: Math.round(closed * 10) / 10,
    revenue: niceMoney(revenue),
    potential: niceMoney(potential),
    gap: niceMoney(Math.max(0, potential - revenue)),
    showGain: niceMoney(Math.max(0, (B * (tS - S) * C * P) / 10000)),
    closeGain: niceMoney(Math.max(0, (B * S * (tC - C) * P) / 10000)),
    volumeGain: niceMoney((5 * S * C * P) / 10000),
  }

  return { code: encode(picks), dims, order, primary: order[0], secondary: order[1], pct, band: overallBand(pct), flags, numbers }
}

export function resultFromCode(code: unknown): Result | null {
  const picks = decode(code)
  return picks ? score(picks) : null
}
