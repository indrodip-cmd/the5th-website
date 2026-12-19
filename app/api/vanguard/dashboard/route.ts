import { requireOwner, json } from '@/lib/vanguard/guard'
import { listPeople } from '@/lib/vanguard/store'
import { dashboard, todayISO } from '@/lib/vanguard/logic'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: Request) {
  const a = requireOwner(req); if (a instanceof Response) return a
  try {
    const sp = new URL(req.url).searchParams
    const range = sp.get('range') === 'week' ? 'week' : 'day'
    const today = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('today') || '') ? sp.get('today')! : todayISO()
    const people = await listPeople()
    const d = dashboard(people, { today, range })
    const lite = (ids: string[]) => ids.map((id) => people.find((p) => p.id === id)).filter(Boolean).map((p) => ({ id: p!.id, name: p!.name, handle: p!.handle, followup_date: p!.followup_date, next_action: p!.next_action, call_at: p!.call_at }))
    return json({ ...d, queues: { today: lite(d.queues.today), this_week: lite(d.queues.this_week), upcoming_calls: lite(d.queues.upcoming_calls) }, warnings: d.warnings.map((w) => ({ ...w, name: people.find((p) => p.id === w.person_id)?.name || '' })) })
  } catch (e) { console.error('vanguard dashboard', e); return json({ error: 'Server error' }, 500) }
}
