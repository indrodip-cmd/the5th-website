import Link from 'next/link'
import { bookUrl } from '@/lib/sales-gap/config'

export default function Top() {
  return (
    <>
      <a className="sg-skip" href="#main">Skip to content</a>
      <header className="sg-top">
        <Link href="/sales-gap-quiz" aria-label="The5th Global Consulting, Sales Gap Quiz">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/the5th-global-logo-plum.png" alt="The5th Global Consulting" width={160} height={32} />
        </Link>
        <a className="sg-link" href={bookUrl('header')} target="_blank" rel="noopener noreferrer">Book a call</a>
      </header>
    </>
  )
}
