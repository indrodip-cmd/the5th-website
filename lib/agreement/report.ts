export const CURRENCIES = ['USD', 'INR', 'GBP', 'EUR', 'AED', 'CAD', 'AUD', 'NZD', 'SGD']

/* Months a participant can report: from the month they signed up to the current month, at most 12. */
export function monthOptions(signedAt: Date, now = new Date()): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = []
  const start = new Date(Date.UTC(signedAt.getUTCFullYear(), signedAt.getUTCMonth(), 1))
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1))
    if (d.getTime() > now.getTime()) break
    out.push({ value: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) })
  }
  return out
}
