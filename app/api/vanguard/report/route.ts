import { requireOwner, json, PRIVATE_HEADERS } from '@/lib/vanguard/guard'
import { listPeople, recentEvents } from '@/lib/vanguard/store'
import { nightlyReport, reportMarkdown, todayISO } from '@/lib/vanguard/logic'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try {
    const sp = new URL(req.url).searchParams
    const today = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('today') || '') ? sp.get('today')! : todayISO()
    const [people, events] = await Promise.all([listPeople(), recentEvents(new Date(Date.now() - 24 * 3600 * 1000).toISOString())])
    const r = nightlyReport(people, events, today)
    if (sp.get('format') === 'md') return new Response(reportMarkdown(r), { headers: { ...PRIVATE_HEADERS, 'Content-Type': 'text/markdown; charset=utf-8' } })
    return json(r)
  } catch (e) { console.error('vanguard report', e); return json({ error: 'Server error' }, 500) }
}
