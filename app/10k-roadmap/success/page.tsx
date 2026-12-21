import { StepLegal } from '../ui'
import { Suspense } from 'react'
import Success from './Success'

export default function SuccessPage() {
  return <><Suspense fallback={null}><Success /></Suspense><StepLegal /></>
}
