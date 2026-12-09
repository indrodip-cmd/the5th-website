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

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/sales-gap-quiz' },
  openGraph: { title: TITLE, description: DESC, url: '/sales-gap-quiz', type: 'website', siteName: 'The5th Global Consulting' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC },
}
export const viewport: Viewport = { themeColor: '#231029' }

export default function SalesGapLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${serif.variable} ${sans.variable} sg-root`}>{children}</div>
}
