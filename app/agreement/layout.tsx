import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import '../sales-gap-quiz/sg.css'
import './ag.css'

const serif = localFont({
  src: [
    { path: '../fonts/cormorant-normal.woff2', style: 'normal', weight: '300 700' },
    { path: '../fonts/cormorant-italic.woff2', style: 'italic', weight: '300 700' },
  ],
  variable: '--sg-serif', display: 'swap',
})
const sans = localFont({ src: '../fonts/dmsans.woff2', weight: '100 1000', variable: '--sg-sans', display: 'swap' })

export const metadata: Metadata = {
  title: 'Programme Participation Agreement | The5th',
  description: 'Read, tick and sign your Programme Participation Agreement with The5th Global Consulting, then download your signed copy.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true, nosnippet: true } },
}
export const viewport: Viewport = { themeColor: '#231029' }

export default function AgreementLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${serif.variable} ${sans.variable} sg-root`}>{children}</div>
}
