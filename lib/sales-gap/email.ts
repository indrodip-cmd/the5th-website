/* The emailed copy of the Sales Gap Report: plain, personal-style layout on purpose. */
import { DIMS } from './content'
import { BAND_LABEL, bookUrl, resultsUrl } from './config'
import type { Result } from './engine'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))

export function reportEmail(first: string, r: Result, unsubUrl: string): { subject: string; html: string; text: string } {
  const P = DIMS[r.primary], S = DIMS[r.secondary]
  const link = resultsUrl(r.code, first)
  const book = bookUrl('email')
  const subject = `${first ? first + ', your' : 'Your'} Sales Gap Report: ${r.pct}/100, biggest leak is ${P.name}`
  const st = 'margin:0 0 14px;font-size:16px;line-height:1.6;color:#222'
  const html = `<!doctype html><html><body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#222"><div style="max-width:560px">
<p style="${st}">Hi ${first ? esc(first) : 'there'},</p>
<p style="${st}">Your Sales Gap Report is ready, and your PDF is attached. Your sales score is <b>${r.pct} out of 100</b> (${esc(BAND_LABEL[r.band])}).</p>
<p style="${st}">Your biggest leak is <b>${esc(P.name)}</b> (${esc(P.archetype)}). ${esc(P.tagline)}</p>
<p style="${st}">Next in line: <b>${esc(S.name)}</b>.</p>
<p style="${st}">You can also <a href="${link}" style="color:#1a55c4">open your results online</a> any time.</p>
<p style="${st}"><b>The next step is a call.</b> The report shows where the leak is. On a Sales Gap Call we open your report together, fix the biggest leak and give you the exact scripts and a 30-day target. The parts of the PDF marked locked are unlocked on that call.</p>
<p style="margin:0 0 18px"><a href="${book}" style="display:inline-block;background:#C9A84C;color:#150C1B;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 24px;border-radius:999px">Book my Sales Gap Call</a></p>
<p style="${st}">Just reply to this email if you have a question.</p>
<p style="${st}">Indrodip<br><span style="font-size:13px;color:#777">The5th Global Consulting</span></p>
<p style="margin:26px 0 0;font-size:12px;line-height:1.6;color:#888">Educational only, based on the answers you gave. Not a guarantee of results. <a href="${unsubUrl}" style="color:#888">Unsubscribe</a></p>
</div></body></html>`
  const text = `Hi ${first || 'there'},\n\nYour Sales Gap Report is attached. Sales score: ${r.pct}/100 (${BAND_LABEL[r.band]}).\n\nBiggest leak: ${P.name} (${P.archetype}). Next: ${S.name}.\n\nOpen your results online: ${link}\n\nBook your Sales Gap Call to unlock the locked parts of the report: ${book}\n\nUnsubscribe: ${unsubUrl}`
  return { subject, html, text }
}
