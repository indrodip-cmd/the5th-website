import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './sg.css'

/* Fonts are vendored in app/fonts, so the build never depends on reaching Google. */
const serif = localFont({
  src: [
    { path: '../fonts/cormorant-normal.woff2', style: 'normal', weight: '300 700' },
    { path: '../fonts/cormorant-italic.woff2', style: 'italic', weight: '300 700' },
  ],
  variable: '--sg-serif', display: 'swap',
})
const sans = localFont({ src: '../fonts/dmsans.woff2', weight: '100 1000', variable: '--sg-sans', display: 'swap' })

const TITLE = "What's Killing Your Sales Calls? Take the 2-Minute Sales Gap Quiz | The5th"
const DESC = 'A 25-question sales assessment for coaches and consultants. Get your Sales Gap Score and a detailed branded PDF showing where your sales are leaking: leads, show-ups, discovery, pricing, closing and follow-up.'

const OG = { url: '/og/sales-gap-quiz.jpg', width: 1200, height: 630, alt: 'Sales Gap Quiz question: How many sales calls do you have booked in a typical month? with four answer options.' }

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ['sales gap quiz', 'sales assessment for coaches', 'sales call quiz', 'consultant sales diagnostic', 'why am I not closing clients', 'close rate quiz', 'discovery call assessment'],
  alternates: { canonical: '/sales-gap-quiz' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: { title: TITLE, description: DESC, url: '/sales-gap-quiz', type: 'website', siteName: 'The5th Global Consulting', locale: 'en_US', images: [OG] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: [{ url: OG.url, alt: OG.alt }] },
}
export const viewport: Viewport = { themeColor: '#231029' }

export default function SalesGapLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${serif.variable} ${sans.variable} sg-root`}>{children}</div>
}
