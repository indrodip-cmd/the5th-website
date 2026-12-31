/* Who gets the calendar on the /gravity form: people with a job who want to become a coach.
   The form page runs the same rules in the browser (verdict() in public/gravity/apply/index.html);
   keep the two the same. The server decides again here, so nothing but a real qualified
   application starts reminders or reaches Meta as a Lead.
   Someone without a paycheck is never turned away and never sold to by a machine: Indrodip reads it. */
export type Verdict = { result: 'qualified' | 'review' | 'nurture'; reason: string }

export function gravityVerdict(a: Record<string, string>): Verdict {
  const has = (k: string, start: string) => (a[k] || '').startsWith(start)
  // Not yet: the rejected page and a free next step. No calendar.
  if (has('Coaching stage', 'I just want extra income')) return { result: 'nurture', reason: 'not_coaching' }
  if (has('Investment', 'No, not right now')) return { result: 'nurture', reason: 'budget' }
  if (has('Timeline', 'Just curious')) return { result: 'nurture', reason: 'curious' }
  // Indrodip reads these himself. No calendar yet.
  const review = (reason: string): Verdict => ({ result: 'review', reason })
  if (!has('Work now', 'Full-time job') && !has('Work now', 'Part-time or contract')) return review('no_job')
  if (has('Hours each week', 'Less than 2')) return review('time')
  if (has('Investment', 'Possibly, I would need a smaller')) return review('smaller_step')
  if (has('Decision', 'Someone else')) return review('decision')
  if (has('Investment', 'Possibly, I would need to talk') && has('Decision', 'Me and my partner')) return review('partner')
  if (has('Timeline', 'Later')) return review('later')
  if (/\bguarante/i.test(a['What would change'] || '')) return review('guarantee')
  const complete = ['Coaching stage', 'Hours each week', 'Timeline', 'Investment', 'Decision'].every((k) => a[k])
  return complete ? { result: 'qualified', reason: '' } : review('incomplete')
}
