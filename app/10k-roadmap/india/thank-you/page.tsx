import { StepLegal } from '../../ui'
import { Suspense } from 'react'
import ThankYou from './ThankYou'

export default function ThankYouPage() {
  return <><Suspense fallback={null}><ThankYou /></Suspense><StepLegal /></>
}
