/* Brevo for the /gravity funnel: the contact with its list and details, and the reminder emails.
   Uses BREVO_API_KEY from the server settings only. The key is never logged. */
const API = 'https://api.brevo.com/v3'
export const LISTS = { open: 'Gravity: Application Started Not Booked', booked: 'Gravity: Call Booked' }
const FOLDER = 'Gravity funnel'
const ATTRS: Record<string, 'text' | 'date'> = { FIRSTNAME: 'text', LASTNAME: 'text', GRAVITY_PHONE: 'text', GRAVITY_QUALIFICATION: 'text', GRAVITY_SOURCE: 'text', GRAVITY_STARTED_AT: 'text', GRAVITY_STATUS: 'text' }

export const brevoReady = () => !!process.env.BREVO_API_KEY

type Res = { status: number; body: Record<string, unknown> }
async function call(method: string, path: string, body?: unknown): Promise<Res> {
  const r = await fetch(API + path, { method, cache: 'no-store', signal: AbortSignal.timeout(12000), headers: { 'api-key': process.env.BREVO_API_KEY || '', accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const why = (r: Res) => `Brevo ${r.status}: ${String(r.body.message || r.body.code || 'no details').slice(0, 200)}`
const must = (r: Res) => { if (r.status >= 300) throw new Error(why(r)); return r.body }

/* Finds or makes the two lists and the contact fields. Runs once per server start. */
let setup: Promise<{ open: number; booked: number }> | null = null
async function prepare() {
  const have = new Set(((must(await call('GET', '/contacts/attributes')).attributes || []) as { name: string }[]).map((a) => a.name.toUpperCase()))
  for (const [name, type] of Object.entries(ATTRS)) if (!have.has(name)) must(await call('POST', `/contacts/attributes/normal/${name}`, { type }))
  const all = async (path: string, key: string) => {
    const out: { id: number; name: string }[] = []
    for (let offset = 0; offset < 2000; offset += 50) { const rows = (must(await call('GET', `${path}?limit=50&offset=${offset}`))[key] || []) as { id: number; name: string }[]; out.push(...rows); if (rows.length < 50) break }
    return out
  }
  const lists = await all('/contacts/lists', 'lists'), id = (n: string) => lists.find((l) => l.name === n)?.id
  let folder: number | undefined
  const list = async (name: string) => {
    const found = id(name)
    if (found) return found
    folder ??= (await all('/contacts/folders', 'folders')).find((f) => f.name === FOLDER)?.id ?? Number(must(await call('POST', '/contacts/folders', { name: FOLDER })).id)
    return Number(must(await call('POST', '/contacts/lists', { name, folderId: folder })).id)
  }
  return { open: await list(LISTS.open), booked: await list(LISTS.booked) }
}
const lists = () => (setup ??= prepare().catch((e) => { setup = null; throw e }))

const STATUS: Record<string, string> = { application_started_not_booked: 'Application Started Not Booked', booked: 'Booked', cancelled: 'Cancelled', unsubscribed: 'Unsubscribed' }
export interface BrevoPerson { email: string; name: string | null; phone: string | null; qualification: string | null; source: string | null; started_at: string; status: string; optedOut: boolean }

/* Puts one person in the right list with the right details, and takes them out of the wrong one. */
export async function syncBrevo(p: BrevoPerson): Promise<void> {
  const l = await lists(), [first, ...rest] = (p.name || '').trim().split(/\s+/), open = p.status === 'application_started_not_booked' && !p.optedOut
  const attributes = { FIRSTNAME: first || '', LASTNAME: rest.join(' '), GRAVITY_PHONE: p.phone || '', GRAVITY_QUALIFICATION: p.qualification || '', GRAVITY_SOURCE: p.source || '', GRAVITY_STARTED_AT: new Date(p.started_at).toISOString(), GRAVITY_STATUS: STATUS[p.status] || p.status }
  const add = open ? [l.open] : p.status === 'booked' && !p.optedOut ? [l.booked] : [], drop = [l.open, l.booked].filter((x) => !add.includes(x))
  // An opt-out is only ever added here, never removed.
  const block = p.optedOut ? { emailBlacklisted: true } : {}
  must(await call('POST', '/contacts', { email: p.email, attributes, updateEnabled: true, ...(add.length ? { listIds: add } : {}), ...block }))
  must(await call('PUT', `/contacts/${encodeURIComponent(p.email)}?identifierType=email_id`, { attributes, unlinkListIds: drop, ...block }))
}

/* True when the person opted out inside Brevo itself. Throws when Brevo cannot say. */
export async function brevoOptedOut(email: string): Promise<boolean> {
  const r = await call('GET', `/contacts/${encodeURIComponent(email)}?identifierType=email_id`)
  return r.status === 404 ? false : must(r).emailBlacklisted === true
}

/* refused: Brevo said no, so it did not go out and may be tried again. unknown: no clear
   answer came back, so it may have gone out and must not be sent again. */
export async function sendBrevo(m: { to: string; subject: string; html: string; text: string; key: string }): Promise<{ result: 'sent' | 'refused' | 'unknown'; id?: string; error?: string }> {
  try {
    const r = await call('POST', '/smtp/email', {
      sender: { name: 'Indrodip, The5th Global Consulting', email: 'indrodip@10kroadmap.org' }, replyTo: { email: 'indrodip@10kroadmap.org' },
      to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text, tags: ['gravity-incomplete'], headers: { IdempotencyKey: m.key },
    })
    if (r.status < 300) return { result: 'sent', id: String(r.body.messageId || '') }
    return { result: r.status >= 500 ? 'unknown' : 'refused', error: why(r) }
  } catch (e) { return { result: 'unknown', error: `no answer from Brevo (${(e as Error).name})` } }
}
