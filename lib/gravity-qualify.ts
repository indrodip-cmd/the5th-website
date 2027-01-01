/* Who gets the calendar on the /gravity form. There are two results only: qualified people see the
   calendar at once, everyone else is sent to the book checkout, /gravity/disqualification.
   The form page runs the same rules in the browser (verdict() in public/gravity/apply/index.html);
   keep the two the same. The server decides again here, so nothing but a real qualified
   application starts reminders or reaches Meta as a Lead.
   Someone with no income from work right now does not get a sales call. */
export type Verdict = { result: 'qualified' | 'nurture'; reason: string }

export function gravityVerdict(a: Record<string, string>): Verdict {
  const has = (k: string, start: string) => (a[k] || '').startsWith(start)
  const no = (reason: string): Verdict => ({ result: 'nurture', reason })
  if (has('Coaching stage', 'I just want extra income')) return no('not_coaching')
  if (has('Investment', 'No, not right now')) return no('budget')
  if (has('Investment', 'Possibly, I would need a smaller')) return no('smaller_step')
  if (has('Timeline', 'Just curious')) return no('curious')
  if (has('Timeline', 'Later')) return no('later')
  if (has('Hours each week', 'Less than 2')) return no('time')
  if (has('Work now', 'Between jobs') || has('Work now', 'Not working')) return no('no_income')
  const complete = ['Work now', 'Coaching stage', 'Hours each week', 'Timeline', 'Investment', 'Decision'].every((k) => a[k])
  return complete ? { result: 'qualified', reason: '' } : no('incomplete')
}
