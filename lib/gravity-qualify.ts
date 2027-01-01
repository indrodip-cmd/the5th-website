/* Who gets the calendar on the /gravity form. There are two results only: qualified people see the
   calendar at once, everyone else is sent to the book checkout, /gravity/disqualification.
   The form page runs the same rules in the browser (verdict() in public/gravity/apply/index.html);
   keep the two the same. The server decides again here, so nothing but a real qualified
   application starts reminders or reaches Meta as a Lead.
   The only answer that turns someone away is that they cannot invest in The Collective right now. Everything
   else (job, stage, hours, timing) is for the call. */
export type Verdict = { result: 'qualified' | 'nurture'; reason: string }

export function gravityVerdict(a: Record<string, string>): Verdict {
  const has = (k: string, start: string) => (a[k] || '').startsWith(start)
  const no = (reason: string): Verdict => ({ result: 'nurture', reason })
  if (has('Investment', 'No, not right now')) return no('budget')
  const complete = ['Work now', 'Coaching stage', 'Hours each week', 'Timeline', 'Investment', 'Decision'].every((k) => a[k])
  return complete ? { result: 'qualified', reason: '' } : no('incomplete')
}
