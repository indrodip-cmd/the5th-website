/* Who gets the calendar on the /gravity form (14 questions, the $5K version).
   The form page runs the same rules in the browser (verdict() in public/gravity/apply/index.html);
   keep the two the same. The server decides again here, so nothing but a real qualified
   application starts reminders or reaches Meta as a Lead.
   Anything the rules do not name goes to a manual review, never to an automatic yes or no. */
export type Verdict = { result: 'qualified' | 'review' | 'nurture'; reason: string }

export function gravityVerdict(a: Record<string, string>): Verdict {
  const has = (k: string, start: string) => (a[k] || '').startsWith(start)
  const none = has('Clients in 12 months', 'None yet'), building = has('Stage', 'Still building my first offer')
  // Not yet: the rejected page and a free resource. No calendar.
  if (none && building) return { result: 'nurture', reason: 'start' }
  if (has('Investment', 'No, not at that level')) return { result: 'nurture', reason: 'budget' }
  if (has('Timeline', 'Just curious')) return { result: 'nurture', reason: 'curious' }
  // Indrodip reads these himself. No calendar yet.
  const review = (reason: string): Verdict => ({ result: 'review', reason })
  if (none) return review('no_clients')
  if (building) return review('no_offer')
  if (has('Stage', 'Therapist, healer or licensed')) return review('licensed')
  if (has('Clients in 12 months', '3 to 5') && (has('Coaching income', '$0') || has('Coaching income', 'Under $500'))) return review('low_income')
  if (has('Investment', 'Possibly, I would need a smaller')) return review('smaller_step')
  if (has('Decision', 'Someone else')) return review('decision')
  if (has('Investment', 'Possibly, I would need to talk') && has('Decision', 'Me and my partner')) return review('partner')
  if (has('Timeline', 'Later this year')) return review('later')
  if (has('Next 6 months', 'Clarity first')) return review('goal')
  if (/\bguarante/i.test(a['What would change'] || '')) return review('guarantee')
  const complete = ['Stage', 'Clients in 12 months', 'Coaching income', 'Next 6 months', 'Timeline', 'Investment', 'Decision'].every((k) => a[k])
  return complete ? { result: 'qualified', reason: '' } : review('incomplete')
}
