import Link from 'next/link'
import { bookUrl } from '@/lib/sales-gap/config'

export default function Top() {
  return (
    <header className="sg-top">
      <Link href="/sales-gap-quiz" aria-label="The5th Global Consulting">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/the5th-global-logo-plum.png" alt="The5th Global Consulting" />
      </Link>
      <a className="sg-link" href={bookUrl('header')} target="_blank" rel="noopener noreferrer">Book a call</a>
    </header>
  )
}
