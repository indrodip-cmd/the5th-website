import { promises as dns } from 'dns'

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

export type EmailVerdict = { ok: true } | { ok: false; reason: 'disposable' | 'fake' | 'typo' | 'no_mail' }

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

/* True when the domain has mail servers (MX), or at least an address record
   (mail can fall back to A/AAAA). Unknown (DNS timeout/error other than
   "not found") counts as deliverable so real people are never blocked by a
   DNS hiccup. */
async function domainReceivesMail(domain: string): Promise<boolean> {
  const notFound = (e: unknown) => {
    const code = (e as { code?: string })?.code
    return code === 'ENOTFOUND' || code === 'ENODATA'
  }
  try {
    const mx = await withTimeout<{ exchange: string }[]>(dns.resolveMx(domain), 2500)
    if (mx === 'timeout') return true
    if (mx.some((r) => r.exchange && r.exchange !== '.')) return true
    if (mx.length > 0) return false // null MX ("."): domain explicitly accepts no mail
  } catch (e) {
    if (!notFound(e)) return true
  }
  try {
    const a = await withTimeout<string[]>(dns.resolve4(domain), 2000)
    if (a === 'timeout') return true
    return a.length > 0
  } catch (e) {
    return !notFound(e)
  }
}

export async function checkEmailQuality(email: string): Promise<EmailVerdict> {
  const e = email.trim().toLowerCase()
  const at = e.lastIndexOf('@')
  const local = e.slice(0, at)
  const domain = e.slice(at + 1)
  if (!local || !domain) return { ok: false, reason: 'fake' }
  if (TYPOS.has(domain)) return { ok: false, reason: 'typo' }
  if (inList(domain, DISPOSABLE)) return { ok: false, reason: 'disposable' }
  if (inList(domain, PLACEHOLDER_DOMAINS) || PLACEHOLDER_LOCALS.has(local.replace(/\+.*$/, ''))) return { ok: false, reason: 'fake' }
  if (!(await domainReceivesMail(domain))) return { ok: false, reason: 'no_mail' }
  return { ok: true }
}
