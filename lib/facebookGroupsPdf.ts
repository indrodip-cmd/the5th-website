/* Branded PDF of the 106 Facebook Groups directory. Server-side, deterministic
   (pdfkit + bundled fonts), built from the same data the on-page directory
   renders, so the two always agree. */
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'
import { FACEBOOK_GROUPS } from './facebookGroups'

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://the5thglobal.consulting').replace(/\/$/, '')
const ROOT = process.cwd()
const FONT_DIR = path.join(ROOT, 'lib', 'quiz', 'fonts')
const IMG_DIR = path.join(ROOT, 'public', 'images')

const C = {
  plumDark: '#231029', plum: '#2E1A35', gold: '#C9A84C', goldDeep: '#A8892F',
  cream: '#FAF6F0', ink: '#1A1A2E', body: '#3A3446', muted: '#6F687D', line: '#E2DCD2', white: '#FFFFFF',
}
const W = 612, H = 792, M = 54
const CONTENT_W = W - M * 2

function img(name: string): Buffer | null {
  try { return fs.readFileSync(path.join(IMG_DIR, name)) } catch { return null }
}

/* The embedded fonts carry no emoji glyphs, so strip them for the PDF only
   (the on-page directory still shows them fine in the browser). */
const EMOJI_RE = /[☀-➿\u{1F300}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}️‍]/gu
const clean = (s: string) => s.replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim()

type TextOpts = { font?: string; size?: number; color?: string; width?: number; align?: 'left' | 'center' | 'right'; lineGap?: number; characterSpacing?: number }

export async function buildFacebookGroupsPdf(): Promise<Buffer> {
  const doc = new PDFDocument({
    size: [W, H], margin: 0, autoFirstPage: false, bufferPages: false,
    info: { Title: '106 Facebook Groups Directory', Author: 'The5th Global Consulting', Subject: 'Facebook Groups Directory for Coaches & Entrepreneurs' },
  })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((res, rej) => { doc.on('end', () => res(Buffer.concat(chunks))); doc.on('error', rej) })

  doc.registerFont('body', path.join(FONT_DIR, 'Inter-Regular.otf'))
  doc.registerFont('med', path.join(FONT_DIR, 'Inter-Medium.otf'))
  doc.registerFont('semi', path.join(FONT_DIR, 'Inter-SemiBold.otf'))
  doc.registerFont('bold', path.join(FONT_DIR, 'Inter-Bold.otf'))
  doc.registerFont('serif', path.join(FONT_DIR, 'Caladea-Regular.ttf'))
  doc.registerFont('serifb', path.join(FONT_DIR, 'Caladea-Bold.ttf'))

  const logoWhite = img('the5th-global-logo-white.png')

  let pageNo = 0

  const text = (s: string, x: number, y: number, o: TextOpts = {}) => {
    doc.font(o.font || 'body').fontSize(o.size || 10).fillColor(o.color || C.body)
    doc.text(s, x, y, { width: o.width, align: o.align, lineGap: o.lineGap ?? 2, characterSpacing: o.characterSpacing })
  }
  const heightOf = (s: string, width: number, font = 'body', size = 10, lineGap = 2) => {
    doc.font(font).fontSize(size)
    return doc.heightOfString(s, { width, lineGap })
  }

  function footer() {
    doc.rect(M, H - 46, CONTENT_W, 0.6).fill(C.line)
    text('THE5TH GLOBAL CONSULTING', M, H - 34, { font: 'semi', size: 7.5, color: C.goldDeep, characterSpacing: 1.2 })
    text('106 Facebook Groups Directory', M, H - 34, { size: 7.5, color: C.muted, width: CONTENT_W, align: 'right' })
    text(String(pageNo), W / 2 - 10, H - 34, { size: 7.5, color: C.muted, width: 20, align: 'center' })
  }

  function newPage(title?: string): number {
    doc.addPage({ size: [W, H], margin: 0 })
    pageNo += 1
    doc.rect(0, 0, W, H).fill(C.cream)
    doc.rect(0, 0, W, 5).fill(C.gold)
    if (title) {
      text(title.toUpperCase(), M, 40, { font: 'semi', size: 8, color: C.goldDeep, characterSpacing: 1.6 })
      doc.rect(M, 56, 28, 1.6).fill(C.gold)
    }
    footer()
    return title ? 78 : 52
  }

  /* ── Cover page ── */
  doc.addPage({ size: [W, H], margin: 0 })
  pageNo += 1
  doc.rect(0, 0, W, H).fill(C.plumDark)
  doc.rect(0, 0, W, 6).fill(C.gold)
  if (logoWhite) { try { doc.image(logoWhite, M, 56, { width: 128 }) } catch {} }
  text('FREE RESOURCE', M, 168, { font: 'semi', size: 10, color: C.gold, characterSpacing: 2 })
  doc.font('serifb').fontSize(32).fillColor(C.white)
  doc.text('106 Facebook Groups', M, 192, { width: CONTENT_W, lineGap: 4 })
  doc.text('That Attract Clients, Grow Your Email List', M, doc.y, { width: CONTENT_W, lineGap: 4 })
  doc.text('& Maximize Your Visibility', M, doc.y, { width: CONTENT_W, lineGap: 4 })
  text(
    `A curated directory of ${FACEBOOK_GROUPS.length} Facebook communities for coaches, consultants and female entrepreneurs — group size, free vs. paid promo rules, admins, and membership links where one exists.`,
    M, doc.y + 22, { size: 12.5, color: '#CFC6DA', width: CONTENT_W, lineGap: 5 }
  )
  text(`${SITE}/resources/facebook-groups`, M, H - 76, { font: 'med', size: 10, color: C.gold })
  text('© The5th Global Consulting. For your own use — please don’t resell or republish.', M, H - 58, { size: 8.5, color: '#9c8fae', width: CONTENT_W })

  /* ── Directory pages ── */
  let y = newPage('The Directory')

  for (const raw of FACEBOOK_GROUPS) {
    const name = clean(raw.name)
    const notes = raw.notes ? clean(raw.notes) : null
    const metaParts = [`${raw.size} members`]
    if (raw.freePromo) metaParts.push(`Free promo${raw.freePromo !== '✔️' ? `: ${clean(raw.freePromo.replace('✔️', ''))}` : ''}`)
    if (raw.paidPromo) metaParts.push(`Paid promo${raw.paidPromo !== '✔️' ? `: ${clean(raw.paidPromo.replace('✔️', ''))}` : ''}`)
    if (raw.admin) metaParts.push(`Admin: ${clean(raw.admin)}`)
    const meta = metaParts.join('   ·   ')

    const nameH = heightOf(name, CONTENT_W, 'bold', 11.5, 1)
    const metaH = heightOf(meta, CONTENT_W, 'body', 8.8, 1)
    const notesH = notes ? heightOf(notes, CONTENT_W, 'body', 8.8, 2) : 0
    const linkH = raw.membershipLink ? 12 : 0
    const blockH = nameH + 3 + metaH + (notes ? 4 + notesH : 0) + (raw.membershipLink ? 4 + linkH : 0) + 14

    if (y + blockH > H - 56) y = newPage('The Directory — continued')

    text(name, M, y, { font: 'bold', size: 11.5, color: C.ink, width: CONTENT_W, lineGap: 1 })
    y = doc.y + 3
    text(meta, M, y, { size: 8.8, color: C.goldDeep, width: CONTENT_W, lineGap: 1 })
    y = doc.y
    if (notes) {
      y += 4
      text(notes, M, y, { size: 8.8, color: C.muted, width: CONTENT_W, lineGap: 2 })
      y = doc.y
    }
    if (raw.membershipLink) {
      y += 4
      text(raw.membershipLink, M, y, { size: 8.5, color: C.gold, width: CONTENT_W })
      y = doc.y
    }
    y += 7
    doc.rect(M, y, CONTENT_W, 0.6).fill(C.line)
    y += 7
  }

  /* ── Closing CTA page ── */
  y = newPage()
  text('READY TO TURN THAT VISIBILITY INTO REVENUE?', M, y + 20, { font: 'semi', size: 9, color: C.goldDeep, characterSpacing: 1.4 })
  doc.font('serifb').fontSize(22).fillColor(C.ink)
  doc.text('A few ways to go deeper with The5th', M, y + 40, { width: CONTENT_W, lineGap: 4 })
  text(
    'Posting in these groups gets you seen. Turning that into a repeatable $10K/month offer is a different skill — here’s where to start.',
    M, doc.y + 14, { size: 11, color: C.body, width: CONTENT_W, lineGap: 4 }
  )
  let cy = doc.y + 26
  const cards: { eyebrow: string; title: string; body: string; href: string }[] = [
    { eyebrow: 'Free workbook', title: 'Expertise to Income: The 10K Roadmap Workbook', body: 'A step-by-step workbook to turn what you know into a digital product, an offer and a 7-day launch plan.', href: `${SITE}/book` },
    { eyebrow: '1:1 strategy call', title: 'A free call and a free 16-page plan', body: 'Talk to Indrodip one to one and find what is holding your business back. No obligation to buy.', href: `${SITE}/gravity` },
    { eyebrow: 'Research', title: 'How People Actually Buy Expertise', body: 'Fifty years of behavioral science on what makes someone trust and pay for an expert.', href: `${SITE}/research` },
  ]
  for (const c of cards) {
    const bodyH = heightOf(c.body, CONTENT_W - 24, 'body', 10, 3)
    const cardH = 20 + 18 + bodyH + 20 + 14
    doc.roundedRect(M, cy, CONTENT_W, cardH, 10).fillAndStroke(C.white, C.line)
    doc.rect(M, cy, 3, cardH).fill(C.gold)
    text(c.eyebrow.toUpperCase(), M + 20, cy + 16, { font: 'semi', size: 8, color: C.muted, characterSpacing: 1.2 })
    text(c.title, M + 20, cy + 30, { font: 'bold', size: 13, color: C.ink, width: CONTENT_W - 40 })
    text(c.body, M + 20, doc.y + 4, { size: 10, color: C.body, width: CONTENT_W - 40, lineGap: 3 })
    text(c.href, M + 20, doc.y + 8, { font: 'med', size: 9.5, color: C.goldDeep })
    cy += cardH + 14
  }

  doc.end()
  return done
}
