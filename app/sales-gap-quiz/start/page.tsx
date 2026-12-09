import Top from '../Top'
import Quiz from './Quiz'
import { QUESTIONS } from '@/lib/sales-gap/questions'

export const metadata = { title: 'Sales Gap Quiz | The5th', robots: { index: false, follow: true }, alternates: { canonical: '/sales-gap-quiz' } }

/* A first answer given on the landing page arrives as ?a= and the quiz opens on question 2. */
export default async function StartPage({ searchParams }: { searchParams: Promise<{ a?: string }> }) {
  const raw = (await searchParams).a
  const a = raw === undefined ? NaN : Number(raw)
  const initial = Number.isInteger(a) && a >= 0 && a < QUESTIONS[0].opts.length ? a : undefined
  return (<><Top /><Quiz initialAnswer={initial} /></>)
}
