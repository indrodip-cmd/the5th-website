import CheckoutView, { CheckoutConfig } from '../checkout/CheckoutView'

// Fast Forward 1:1 coaching → platform tier member_yearly (full platform +
// coaching). Set the real plan id + price via env once the Whop plan exists.
export const metadata = { title: 'Enroll in Fast Forward — Checkout | The5th' }

const config: CheckoutConfig = {
  eyebrow: 'Fast Forward',
  title: 'Six months of 1:1 coaching.',
  subtitle:
    'For people who applied and were accepted. We build your offer, your assets and your way to find clients with you, one to one.',
  features: [
    'Private 1:1 coaching for 6 months',
    'The complete The5th platform — AI, Vega & My Journey',
    'Weekly calls, community & performance tracking',
    'Custom 30 / 60 / 90-day action plans',
  ],
  plans: [
    { key: 'plan', label: 'Payment plan', price: '$1,850', cadence: '/mo × 3', note: '3 monthly payments, $5,550 in total', planId: process.env.NEXT_PUBLIC_WHOP_FASTFORWARD_PLAN_PLAN_ID || 'plan_TMxdlGR3FTwvp' },
  ],
  returnUrl: 'https://the5thglobal.consulting/checkout/complete?type=fast-forward',
  guarantee: 'Refund terms are written in the agreement, which you read and sign before you pay.',
  refundNote: 'Terms in your agreement',
  backHref: '/fast-forward',
  backLabel: 'Back to Fast Forward',
}

export default function FastForwardCheckout() {
  return <CheckoutView config={config} />
}
