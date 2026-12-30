/* Branded PDF of the Income Blocker Profile. Server-side, deterministic, no AI,
   no third-party PDF service: pdfkit + two bundled font families.
   Built from the same Result the on-screen report uses, so the two always agree. */
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'
import { BLOCKERS, DIM_COPY } from './content'
import { curFor, fmtLocal } from './currency'
import { BAND_LABEL, bandOf, dimBandOf, type Band, type Result } from './engine'
import { DIM_IDS } from './questions'

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://the5thglobal.consulting').replace(/\/$/, '')
const ROOT = process.cwd()
const FONT_DIR = path.join(ROOT, 'lib', 'quiz', 'fonts')
const IMG_DIR = path.join(ROOT, 'public', 'images')

const C = {
  night: '#150C1B', plum: '#231029', plum2: '#33193D', gold: '#C9A84C', goldDeep: '#A8892F', goldLight: '#E8CF7A',
  cream: '#FBF8F1', ink: '#1B1226', body: '#3A3446', muted: '#6F687D', line: '#E6DDC8', card: '#FFFFFF', white: '#FFFFFF',
}
const BAND_COLOR: Record<Band, string> = { low: '#4F9A72', moderate: '#D2A02F', high: '#D4692F', critical: '#BE3E3E' }
const DIM_BAND_COLOR = { strong: '#4F9A72', developing: '#D2A02F', attention: '#D4692F' }
const W = 612, H = 792, M = 54

const STAGE_LABEL: Record<string, string> = { idea: 'Idea stage', starting: 'Just starting', launched: 'Launched', scaling: 'Scaling' }
const READY_LABEL = { hot: 'Ready to act', warm: 'Warming up', cool: 'Exploring' }

function img(name: string): Buffer | null {
  try { return fs.readFileSync(path.join(IMG_DIR, name)) } catch { return null }
}

export interface PdfInput { name: string; result: Result; date?: Date; bookUrl?: string }

export async function buildReportPdf({ name, result: r, date = new Date(), bookUrl }: PdfInput): Promise<Buffer> {
  const cur = curFor(r.country)
  const money = (n: number) => fmtLocal(n, cur)
  const PRICE = cur.audit.label
  const FREE = cur.audit.global // free call everywhere except India
  const first = (name || '').trim().split(' ')[0] || 'You'
  const P = BLOCKERS[r.primary]
  const S = BLOCKERS[r.secondary]
  const book = bookUrl || `${SITE}${cur.audit.href}?src=quiz-pdf&p=${r.primary}&s=${r.secondary}&c=${r.code}`
  const dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: false, bufferPages: false,
    info: { Title: `${first}'s Income Blocker Profile`, Author: 'The5th Global Consulting', Subject: 'Income Blocker Profile' } })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((res, rej) => { doc.on('end', () => res(Buffer.concat(chunks))); doc.on('error', rej) })

  doc.registerFont('body', path.join(FONT_DIR, 'Inter-Regular.otf'))
  doc.registerFont('med', path.join(FONT_DIR, 'Inter-Medium.otf'))
  doc.registerFont('semi', path.join(FONT_DIR, 'Inter-SemiBold.otf'))
  doc.registerFont('bold', path.join(FONT_DIR, 'Inter-Bold.otf'))
  doc.registerFont('serif', path.join(FONT_DIR, 'Caladea-Regular.ttf'))
  doc.registerFont('serifb', path.join(FONT_DIR, 'Caladea-Bold.ttf'))
  doc.registerFont('serifi', path.join(FONT_DIR, 'Caladea-Italic.ttf'))

  const logoWhite = img('the5th-global-logo-white.png')
  const logoPurple = img('the5th-global-logo-plum.png')

  let pageNo = 0
  let y = 0
  const text = (s: string, x: number, yy: number, o: { font?: string; size?: number; color?: string; width?: number; align?: 'left' | 'center' | 'right'; lineGap?: number; spacing?: number } = {}) => {
    doc.font(o.font || 'body').fontSize(o.size || 10.5).fillColor(o.color || C.body)
    doc.text(s, x, yy, { width: o.width, align: o.align, lineGap: o.lineGap ?? 3, characterSpacing: o.spacing })
  }
  const heightOf = (s: string, width: number, font = 'body', size = 10.5, lineGap = 3) => { doc.font(font).fontSize(size); return doc.heightOfString(s, { width, lineGap }) }

  function newPage(kind: 'light' | 'dark' = 'light', title?: string) {
    doc.addPage({ size: [W, H], margin: 0 })
    pageNo += 1
    doc.rect(0, 0, W, H).fill(kind === 'dark' ? C.night : C.cream)
    if (kind === 'light') {
      doc.rect(0, 0, W, 5).fill(C.gold)
      // call promo strip on every interior page
      doc.roundedRect(M, H - 88, W - M * 2, 32, 16).fill(C.plum)
      text('Ready to remove your block?', M + 20, H - 77, { font: 'semi', size: 9.5, color: C.white, width: 200 })
      text(FREE ? 'Free call  \u00B7  Free 16-page plan' : `60-minute call  \u00B7  ${PRICE}  \u00B7  7-day guarantee`, M + 196, H - 76.5, { size: 8.2, color: '#CFC6DA', width: W - M * 2 - 196 - 140, align: 'left' })
      doc.roundedRect(W - M - 130, H - 84, 122, 24, 12).fill(C.gold)
      text('Book my call  \u2192', W - M - 130, H - 77, { font: 'bold', size: 9, color: C.night, width: 122, align: 'center' })
      doc.link(M, H - 88, W - M * 2, 32, book)
      doc.rect(M, H - 46, W - M * 2, 0.6).fill(C.line)
      text('THE5TH GLOBAL CONSULTING', M, H - 34, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
      text(`Income Blocker Profile™  ·  ${first}  ·  ${r.profileId}`, M, H - 34, { size: 7.5, color: C.muted, width: W - M * 2, align: 'right' })
      text(String(pageNo), W / 2 - 10, H - 34, { size: 7.5, color: C.muted, width: 20, align: 'center' })
      if (title) {
        text(title.toUpperCase(), M, 40, { font: 'semi', size: 8, color: C.goldDeep, spacing: 2 })
        doc.rect(M, 56, 28, 1.6).fill(C.gold)
      }
      y = 76
    } else y = 0
  }
  const need = (h: number, title?: string) => { if (y + h > H - 100) newPage('light', title) }

  const h1 = (s: string, size = 25) => {
    text(s, M, y, { font: 'serifb', size, color: C.ink, width: W - M * 2, lineGap: 1 })
    y += heightOf(s, W - M * 2, 'serifb', size, 1) + 8
  }
  const para = (s: string, o: { size?: number; color?: string; font?: string; width?: number; x?: number; gap?: number } = {}) => {
    const x = o.x ?? M, w = o.width ?? W - M * 2, size = o.size ?? 10.5
    need(heightOf(s, w, o.font || 'body', size) + 4)
    text(s, x, y, { font: o.font, size, color: o.color || C.body, width: w })
    y += heightOf(s, w, o.font || 'body', size) + (o.gap ?? 8)
  }
  const label = (s: string, color = C.goldDeep) => { need(24); text(s.toUpperCase(), M, y, { font: 'semi', size: 8, color, spacing: 1.8 }); y += 16 }
  const card = (x: number, yy: number, w: number, h: number, fill = C.card) => {
    doc.roundedRect(x, yy, w, h, 9).fill(fill)
    doc.roundedRect(x, yy, w, h, 9).lineWidth(0.7).strokeColor(C.line).stroke()
  }

  /* ───────── 1. COVER ───────── */
  newPage('dark')
  // soft gold glow
  const g = doc.radialGradient(W * 0.78, 190, 0, W * 0.78, 190, 360)
  g.stop(0, '#4A2A5A', 0.9).stop(1, C.night, 0)
  doc.rect(0, 0, W, H).fill(g)
  doc.rect(M, 64, 34, 1.6).fill(C.gold)
  if (logoWhite) { try { doc.image(logoWhite, M, 84, { height: 38 }) } catch { /* ignore */ } } else text('THE5TH', M, 90, { font: 'serifb', size: 22, color: C.white })
  text('INCOME BLOCKER PROFILE™', M, 250, { font: 'semi', size: 10, color: C.goldLight, spacing: 3.5 })
  text(`${first},`, M, 276, { font: 'serif', size: 30, color: '#E9E2F0', width: W - M * 2 })
  text('you are', M, 314, { font: 'serifi', size: 30, color: C.goldLight, width: W - M * 2 })
  text(P.archetype, M, 352, { font: 'serifb', size: 46, color: C.white, width: W - M * 2, lineGap: 0 })
  const tl = heightOf(P.archetype, W - M * 2, 'serifb', 46, 0)
  text(P.tagline, M, 352 + tl + 18, { size: 13, color: '#CFC6DA', width: 400, lineGap: 5 })
  // profile chips
  const chips: [string, string][] = [['PROFILE ID', r.profileId], ['INTENSITY', `${r.overall}/100  ${BAND_LABEL[r.band]}`], ['PAIRED WITH', S.name]]
  let cx = M
  const cy = 600
  for (const [k, v] of chips) {
    const cw = Math.max(120, doc.font('semi').fontSize(11).widthOfString(v) + 34)
    doc.roundedRect(cx, cy, cw, 52, 8).lineWidth(0.8).strokeColor('#5C4670').stroke()
    text(k, cx + 17, cy + 12, { font: 'semi', size: 6.8, color: C.gold, spacing: 1.6 })
    text(v, cx + 17, cy + 27, { font: 'semi', size: 11, color: C.white })
    cx += cw + 12
  }
  text(FREE ? 'Your next step: a free one-to-one call and a free 16-page plan. No obligation to buy.' : `Book your 60-minute call with both founders: ${PRICE}, 7-day money-back guarantee.`, M, H - 112, { font: 'semi', size: 9.5, color: C.goldLight, width: W - M * 2 })
  doc.link(M, H - 114, 420, 16, book)
  text(`Prepared for ${name || first}  ·  ${dateStr}`, M, H - 82, { size: 9, color: '#A99BB8' })
  text('Based entirely on the 19 answers you gave. Confidential: this report is yours alone.', M, H - 66, { size: 8.5, color: '#8C7FA0' })

  /* ───────── 2. YOUR PROFILE AT A GLANCE ───────── */
  newPage('light', 'Your profile at a glance')
  h1('Six blockers. One that matters most.')
  para(`This profile measures how strongly six common income blockers are showing up in your business right now, from 0 to 100. A higher score means that blocker is costing you more. Your scores come from how you answered, so they describe where you are today, not who you are.`, { gap: 14 })

  // overall gauge card
  need(112)
  card(M, y, W - M * 2, 100, C.card)
  const gx = M + 24, gy = y + 20
  text('OVERALL INTENSITY', gx, gy, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(String(r.overall), gx, gy + 14, { font: 'serifb', size: 46, color: BAND_COLOR[r.band], lineGap: 0 })
  text(`${BAND_LABEL[r.band]} range`, gx + 78, gy + 36, { font: 'semi', size: 12, color: BAND_COLOR[r.band] })
  // band scale
  const sx = M + 210, sw = W - M * 2 - 234, sy = y + 56
  const segs: Band[] = ['low', 'moderate', 'high', 'critical']
  const cuts = [0, 40, 60, 78, 100]
  segs.forEach((b, i) => {
    const x0 = sx + (cuts[i] / 100) * sw, w0 = ((cuts[i + 1] - cuts[i]) / 100) * sw
    doc.rect(x0, sy, w0 - 1.5, 9).fill(BAND_COLOR[b])
    text(BAND_LABEL[b], x0, sy + 15, { size: 7, color: C.muted, width: w0, align: 'center' })
  })
  const mx = sx + (r.overall / 100) * sw
  doc.polygon([mx - 5, sy - 11], [mx + 5, sy - 11], [mx, sy - 2]).fill(C.ink)
  text('You are here', mx - 40, sy - 24, { font: 'semi', size: 7.5, color: C.ink, width: 80, align: 'center' })
  y += 116

  label('Your six blocker scores')
  for (const id of r.order) {
    need(40)
    const b = BLOCKERS[id], v = r.intensities[id], bd = bandOf(v)
    const isP = id === r.primary, isS = id === r.secondary
    text(b.name, M, y, { font: isP ? 'bold' : 'semi', size: 11, color: C.ink })
    if (isP || isS) text(isP ? 'PRIMARY' : 'SECONDARY', M + 100, y + 2, { font: 'semi', size: 6.8, color: isP ? C.goldDeep : C.muted, spacing: 1.4 })
    text(`${v}  ·  ${BAND_LABEL[bd]}`, M, y, { font: 'semi', size: 10, color: BAND_COLOR[bd], width: W - M * 2, align: 'right' })
    doc.roundedRect(M, y + 17, W - M * 2, 7, 3.5).fill('#EFE8D6')
    doc.roundedRect(M, y + 17, Math.max(7, ((W - M * 2) * v) / 100), 7, 3.5).fill(BAND_COLOR[bd])
    y += 38
  }
  y += 4
  need(70)
  card(M, y, W - M * 2, 62, '#F4ECD3')
  text('THE PAIRING', M + 18, y + 14, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(r.pair, M + 18, y + 28, { size: 10, color: C.body, width: W - M * 2 - 36 })
  y += 78

  /* ───────── 3. MINDSET MAP ───────── */
  newPage('light', 'Your mindset map')
  h1('How you relate to money, worth and risk.')
  para('Four mindset scales sit underneath the six blockers. Here a higher score is healthier. They explain why a blocker shows up, and they are usually where lasting change begins.', { gap: 14 })
  for (const d of DIM_IDS) {
    const v = r.dims[d], band = dimBandOf(v)
    const copy = DIM_COPY[d]
    const txt = copy[band]
    const hh = 30 + heightOf(copy.what, W - M * 2 - 44, 'body', 9.5) + heightOf(txt, W - M * 2 - 44, 'med', 10) + 36
    need(hh + 10)
    card(M, y, W - M * 2, hh)
    text(copy.name, M + 22, y + 16, { font: 'bold', size: 12, color: C.ink })
    text(`${v}  ·  ${band === 'attention' ? 'Needs attention' : band === 'developing' ? 'Developing' : 'Strong'}`, M + 22, y + 16, { font: 'semi', size: 10, color: DIM_BAND_COLOR[band], width: W - M * 2 - 44, align: 'right' })
    doc.roundedRect(M + 22, y + 36, W - M * 2 - 44, 6, 3).fill('#EFE8D6')
    doc.roundedRect(M + 22, y + 36, Math.max(6, ((W - M * 2 - 44) * v) / 100), 6, 3).fill(DIM_BAND_COLOR[band])
    let iy = y + 54
    text(copy.what, M + 22, iy, { size: 9.5, color: C.muted, width: W - M * 2 - 44 })
    iy += heightOf(copy.what, W - M * 2 - 44, 'body', 9.5) + 6
    text(txt, M + 22, iy, { font: 'med', size: 10, color: C.body, width: W - M * 2 - 44 })
    y += hh + 12
  }

  /* ───────── 5. DEEP DIVE ───────── */
  newPage('light', `Your primary blocker: ${P.name}`)
  h1(P.archetype)
  P.whatItIs.forEach((p) => para(p))
  y += 4
  label('You might recognise this')
  for (const s of P.signs) { need(24); doc.circle(M + 4, y + 6, 2.2).fill(C.gold); para(s, { x: M + 18, width: W - M * 2 - 18, gap: 4 }) }
  y += 6
  need(100)
  const half = (W - M * 2 - 14) / 2
  const hWhy = Math.max(heightOf(P.why, half - 32, 'body', 9.8), heightOf(P.costs, half - 32, 'body', 9.8)) + 46
  card(M, y, half, hWhy); card(M + half + 14, y, half, hWhy)
  text('WHY IT EXISTS', M + 16, y + 14, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(P.why, M + 16, y + 30, { size: 9.8, width: half - 32 })
  text('WHAT IT QUIETLY COSTS', M + half + 30, y + 14, { font: 'semi', size: 7.5, color: '#B0452F', spacing: 1.6 })
  text(P.costs, M + half + 30, y + 30, { size: 9.8, width: half - 32 })
  y += hWhy + 18
  label('Three shifts that change it')
  P.shifts.forEach((s, i) => {
    need(34)
    doc.circle(M + 9, y + 8, 9).fill(C.plum)
    text(String(i + 1), M, y + 3.5, { font: 'bold', size: 9.5, color: C.goldLight, width: 18, align: 'center' })
    para(s, { x: M + 28, width: W - M * 2 - 28, gap: 8 })
  })

  /* ───────── 4. STRENGTHS, BLIND SPOTS, SIGNALS ───────── */
  y += 10
  need(70, 'What your answers reveal')
  label('What is already working for you')
  for (const s of r.strengths.slice(0, 3)) { need(34); doc.circle(M + 4, y + 6, 2.6).fill(C.gold); para(s, { x: M + 18, width: W - M * 2 - 18, gap: 6 }) }
  if (r.blindSpots.length) {
    y += 6
    label('Blind spots in your own answers')
    for (const s of r.blindSpots.slice(0, 2)) { need(40); doc.circle(M + 4, y + 6, 2.6).fill('#D4692F'); para(s, { x: M + 18, width: W - M * 2 - 18, gap: 6 }) }
  }
  if (r.signals.length) {
    y += 6
    label('In your own words')
    for (const s of r.signals.slice(0, 3)) { need(30); text('“', M, y - 4, { font: 'serifb', size: 22, color: C.gold }); para(s, { x: M + 18, width: W - M * 2 - 18, font: 'serifi', size: 11, gap: 6 }) }
  }

  /* ───────── 6. YOUR NUMBERS + NEXT MOVE ───────── */
  y += 18
  need(230, 'Your numbers and your next move')
  h1('The gap between where you are and where you want to be.')
  need(150)
  card(M, y, W - M * 2, 120)
  const cw3 = (W - M * 2) / 3
  const nums: [string, string, string][] = [
    ['NOW (per month)', money(r.local.current), C.ink],
    ['YOUR TARGET', money(r.local.target), C.goldDeep],
    ['MONTHLY GAP', money(r.local.monthly), '#B0452F'],
  ]
  nums.forEach(([k, v, col], i) => {
    const nx = M + i * cw3
    text(k, nx + 22, y + 22, { font: 'semi', size: 7.5, color: C.muted, spacing: 1.4 })
    text(v, nx + 22, y + 38, { font: 'serifb', size: 28, color: col, lineGap: 0 })
  })
  doc.rect(M + 22, y + 88, W - M * 2 - 44, 0.6).fill(C.line)
  text(`Left unchanged, that is about ${money(r.local.yearly)} a year of income you are capable of earning and are not.`, M + 22, y + 98, { size: 9.5, color: C.body, width: W - M * 2 - 44 })
  y += 140
  para(r.incomeLine, { font: 'med', gap: 12 })
  label(`Your next move (${STAGE_LABEL[r.stage] || r.stage})`)
  para(r.stageMove, { gap: 12 })
  label('Where you fit')
  para(`For ${r.nicheLine.who}: ${r.nicheLine.line}`, { gap: 12 })
  need(70)
  card(M, y, W - M * 2, 64, '#F4ECD3')
  text('READINESS TO ACT', M + 18, y + 14, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(`${READY_LABEL[r.readiness]}  ·  ${r.readinessScore}/100`, M + 18, y + 28, { font: 'bold', size: 14, color: C.ink })
  text('Built from your urgency, the time you can give it, and your willingness to invest.', M + 18, y + 47, { size: 8.8, color: C.muted, width: W - M * 2 - 36 })
  y += 80
  if (r.gap.target > 0) {
    para(`You told us you want to reach about ${money(r.local.target)} a month.`, { size: 9.5, color: C.muted })
  }

  /* ───────── 7. QUICK WINS + 7-DAY PLAN ───────── */
  newPage('light', 'Your first seven days')
  h1('Start here. Small, specific, this week.')
  label('Three quick wins')
  P.wins.forEach((s, i) => {
    need(34)
    doc.roundedRect(M, y, 20, 20, 5).fill(C.gold)
    text(String(i + 1), M, y + 5.5, { font: 'bold', size: 10, color: C.night, width: 20, align: 'center' })
    para(s, { x: M + 32, width: W - M * 2 - 32, font: 'med', gap: 10 })
  })
  y += 6
  label('Your 7-day plan')
  P.plan.forEach((d) => {
    const hh = Math.max(46, heightOf(d.task, W - M * 2 - 112, 'body', 9.6) + 30)
    need(hh + 8)
    card(M, y, W - M * 2, hh)
    doc.roundedRect(M, y, 70, hh, 9).fill(C.plum)
    doc.rect(M + 40, y, 30, hh).fill(C.plum)
    text(d.day.toUpperCase(), M + 8, y + hh / 2 - 5, { font: 'semi', size: 8.5, color: C.goldLight, width: 54, align: 'center', spacing: 1.2 })
    text(d.title, M + 88, y + 10, { font: 'bold', size: 10.5, color: C.ink })
    text(d.task, M + 88, y + 25, { size: 9.6, color: C.body, width: W - M * 2 - 112 })
    y += hh + 7
  })

  /* ───────── 8. BOOK YOUR CALL ───────── */
  newPage('dark')
  const g2 = doc.radialGradient(W * 0.2, 120, 0, W * 0.2, 120, 380)
  g2.stop(0, '#43244F', 0.9).stop(1, C.night, 0)
  doc.rect(0, 0, W, H).fill(g2)
  doc.rect(M, 60, 34, 1.6).fill(C.gold)
  text('YOUR NEXT STEP', M, 76, { font: 'semi', size: 9, color: C.goldLight, spacing: 3 })
  text('A report finds the block.', M, 104, { font: 'serif', size: 30, color: '#E9E2F0', width: W - M * 2, lineGap: 0 })
  text(FREE ? 'A free call shows you how to move it.' : 'A 60-minute call removes it.', M, 142, { font: 'serifb', size: 30, color: C.goldLight, width: W - M * 2, lineGap: 0 })
  const pitch = `${first}, your main blocker is ${P.name}, and your second is ${S.name}. On your call, ${FREE ? 'Indrodip Ghosh will open' : 'Indrodip Ghosh and Manisha Satpute open'} this exact profile (${r.profileId}), look at your real numbers, and ${FREE ? 'write you a free 16-page plan' : 'build the plan with you'}. Two people can share the same score and need different next steps. That is what the call is for.`
  text(pitch, M, 200, { size: 11.5, color: '#CFC6DA', width: W - M * 2, lineGap: 6 })
  const py = 200 + heightOf(pitch, W - M * 2, 'body', 11.5, 6) + 26
  text('ON YOUR CALL WE WILL', M, py, { font: 'semi', size: 8, color: C.gold, spacing: 2 })
  let ly = py + 22
  const items = [...P.audit, FREE ? 'Write you a free 16-page plan, yours to keep' : 'Leave you with a written audit and a 100-day roadmap']
  for (const it of items) {
    doc.circle(M + 6, ly + 6, 6).fill(C.gold)
    doc.lineWidth(1.6).strokeColor(C.night).moveTo(M + 3, ly + 6).lineTo(M + 5.5, ly + 8.5).lineTo(M + 9.5, ly + 3.5).stroke()
    text(it, M + 24, ly, { size: 11, color: C.white, width: W - M * 2 - 24, lineGap: 4 })
    ly += heightOf(it, W - M * 2 - 24, 'body', 11, 4) + 12
  }
  // booking card
  const by = Math.max(ly + 22, 520)
  doc.roundedRect(M, by, W - M * 2, 146, 12).fill('#2A1736')
  doc.roundedRect(M, by, W - M * 2, 146, 12).lineWidth(1).strokeColor(C.gold).stroke()
  text(FREE ? 'FREE ONE-TO-ONE CALL AND PLAN' : 'PRIVATE BUSINESS AUDIT CALL', M + 26, by + 22, { font: 'semi', size: 8, color: C.gold, spacing: 2 })
  text(PRICE, M + 26, by + 40, { font: 'serifb', size: 40, color: C.white, lineGap: 0 })
  text(FREE ? 'One-to-one with Indrodip.\nNo credit card. No obligation to buy. You keep the plan either way.' : '60 minutes with both founders.\n7-day money-back guarantee. You keep the written audit either way.', M + 26, by + 92, { size: 9, color: '#BDB1CB', width: 270, lineGap: 4 })
  // button
  const bx = W - M - 232, bY = by + 40, bw = 206, bh = 48
  doc.roundedRect(bx, bY, bw, bh, 24).fill(C.gold)
  text('Book my call  →', bx, bY + 17, { font: 'bold', size: 13, color: C.night, width: bw, align: 'center' })
  doc.link(bx, bY, bw, bh, book)
  text('Tap the button, or open:', bx - 10, bY + bh + 12, { size: 7.5, color: '#9C8FB0', width: bw + 20, align: 'center' })
  text(`${SITE.replace('https://', '')}/quiz`, bx - 10, bY + bh + 24, { font: 'semi', size: 8, color: C.goldLight, width: bw + 20, align: 'center', lineGap: 0 })
  doc.link(bx - 10, bY + bh + 22, bw + 20, 14, `${SITE}/quiz/report?r=${r.code}&n=${encodeURIComponent(first)}`)
  if (logoWhite) { try { doc.image(logoWhite, M, H - 96, { height: 26 }) } catch { /* ignore */ } }
  text('Educational only, based on the answers you gave. Not a guarantee of results, and not therapy, medical, legal or financial advice.', M, H - 56, { size: 7.8, color: '#8C7FA0', width: W - M * 2 })
  void logoPurple

  doc.end()
  return done
}
