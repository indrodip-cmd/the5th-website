import { promises as dns } from 'dns'
import { blacklist } from 'mailchecker'

/* Server-side check that an email looks real: not a temporary/disposable
   inbox, not an obvious placeholder, and on a domain that can receive mail.
   Used by forms that gate access behind an email (e.g. /quantum). */

const DISPOSABLE = new Set([
  // temp-mail services
  'mailinator.com', 'mailinator.net', 'mailinator2.com', 'guerrillamail.com', 'guerrillamail.info',
  'guerrillamail.biz', 'guerrillamail.de', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  'sharklasers.com', 'grr.la', 'pokemail.net', 'spam4.me', 'tempmail.com', 'temp-mail.org', 'temp-mail.io',
  'tempmail.net', 'tempmail.plus', 'tempmailo.com', 'tempmail.dev', 'tempmail.email', 'tempm.com', 'tempail.com',
  'tempemail.net', 'tempemail.co', 'tempinbox.com', 'tempinbox.co.uk', 'tempr.email', 'temp-inbox.com',
  '10minutemail.com', '10minutemail.net', '10minutemail.org', '10minutemail.de', '10minutemail.co.uk',
  '10minemail.com', '20minutemail.com', '30minutemail.com', 'minutemail.com', 'throwam.com', 'throwawaymail.com',
  'trashmail.com', 'trashmail.me', 'trashmail.net', 'trashmail.io', 'trashmail.at', 'trashmail.xyz', 'trashmail.de',
  'mytrashmail.com', 'trash-mail.com', 'yopmail.com', 'yopmail.fr', 'yopmail.net', 'cool.fr.nf', 'jetable.fr.nf',
  'jetable.org', 'nospam.ze.tc', 'nomail.xl.cx', 'mega.zik.dj', 'speed.1s.fr', 'courriel.fr.nf',
  'moncourrier.fr.nf', 'monemail.fr.nf', 'monmail.fr.nf', 'dispostable.com', 'mailnull.com', 'spamgourmet.com',
  'spamgourmet.net', 'spamgourmet.org', 'maildrop.cc', 'fakeinbox.com', 'mailnesia.com', 'discard.email',
  'discardmail.com', 'spamspot.com', 'spamthisplease.com', 'fakemail.net', 'fakemailgenerator.com', 'spammotel.com',
  'obobbo.com', 'nwldx.com', 'spamgob.com', 'emailondeck.com', 'getairmail.com', 'filzmail.com', 'spambox.us',
  'wegwerfmail.de', 'wegwerfmail.net', 'wegwerfmail.org', 'mohmal.com', 'spamfree24.org', 'getnada.com', 'nada.email',
  'mailpoof.com', 'moakt.com', 'moakt.cc', 'mintemail.com', 'mailcatch.com', 'mailmetrash.com', 'mailtemp.info',
  'emailtemporanea.com', 'emailtemporanea.net', 'emltmp.com', 'emailfake.com', 'email-fake.com', 'fake-mail.net',
  'burnermail.io', 'inboxkitten.com', 'mail.tm', 'mail.gw', 'mailsac.com', 'harakirimail.com', 'mailforspam.com',
  'spamdecoy.net', 'tmail.ws', 'tmails.net', 'tmpmail.org', 'tmpmail.net', 'tmpeml.com', 'dropmail.me',
  '1secmail.com', '1secmail.org', '1secmail.net', 'esiix.com', 'wwjmp.com', 'xojxe.com', 'yoggm.com',
  'linshiyouxiang.net', 'byom.de', 'anonbox.net', 'anonymbox.com', 'mvrht.com', 'mailbox52.ga', 'boun.cr',
  'deadaddress.com', 'dodgit.com', 'e4ward.com', 'emailsensei.com', 'fastacura.com', 'incognitomail.com',
  'incognitomail.org', 'jourrapide.com', 'armyspy.com', 'cuvox.de', 'dayrep.com', 'einrot.com', 'fleckens.hu',
  'gustr.com', 'rhyta.com', 'superrito.com', 'teleworm.us', 'kasmail.com', 'mailexpire.com', 'meltmail.com',
  'mt2015.com', 'notsharingmy.info', 'nowmymail.com', 'owlpic.com', 'spamex.com', 'spaml.com', 'thankyou2010.com',
  'trbvm.com', 'veryrealemail.com', 'zippymail.info', 'mailnator.com', 'mailinater.com', 'mailinator.org',
  'emailnax.com', 'tempmailaddress.com', 'luxusmail.org', 'smartnator.com', 'vomoto.com', 'cyclelove.cc',
  'awdrt.org', 'chacuo.net', 'bccto.me', 'disbox.net', 'disbox.org', 'rcpt.at',
])

// Common misspellings of free providers (Gmail, Yahoo, Hotmail, Outlook, iCloud
// themselves are always allowed).
const TYPOS = new Set([
  'gmial.com', 'gnail.com', 'gmai.com', 'gamil.com', 'gmal.com', 'gmail.co', 'gmail.cm', 'gmail.con', 'gmaill.com',
  'hotmial.com', 'hotmai.com', 'hotmal.com', 'hotmail.co', 'hotmail.con', 'yahooo.com', 'yaho.com', 'yahoo.co',
  'yahoo.con', 'outlok.com', 'outlook.co', 'outlook.con', 'icloud.co', 'icloud.con', 'iclod.com',
])

// Domains reserved for examples/testing; can never be a real inbox.
const PLACEHOLDER_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'test.com', 'test.test', 'domain.com', 'email.com.invalid',
  'localhost', 'invalid', 'fake.com', 'nomail.com', 'noemail.com', 'none.com', 'abc.com', 'xyz.com', 'asdf.com',
])
const PLACEHOLDER_LOCALS = new Set([
  'test', 'testing', 'fake', 'asdf', 'qwerty', 'abc', 'abcd', 'xyz', 'none', 'noemail', 'nomail', 'noreply',
  'no-reply', 'example', 'sample', 'dummy', 'null', 'aaa', 'xxx', 'test123', '123', '1234',
])

// Real, lasting inboxes and forwarding services that the public temporary-mail
// list includes. People keep these, so they are allowed.
const NOT_TEMPORARY = new Set([
  'duck.com', 'mozmail.com', 'relay.firefox.com', 'simplelogin.com', 'passmail.net', 'aleeas.com',
  'consultant.com', 'myself.com',
])

// Providers people most often mistype, and real domains that merely look like them.
const PROVIDERS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'yahoo.co.uk', 'hotmail.co.uk']
const ALWAYS_LIVE = new Set([...PROVIDERS, 'ymail.com', 'live.com', 'msn.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'zoho.com'])
const LOOKALIKES = new Set(['mail.com', 'ymail.com', 'email.com', 'gmx.com', 'yahoo.ca', 'yahoo.cn', 'hotmail.ca'])

/* 'check' means the address may be real but looks like a slip of a big
   provider, so the form asks once instead of refusing. */
export type EmailVerdict =
  | { ok: true }
  | { ok: false; reason: 'disposable' | 'fake' | 'typo' | 'no_mail' | 'check'; suggestion?: string }

/* Number of slips (missing, extra, wrong or swapped letters) between two words. */
function slips(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}

function closestProvider(domain: string, max: number): string | null {
  if (PROVIDERS.includes(domain) || LOOKALIKES.has(domain)) return null
  let best: string | null = null
  let least = max + 1
  for (const p of PROVIDERS) { const n = slips(domain, p); if (n < least) { least = n; best = p } }
  return best
}

function inList(domain: string, list: Set<string>): boolean {
  if (list.has(domain)) return true
  // also catch subdomains, e.g. foo.mailinator.com
  const parts = domain.split('.')
  for (let i = 1; i < parts.length - 1; i++) if (list.has(parts.slice(i).join('.'))) return true
  return false
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | 'timeout'> {
  return Promise.race([p, new Promise<'timeout'>((r) => setTimeout(() => r('timeout'), ms))])
}

/* True when the domain has mail servers (MX). A website alone is not enough:
   parked and made-up domains have one too. Unknown (DNS timeout, or any error
   other than "not found") counts as deliverable, so real people are never
   blocked by a DNS hiccup. */
async function domainReceivesMail(domain: string): Promise<boolean> {
  try {
    const mx = await withTimeout<{ exchange: string }[]>(dns.resolveMx(domain), 3000)
    if (mx === 'timeout') return true
    return mx.some((r) => r.exchange && r.exchange !== '.') // "." means the domain accepts no mail
  } catch (e) {
    const code = (e as { code?: string })?.code
    return code !== 'ENOTFOUND' && code !== 'ENODATA'
  }
}

export async function checkEmailQuality(email: string): Promise<EmailVerdict> {
  const e = email.trim().toLowerCase()
  const at = e.lastIndexOf('@')
  const local = e.slice(0, at)
  const domain = e.slice(at + 1)
  if (at < 1 || !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(domain) || /^\.|\.\.|\.$/.test(local)) return { ok: false, reason: 'fake' }
  const near = closestProvider(domain, 2)
  const hint = near ? { suggestion: `${local}@${near}` } : {}
  // Gmail and iCloud only exist as .com, so gmail.cpm or gmail.co is always a slip.
  if (TYPOS.has(domain) || (/^(gmail|googlemail|icloud)\./.test(domain) && !PROVIDERS.includes(domain))) return { ok: false, reason: 'typo', ...hint }
  // Copies of big providers (gmaul.com) are on the temporary-mail list, but the person usually just mistyped.
  const slip = closestProvider(domain, 1)
  if (slip && inList(domain, blacklist())) return { ok: false, reason: 'typo', ...hint }
  if (inList(domain, DISPOSABLE) || (!NOT_TEMPORARY.has(domain) && inList(domain, blacklist()))) return { ok: false, reason: 'disposable' }
  const user = local.replace(/\+.*$/, '')
  if (inList(domain, PLACEHOLDER_DOMAINS) || PLACEHOLDER_LOCALS.has(user)) return { ok: false, reason: 'fake' }
  // Gmail's own rule for names: 6 to 30 letters and numbers. Dots do not count.
  if (/^(gmail|googlemail)\.com$/.test(domain) && !/^[a-z0-9]{6,30}$/.test(user.replace(/\./g, ''))) return { ok: false, reason: 'fake' }
  // The big providers always receive mail, so a DNS fault can never lock their users out.
  if (ALWAYS_LIVE.has(domain)) return { ok: true }
  if (!(await domainReceivesMail(domain))) return { ok: false, reason: 'no_mail', ...hint }
  if (slip) return { ok: false, reason: 'check', suggestion: `${local}@${slip}` }
  return { ok: true }
}
