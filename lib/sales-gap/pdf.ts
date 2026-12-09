/* Sales Gap Report PDF. Server-side pdfkit, deterministic, no AI.
   Shows the full diagnosis of the biggest leak and a partial view of the rest; the
   fixes and scripts stay locked behind the Sales Gap Call. Locked content is drawn
   as placeholder bars only: the hidden text is never written into the file. */
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'
import { DIMS, BAND_NOTE } from './content'
import { bookUrl, BAND_LABEL, BAND_COLOR, DIM_BAND_LABEL, DIM_BAND_COLOR, SITE } from './config'
import { TARGET_CLOSE, TARGET_SHOW, type Result } from './engine'
import type { DimId } from './questions'

const ROOT = process.cwd()
const FONT_DIR = path.join(ROOT, 'lib', 'quiz', 'fonts')
const IMG_DIR = path.join(ROOT, 'public', 'images')
const C = { night: '#150C1B', plum: '#231029', plum2: '#33193D', gold: '#C9A84C', goldDeep: '#A8892F', goldLight: '#E8CF7A', cream: '#FBF8F1', ink: '#1B1226', body: '#3A3446', muted: '#6F687D', line: '#E6DDC8', card: '#FFFFFF', white: '#FFFFFF', lock: '#EFE9F5', bar: '#D9D0E4' }
const W = 612, H = 792, M = 54

const img = (n: string): Buffer | null => { try { return fs.readFileSync(path.join(IMG_DIR, n)) } catch { return null } }
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

export interface PdfInput { name: string; result: Result; date?: Date }

export async function buildSalesGapPdf({ name, result: r, date = new Date() }: PdfInput): Promise<Buffer> {
  const first = (name || '').trim().split(' ')[0] || 'You'
  const book = bookUrl('pdf')
  const dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const P = DIMS[r.primary], S = DIMS[r.secondary]

  const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: false, bufferPages: false,
    info: { Title: `${first}'s Sales Gap Report`, Author: 'The5th Global Consulting', Subject: 'Sales Gap Report' } })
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

  let pageNo = 0
  let y = 0
  let curTitle = ''
  type TO = { font?: string; size?: number; color?: string; width?: number; align?: 'left' | 'center' | 'right'; lineGap?: number; spacing?: number }
  const text = (s: string, x: number, yy: number, o: TO = {}) => {
    doc.font(o.font || 'body').fontSize(o.size || 10.5).fillColor(o.color || C.body)
    doc.text(s, x, yy, { width: o.width, align: o.align, lineGap: o.lineGap ?? 3, characterSpacing: o.spacing })
  }
  const hOf = (s: string, width: number, font = 'body', size = 10.5, lineGap = 3) => { doc.font(font).fontSize(size); return doc.heightOfString(s, { width, lineGap }) }

  function newPage(kind: 'light' | 'dark' = 'light', title?: string) {
    doc.addPage({ size: [W, H], margin: 0 })
    pageNo += 1
    doc.rect(0, 0, W, H).fill(kind === 'dark' ? C.night : C.cream)
    if (kind === 'light') {
      doc.rect(0, 0, W, 5).fill(C.gold)
      doc.roundedRect(M, H - 88, W - M * 2, 32, 16).fill(C.plum)
      text('Want the full fix plan?', M + 20, H - 77, { font: 'semi', size: 9.5, color: C.white, width: 200 })
      text('Book a Sales Gap Call to unlock the locked parts', M + 168, H - 76.5, { size: 8.2, color: '#CFC6DA', width: W - M * 2 - 168 - 140 })
      doc.roundedRect(W - M - 130, H - 84, 122, 24, 12).fill(C.gold)
      text('Book my call  →', W - M - 130, H - 77, { font: 'bold', size: 9, color: C.night, width: 122, align: 'center' })
      doc.link(M, H - 88, W - M * 2, 32, book)
      doc.rect(M, H - 46, W - M * 2, 0.6).fill(C.line)
      text('THE5TH GLOBAL CONSULTING', M, H - 34, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
      text(`Sales Gap Report  ·  ${first}`, M, H - 34, { size: 7.5, color: C.muted, width: W - M * 2, align: 'right' })
      text(String(pageNo), W / 2 - 10, H - 34, { size: 7.5, color: C.muted, width: 20, align: 'center' })
      if (title) {
        curTitle = title
        text(title.toUpperCase(), M, 40, { font: 'semi', size: 8, color: C.goldDeep, spacing: 2 })
        doc.rect(M, 56, 28, 1.6).fill(C.gold)
      }
      y = 76
    } else y = 0
  }
  const need = (h: number) => { if (y + h > H - 104) newPage('light', curTitle) }

  const h1 = (s: string, size = 25) => { need(size + 20); text(s, M, y, { font: 'serifb', size, color: C.ink, width: W - M * 2, lineGap: 1 }); y += hOf(s, W - M * 2, 'serifb', size, 1) + 8 }
  const para = (s: string, o: { size?: number; color?: string; font?: string; width?: number; x?: number; gap?: number } = {}) => {
    const x = o.x ?? M, w = o.width ?? W - M * 2, size = o.size ?? 10.5
    const h = hOf(s, w, o.font || 'body', size)
    need(h + 4)
    text(s, x, y, { font: o.font, size, color: o.color || C.body, width: w })
    y += h + (o.gap ?? 8)
  }
  const label = (s: string, color = C.goldDeep) => { need(26); text(s.toUpperCase(), M, y, { font: 'semi', size: 8, color, spacing: 1.8 }); y += 16 }
  const bullets = (items: string[]) => {
    for (const it of items) {
      const h = hOf(it, W - M * 2 - 18)
      need(h + 6)
      doc.circle(M + 4, y + 6, 2).fill(C.gold)
      text(it, M + 16, y, { width: W - M * 2 - 18 })
      y += h + 6
    }
    y += 4
  }
  const card = (x: number, yy: number, w: number, h: number, fill = C.card) => {
    doc.roundedRect(x, yy, w, h, 9).fill(fill)
    doc.roundedRect(x, yy, w, h, 9).lineWidth(0.7).strokeColor(C.line).stroke()
  }

  /* A locked block: titles are shown as teasers, the content is placeholder bars. */
  function lockBlock(heading: string, titles: string[]) {
    const w = W - M * 2
    const rows = titles.map((t) => hOf(t, w - 70, 'semi', 10, 2) + 26)
    const h = 44 + rows.reduce((a, b) => a + b, 0) + 40
    need(h + 8)
    doc.roundedRect(M, y, w, h, 10).fill(C.lock)
    doc.roundedRect(M, y, w, h, 10).lineWidth(1).dash(4, { space: 3 }).strokeColor(C.gold).stroke().undash()
    // padlock
    doc.roundedRect(M + 20, y + 20, 14, 10, 2).fill(C.goldDeep)
    doc.lineWidth(1.6).strokeColor(C.goldDeep).roundedRect(M + 22.5, y + 12, 9, 10, 4).stroke()
    text(heading.toUpperCase(), M + 46, y + 18, { font: 'semi', size: 8, color: C.goldDeep, spacing: 1.6, width: w - 60 })
    let yy = y + 44
    titles.forEach((t, i) => {
      text(t, M + 20, yy, { font: 'semi', size: 10, color: C.ink, width: w - 70, lineGap: 2 })
      const th = hOf(t, w - 70, 'semi', 10, 2)
      doc.roundedRect(M + 20, yy + th + 3, (w - 40) * 0.92, 4, 2).fill(C.bar)
      doc.roundedRect(M + 20, yy + th + 11, (w - 40) * (i % 2 ? 0.58 : 0.74), 4, 2).fill(C.bar)
      yy += rows[i]
    })
    doc.roundedRect(M + 20, yy + 2, 200, 24, 12).fill(C.gold)
    text('Unlock on your call  →', M + 20, yy + 9, { font: 'bold', size: 9, color: C.night, width: 200, align: 'center' })
    doc.link(M + 20, yy + 2, 200, 24, book)
    y += h + 12
  }

  function bandPill(x: number, yy: number, label: string, color: string) {
    const w = doc.font('semi').fontSize(8).widthOfString(label.toUpperCase()) + label.length * 0.8 + 22
    doc.roundedRect(x, yy, w, 18, 9).fill(color)
    text(label.toUpperCase(), x, yy + 5, { font: 'semi', size: 8, color: C.white, width: w, align: 'center', spacing: 0.8 })
    return w
  }

  /* 1. COVER */
  newPage('dark')
  const g = doc.radialGradient(W * 0.78, 190, 0, W * 0.78, 190, 360)
  g.stop(0, '#4A2A5A', 0.9).stop(1, C.night, 0)
  doc.rect(0, 0, W, H).fill(g)
  doc.rect(M, 64, 34, 1.6).fill(C.gold)
  if (logoWhite) { try { doc.image(logoWhite, M, 84, { height: 38 }) } catch { /* ignore */ } } else text('THE5TH', M, 90, { font: 'serifb', size: 22, color: C.white })
  text('SALES GAP REPORT', M, 230, { font: 'semi', size: 10, color: C.goldLight, spacing: 3.5 })
  text(`${first}, your sales score is`, M, 256, { font: 'serif', size: 26, color: '#E9E2F0', width: W - M * 2 })
  text(String(r.pct), M, 296, { font: 'serifb', size: 110, color: C.white, width: 300, lineGap: 0 })
  text('/ 100', M + 190, 372, { font: 'serif', size: 26, color: '#A99BB8' })
  bandPill(M, 440, BAND_LABEL[r.band], BAND_COLOR[r.band])
  text(`Your biggest leak: ${P.archetype}`, M, 480, { font: 'serifb', size: 24, color: C.goldLight, width: W - M * 2 })
  text(P.tagline, M, 516, { size: 12.5, color: '#CFC6DA', width: 400, lineGap: 5 })
  text('Based on the 25 answers you gave. Your report shows exactly where sales are leaking and which fix to start with.', M, 590, { size: 10, color: '#A99BB8', width: 420, lineGap: 4 })
  text(`Book your Sales Gap Call to unlock the full fix plan: ${book.split('?')[0].replace('https://', '')}`, M, H - 112, { font: 'semi', size: 9.5, color: C.goldLight, width: W - M * 2 })
  doc.link(M, H - 114, 460, 16, book)
  text(`Prepared for ${name || first}  ·  ${dateStr}`, M, H - 82, { size: 9, color: '#A99BB8' })
  text('Based entirely on your answers. Educational only, not a guarantee of results. Confidential: this report is yours alone.', M, H - 66, { size: 8.5, color: '#8C7FA0', width: W - M * 2 })

  /* 2. SNAPSHOT */
  newPage('light', 'Your snapshot')
  h1('Where your sales are leaking')
  para(BAND_NOTE[r.band], { size: 11.5, color: C.body })
  y += 6
  label('Your six sales areas, weakest first')
  for (const id of r.order) {
    const d = r.dims[id], dm = DIMS[id]
    need(50)
    text(dm.name, M, y, { font: 'semi', size: 11, color: C.ink, width: 280 })
    text(`${d.pct}%`, W - M - 60, y, { font: 'bold', size: 11, color: C.ink, width: 60, align: 'right' })
    doc.roundedRect(M, y + 16, W - M * 2, 7, 3.5).fill('#EDE6D6')
    doc.roundedRect(M, y + 16, Math.max(8, (W - M * 2) * d.pct / 100), 7, 3.5).fill(DIM_BAND_COLOR[d.band])
    bandPill(M, y + 28, DIM_BAND_LABEL[d.band], DIM_BAND_COLOR[d.band])
    y += 54
  }
  y += 2
  need(146)
  const cw = (W - M * 2 - 14) / 2
  card(M, y, cw, 130, C.plum); card(M + cw + 14, y, cw, 130, C.white)
  text('LEAK 1: START HERE', M + 18, y + 16, { font: 'semi', size: 7.5, color: C.gold, spacing: 1.6 })
  text(P.archetype, M + 18, y + 34, { font: 'serifb', size: 19, color: C.white, width: cw - 36 })
  text(P.name, M + 18, y + 62, { size: 9.5, color: '#CFC6DA', width: cw - 36 })
  text(`${r.dims[r.primary].pct}% strength. The weakest part of your sales process, and where the biggest gain sits.`, M + 18, y + 82, { size: 9, color: '#B7ACC6', width: cw - 36 })
  text('LEAK 2: NEXT', M + cw + 32, y + 16, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(S.archetype, M + cw + 32, y + 34, { font: 'serifb', size: 19, color: C.ink, width: cw - 36 })
  text(S.name, M + cw + 32, y + 62, { size: 9.5, color: C.muted, width: cw - 36 })
  text(`${r.dims[r.secondary].pct}% strength. Fix this once the first leak is moving.`, M + cw + 32, y + 82, { size: 9, color: C.muted, width: cw - 36 })
  y += 146

  /* 3. NUMBERS */
  const n = r.numbers
  newPage('light', 'Your sales numbers')
  h1('What your numbers say')
  para('This is built only from the ranges you picked. It is an illustration of where the money is, not an accounting figure.', { size: 10.5, color: C.muted })
  y += 4
  const steps: [string, string][] = [['Calls booked / month', String(n.bookings)], ['Show-up rate', `${n.showPct}%`], ['Close rate', `${n.closePct}%${n.closeUntracked ? '*' : ''}`], ['Offer price', money(n.price)]]
  const bw = (W - M * 2 - 3 * 10) / 4
  steps.forEach(([k, v], i) => {
    const x = M + i * (bw + 10)
    card(x, y, bw, 62)
    text(k.toUpperCase(), x + 12, y + 12, { font: 'semi', size: 6.8, color: C.goldDeep, spacing: 1, width: bw - 20 })
    text(v, x + 12, y + 30, { font: 'serifb', size: 22, color: C.ink, width: bw - 20 })
  })
  y += 80
  card(M, y, W - M * 2, 96, C.plum)
  text('CURRENT ESTIMATE', M + 22, y + 16, { font: 'semi', size: 7.5, color: C.gold, spacing: 1.6 })
  text(`${n.closed} clients a month  ·  about ${money(n.revenue)} in sales`, M + 22, y + 34, { font: 'serifb', size: 20, color: C.white, width: W - M * 2 - 44 })
  text(`Calls booked x show-up rate x close rate x price. Working targets for comparison: ${TARGET_SHOW}% show-up and ${TARGET_CLOSE}% close. These are planning targets, not industry statistics.`, M + 22, y + 62, { size: 9, color: '#CFC6DA', width: W - M * 2 - 44, lineGap: 3 })
  y += 114
  card(M, y, W - M * 2, 70, C.white)
  text('ESTIMATED MONTHLY GAP TO THOSE TARGETS', M + 22, y + 14, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(n.gap > 0 ? `About ${money(n.gap)} a month` : 'You are at or above both targets', M + 22, y + 32, { font: 'serifb', size: 22, color: n.gap > 0 ? '#BE3E3E' : '#4F9A72', width: W - M * 2 - 44 })
  y += 90
  label('Three levers, each shown on its own (they are not additive)')
  const lever = (t: string, v: number, d: string) => {
    need(54)
    card(M, y, W - M * 2, 46)
    text(t, M + 18, y + 10, { font: 'semi', size: 10.5, color: C.ink, width: 330 })
    text(d, M + 18, y + 26, { size: 8.8, color: C.muted, width: 340 })
    text(v > 0 ? `+${money(v)}/mo` : 'On target', W - M - 150, y + 14, { font: 'serifb', size: 17, color: v > 0 ? C.goldDeep : '#4F9A72', width: 132, align: 'right' })
    y += 54
  }
  lever('Raise show-ups', n.showGain, `Move from ${n.showPct}% to ${Math.max(n.showPct, TARGET_SHOW)}%.`)
  lever('Raise your close rate', n.closeGain, `Move from ${n.closePct}% to ${Math.max(n.closePct, TARGET_CLOSE)}%.`)
  lever('Add five more calls a month', n.volumeGain, 'Same show-up and close rate, five more booked conversations.')
  if (n.closeUntracked) para('* You said you do not track your close rate, so 10% is assumed. Tracking it is your first job: you cannot improve a number you cannot see.', { size: 9, color: C.muted })

  /* 4. PRIMARY LEAK (full) */
  newPage('light', 'Leak 1: your biggest gap')
  text(P.archetype, M, y, { font: 'serifb', size: 32, color: C.ink, width: W - M * 2 }); y += 42
  bandPill(M, y, `${P.name}: ${r.dims[r.primary].pct}%`, DIM_BAND_COLOR[r.dims[r.primary].band]); y += 30
  para(P.tagline, { font: 'serifi', size: 15, color: C.goldDeep, gap: 12 })
  label('What this area covers'); para(P.what)
  label('What your answers say'); para(P[r.dims[r.primary].band])
  label('Why it costs you sales'); para(P.cost)
  label('Signs you probably recognise'); bullets(P.signs)
  const pf = r.flags.filter((f) => f.dim === r.primary)
  if (pf.length) {
    label('Answers that flagged this leak')
    for (const f of pf) {
      const h = hOf(f.text, W - M * 2 - 36, 'body', 9.5) + hOf(f.answer, W - M * 2 - 36, 'semi', 9) + 28
      need(h + 8)
      card(M, y, W - M * 2, h)
      doc.rect(M, y + 6, 3, h - 12).fill(C.gold)
      text(`You answered: ${f.answer}`, M + 18, y + 10, { font: 'semi', size: 9, color: C.ink, width: W - M * 2 - 36 })
      text(f.text, M + 18, y + 12 + hOf(f.answer, W - M * 2 - 36, 'semi', 9), { size: 9.5, color: C.body, width: W - M * 2 - 36 })
      y += h + 8
    }
  }
  label('Two fixes you can start this week')
  for (const f of P.fixes) {
    const h = hOf(f.body, W - M * 2 - 36, 'body', 10) + 36
    need(h + 8)
    card(M, y, W - M * 2, h, C.white)
    text(f.title, M + 18, y + 12, { font: 'semi', size: 11, color: C.ink, width: W - M * 2 - 36 })
    text(f.body, M + 18, y + 30, { size: 10, color: C.body, width: W - M * 2 - 36 })
    y += h + 8
  }
  y += 6
  lockBlock('Locked: the rest of your fix plan for this leak', P.locked)

  /* 5. SECONDARY LEAK (partial) */
  newPage('light', 'Leak 2: fix this next')
  text(S.archetype, M, y, { font: 'serifb', size: 28, color: C.ink, width: W - M * 2 }); y += 38
  bandPill(M, y, `${S.name}: ${r.dims[r.secondary].pct}%`, DIM_BAND_COLOR[r.dims[r.secondary].band]); y += 30
  para(S.tagline, { font: 'serifi', size: 14, color: C.goldDeep, gap: 10 })
  label('What your answers say'); para(S[r.dims[r.secondary].band])
  label('Why it costs you sales'); para(S.cost)
  for (const f of r.flags.filter((x) => x.dim === r.secondary).slice(0, 1)) {
    const h = hOf(f.text, W - M * 2 - 36, 'body', 9.5) + hOf(f.answer, W - M * 2 - 36, 'semi', 9) + 28
    need(h + 8)
    card(M, y, W - M * 2, h)
    doc.rect(M, y + 6, 3, h - 12).fill(C.gold)
    text(`You answered: ${f.answer}`, M + 18, y + 10, { font: 'semi', size: 9, color: C.ink, width: W - M * 2 - 36 })
    text(f.text, M + 18, y + 12 + hOf(f.answer, W - M * 2 - 36, 'semi', 9), { size: 9.5, color: C.body, width: W - M * 2 - 36 })
    y += h + 8
  }
  label('One fix to begin')
  { const f = S.fixes[0]; const h = hOf(f.body, W - M * 2 - 36, 'body', 10) + 36
    need(h + 8); card(M, y, W - M * 2, h, C.white)
    text(f.title, M + 18, y + 12, { font: 'semi', size: 11, color: C.ink, width: W - M * 2 - 36 })
    text(f.body, M + 18, y + 30, { size: 10, color: C.body, width: W - M * 2 - 36 })
    y += h + 14 }
  lockBlock('Locked: more on this leak', S.locked.slice(0, 2))

  /* 6. OTHER AREAS */
  const rest = r.order.slice(2) as DimId[]
  newPage('light', 'The other four areas')
  h1('Everything else, at a glance')
  for (const id of rest) {
    const dm = DIMS[id], d = r.dims[id]
    const body = dm[d.band]
    const flag = r.flags.find((f) => f.dim === id)
    const h = hOf(body, W - M * 2 - 36, 'body', 9.8) + (flag ? hOf(flag.text, W - M * 2 - 36, 'body', 9) + 18 : 0) + 56
    need(h + 10)
    card(M, y, W - M * 2, h)
    text(dm.name, M + 18, y + 14, { font: 'semi', size: 12, color: C.ink, width: 300 })
    bandPill(W - M - 18 - 100, y + 12, `${DIM_BAND_LABEL[d.band]} ${d.pct}%`, DIM_BAND_COLOR[d.band])
    text(body, M + 18, y + 38, { size: 9.8, color: C.body, width: W - M * 2 - 36 })
    if (flag) text(`Watch: ${flag.text}`, M + 18, y + 40 + hOf(body, W - M * 2 - 36, 'body', 9.8), { font: 'med', size: 9, color: C.goldDeep, width: W - M * 2 - 36 })
    y += h + 10
  }

  /* 7. 7-DAY PLAN */
  newPage('light', 'Your first week')
  h1('Your 7-day starter plan')
  para('Three actions you can do now, taken from your biggest leaks. The remaining days are built on your call, because they depend on your offer and numbers.')
  const plan: [string, string][] = [['Day 1', P.fixes[0].title], ['Day 2', P.fixes[1].title], ['Day 3', S.fixes[0].title]]
  plan.forEach(([d, t]) => {
    need(46); card(M, y, W - M * 2, 38, C.white)
    doc.roundedRect(M + 12, y + 9, 46, 20, 10).fill(C.gold)
    text(d.toUpperCase(), M + 12, y + 15, { font: 'bold', size: 8, color: C.night, width: 46, align: 'center', spacing: 1 })
    text(t, M + 72, y + 13, { font: 'semi', size: 10.5, color: C.ink, width: W - M * 2 - 90 })
    y += 46
  })
  y += 6
  lockBlock('Locked: days 4 to 7 and your 30-day plan', ['Day 4 to 5: the two scripts that move your numbers fastest', 'Day 6: your tracking dashboard, set up in 20 minutes', 'Day 7: your 30-day target and how to hit it'])

  /* 8. NEXT STEP */
  newPage('light', 'Your next step')
  h1('From report to plan')
  para('This report shows where the leak is. A conversation shows how to close it for your offer, your market and your numbers.', { size: 11.5 })
  label('On your Sales Gap Call we will')
  bullets([
    `Go through your report line by line, starting with ${P.archetype}.`,
    'Rebuild your discovery and closing flow around your real offer.',
    'Give you the exact scripts for the objections that cost you most.',
    'Set a 30-day target for show-ups, close rate and revenue, with the first three actions.',
  ])
  y += 8
  need(120)
  card(M, y, W - M * 2, 100, C.plum)
  text('BOOK YOUR SALES GAP CALL', M + 24, y + 18, { font: 'semi', size: 8, color: C.gold, spacing: 1.8 })
  text('Turn this report into a plan.', M + 24, y + 36, { font: 'serifb', size: 21, color: C.white, width: W - M * 2 - 48 })
  doc.roundedRect(M + 24, y + 68, 150, 22, 11).fill(C.gold)
  text('Book my call  →', M + 24, y + 74, { font: 'bold', size: 9.5, color: C.night, width: 150, align: 'center' })
  doc.link(M + 24, y + 68, 150, 22, book)
  text(book.split('?')[0].replace('https://', ''), M + 190, y + 74, { size: 9, color: '#CFC6DA', width: W - M * 2 - 214 })
  y += 120
  para(`Questions? Reply to the email this report came with, or visit ${SITE.replace('https://', '')}.`, { size: 9.5, color: C.muted })
  para('This report is educational and based only on the answers you gave. It is not a guarantee of results. Revenue figures are illustrations built from the ranges you selected.', { size: 8.5, color: C.muted })

  doc.end()
  return done
}
