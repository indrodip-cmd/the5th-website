import { Suspense } from 'react'
import Top from '../Top'
import Results from './Results'

export const metadata = { title: 'Your Sales Gap Report | The5th', robots: { index: false, follow: false } }

export default function ThankYouPage() {
  return (<><Top /><Suspense fallback={null}><Results /></Suspense></>)
}
