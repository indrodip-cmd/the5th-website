/* Branded, signed copy of the Programme Participation Agreement. Server-side pdfkit. */
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'
import { fmtMoney } from './money'
import { clausesFor, ticksFor, termsHash, PROGRAMS, type ProgramId, TITLE, COMPANY, signedVersion } from './terms'

const ROOT = process.cwd()
const FONT_DIR = path.join(ROOT, 'lib', 'quiz', 'fonts')
const IMG_DIR = path.join(ROOT, 'public', 'images')
const C = { night: '#150C1B', plum: '#231029', gold: '#C9A84C', goldDeep: '#A8892F', cream: '#FBF8F1', ink: '#1B1226', body: '#3A3446', muted: '#6F687D', line: '#E6DDC8', white: '#FFFFFF' }
const W = 612, H = 792, M = 60

export interface SignedAgreement {
  program?: ProgramId
  version?: string | null // the wording version saved with the signature
  id: string; name: string; email: string; signedAt: Date; ticks: string[]
  signatureType: 'typed' | 'drawn'; signatureText: string; signaturePng?: string | null; ip?: string | null; region?: string | null
  income?: { current?: number | string | null; target?: number | string | null; coach?: number | string | null; currency?: string | null }
  fee?: { amount?: number | string | null; currency?: string | null; status?: string | null; days?: number | null; instalments?: number | null }
  address?: { address_line1?: string | null; address_line2?: string | null; city?: string | null; state?: string | null; postal_code?: string | null; country?: string | null }
}

const img = (n: string): Buffer | null => { try { return fs.readFileSync(path.join(IMG_DIR, n)) } catch { return null } }

export async function buildAgreementPdf(a: SignedAgreement): Promise<Buffer> {
  const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: false,
    info: { Title: `${TITLE} - ${a.name}`, Author: COMPANY, Subject: TITLE } })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((res, rej) => { doc.on('end', () => res(Buffer.concat(chunks))); doc.on('error', rej) })
  doc.registerFont('body', path.join(FONT_DIR, 'Inter-Regular.otf'))
  doc.registerFont('semi', path.join(FONT_DIR, 'Inter-SemiBold.otf'))
  doc.registerFont('bold', path.join(FONT_DIR, 'Inter-Bold.otf'))
  doc.registerFont('serif', path.join(FONT_DIR, 'Caladea-Regular.ttf'))
  doc.registerFont('serifb', path.join(FONT_DIR, 'Caladea-Bold.ttf'))
  doc.registerFont('serifi', path.join(FONT_DIR, 'Caladea-Italic.ttf'))
  const logoWhite = img('the5th-global-logo-white.png')
  const logoPlum = img('the5th-global-logo-plum.png')

  const program: ProgramId = a.program || 'collective'
  const VERSION = signedVersion(program, a.version)
  const CLAUSES = clausesFor(program, VERSION), TICKS = ticksFor(program, VERSION), TERMS_HASH = termsHash(program, VERSION)
  const dateStr = a.signedAt.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
  const timeStr = a.signedAt.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
  let y = 0, pageNo = 0
  const CW = W - M * 2

  const hOf = (s: string, w: number, font = 'body', size = 10, gap = 3) => { doc.font(font).fontSize(size); return doc.heightOfString(s, { width: w, lineGap: gap }) }
  const text = (s: string, x: number, yy: number, o: { font?: string; size?: number; color?: string; width?: number; align?: 'left' | 'center' | 'right'; gap?: number; spacing?: number } = {}) => {
    doc.font(o.font || 'body').fontSize(o.size || 10).fillColor(o.color || C.body)
    doc.text(s, x, yy, { width: o.width, align: o.align, lineGap: o.gap ?? 3, characterSpacing: o.spacing })
  }

  function page() {
    doc.addPage({ size: [W, H], margin: 0 }); pageNo += 1
    doc.rect(0, 0, W, H).fill(C.cream)
    doc.rect(0, 0, W, 5).fill(C.gold)
    doc.rect(M, H - 50, CW, 0.6).fill(C.line)
    text(COMPANY.toUpperCase(), M, H - 38, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
    text(`${TITLE}  ·  ${a.name}`, M, H - 38, { size: 7.5, color: C.muted, width: CW, align: 'right' })
    text(String(pageNo), W / 2 - 10, H - 38, { size: 7.5, color: C.muted, width: 20, align: 'center' })
    if (logoPlum && pageNo > 1) doc.image(logoPlum, M, 26, { height: 18 })
    y = pageNo > 1 ? 66 : 0
  }
  const need = (h: number) => { if (y + h > H - 70) page() }

  /* Page 1: cover header */
  page()
  doc.rect(0, 0, W, 190).fill(C.night)
  doc.rect(0, 0, W, 5).fill(C.gold)
  if (logoWhite) doc.image(logoWhite, M, 40, { height: 30 })
  text(PROGRAMS[program].name.toUpperCase(), M, 96, { font: 'semi', size: 8, color: C.gold, spacing: 2.4 })
  text(TITLE, M, 112, { font: 'serifb', size: 27, color: C.white, width: CW, gap: 1 })
  y = 214

  /* Parties summary card */
  doc.roundedRect(M, y, CW, 200, 8).fill(C.white)
  doc.roundedRect(M, y, CW, 200, 8).lineWidth(0.7).strokeColor(C.line).stroke()
  const col = (label: string, val: string, x: number, yy: number, w: number) => {
    text(label.toUpperCase(), x, yy, { font: 'semi', size: 7, color: C.goldDeep, spacing: 1.4, width: w })
    text(val, x, yy + 12, { font: 'semi', size: 10.5, color: C.ink, width: w })
  }
  col('Participant', a.name, M + 18, y + 16, 230)
  col('Email', a.email, M + 270, y + 16, 200)
  col('Signed on', `${dateStr}  ·  v${VERSION}`, M + 18, y + 52, 230)
  col('Country / region', a.region || 'Not stated', M + 270, y + 52, 200)
  const ad = a.address
  const addrStr = ad ? [ad.address_line1, ad.address_line2, [ad.city, ad.state].filter(Boolean).join(', '), ad.postal_code, ad.country].filter(Boolean).join(', ') : ''
  col('Address', addrStr || 'Not stated', M + 18, y + 88, CW - 36)
  const f = a.fee
  const feeStr = f && f.amount ? `${fmtMoney(Number(f.amount), f.currency || 'USD')}  ·  ${f.status === 'paid' ? 'paid in full' : f.status === 'installments' ? `${f.instalments} monthly instalments of ${fmtMoney(Number(f.amount) / Number(f.instalments), f.currency || 'USD')}` : `to be paid within ${f.days} days of signing`}` : 'Not stated'
  col('Programme fee', feeStr, M + 18, y + 126, CW - 36)
  const inc = a.income
  const incStr = inc && inc.target != null && inc.current != null ? `Now ${fmtMoney(Number(inc.current), inc.currency || 'USD', 0)} per month  ·  goal ${fmtMoney(Number(inc.target), inc.currency || 'USD', 0)} per month${inc.coach ? `  ·  coach-suggested ${fmtMoney(Number(inc.coach), inc.currency || 'USD', 0)}` : ''}. An illustration, not a guarantee.` : 'Not stated'
  col('Income goal', incStr, M + 18, y + 164, CW - 36)
  y += 226

  /* Clauses */
  CLAUSES.forEach((c, i) => {
    const heading = `${i + 1}.  ${c.title}`
    need(hOf(heading, CW, 'serifb', 16, 1) + hOf(c.body[0], CW - 18, 'body', 11, 3.5) + 24)
    text(heading, M, y, { font: 'serifb', size: 16, color: C.ink, width: CW, gap: 1 })
    y += hOf(heading, CW, 'serifb', 16, 1) + 8
    for (const p of c.body) {
      const h = hOf(p, CW - 18, 'body', 11, 3.5)
      need(h + 6)
      doc.circle(M + 4, y + 6, 2.2).fill(C.gold)
      text(p, M + 18, y, { size: 11, width: CW - 18, gap: 3.5 })
      y += h + 6
    }
    y += 10
  })

  /* Acknowledgements and signature */
  need(60 + TICKS.length * 22)
  text('ACKNOWLEDGEMENTS', M, y, { font: 'semi', size: 8, color: C.goldDeep, spacing: 2 })
  doc.rect(M, y + 14, 28, 1.6).fill(C.gold)
  y += 28
  for (const t of TICKS) {
    const h = hOf(t.label, CW - 28, 'body', 11)
    need(h + 10)
    doc.roundedRect(M, y, 11, 11, 2).lineWidth(1).strokeColor(C.goldDeep).stroke()
    if (a.ticks.includes(t.id)) doc.lineWidth(1.6).strokeColor(C.plum).moveTo(M + 2.5, y + 6).lineTo(M + 5, y + 8.5).lineTo(M + 9, y + 2.5).stroke()
    text(t.label, M + 22, y, { size: 11, width: CW - 24 })
    y += h + 8
  }
  y += 10

  need(190 + 90)
  doc.roundedRect(M, y, CW, 168, 8).fill(C.white)
  doc.roundedRect(M, y, CW, 168, 8).lineWidth(0.7).strokeColor(C.line).stroke()
  text('SIGNATURE OF PARTICIPANT', M + 18, y + 16, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  const sy = y + 34
  if (a.signatureType === 'drawn' && a.signaturePng) {
    try { doc.image(Buffer.from(a.signaturePng.replace(/^data:image\/png;base64,/, ''), 'base64'), M + 18, sy, { fit: [250, 56] }) } catch { text(a.signatureText, M + 18, sy + 10, { font: 'serifi', size: 28, color: C.plum, width: 280 }) }
  } else {
    text(a.signatureText, M + 18, sy + 8, { font: 'serifi', size: 30, color: C.plum, width: 300, gap: 0 })
  }
  doc.rect(M + 18, sy + 64, 270, 0.7).fill(C.ink)
  text(`${a.name}  ·  ${a.signatureType === 'drawn' ? 'drawn' : 'typed'} signature`, M + 18, sy + 70, { size: 8.5, color: C.muted, width: 270 })
  text('SIGNED ON', M + 320, y + 16, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text(dateStr, M + 320, y + 32, { font: 'semi', size: 12, color: C.ink, width: 180 })
  text('ISSUED BY', M + 320, y + 64, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  text('Indrodip Ghosh', M + 320, y + 78, { font: 'semi', size: 11, color: C.ink, width: 180 })
  text('Founder, The5th Global Consulting', M + 320, y + 96, { size: 8, color: C.muted, width: 180 })
  y += 186

  /* Audit trail */
  need(90)
  doc.roundedRect(M, y, CW, 78, 8).fill('#F3EDE0')
  text('ELECTRONIC SIGNATURE RECORD', M + 18, y + 12, { font: 'semi', size: 7.5, color: C.goldDeep, spacing: 1.6 })
  const rec = `Agreement ID ${a.id}\nSigned ${timeStr}${a.ip ? `  ·  from IP ${a.ip}` : ''}\nWording version ${VERSION}  ·  fingerprint ${TERMS_HASH.slice(0, 32)}`
  text(rec, M + 18, y + 28, { size: 8, color: C.body, width: CW - 36, gap: 4 })
  doc.end()
  return done
}
