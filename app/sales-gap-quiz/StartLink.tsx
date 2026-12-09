'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

/* Carries the visitor's utm_ parameters from the landing page into the quiz, so ad
   attribution survives the click and reaches the CRM with the lead. */
export function startHref(answer?: number): string {
  if (typeof window === 'undefined') return '/sales-gap-quiz/start'
  const p = new URLSearchParams()
  new URLSearchParams(window.location.search).forEach((v, k) => { if (k.startsWith('utm_')) p.set(k, v) })
  if (typeof answer === 'number') p.set('a', String(answer))
  const s = p.toString()
  return `/sales-gap-quiz/start${s ? `?${s}` : ''}`
}

export default function StartLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter()
  return <Link className={className} href="/sales-gap-quiz/start" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); router.push(startHref()) }}>{children}</Link>
}
