import type { Metadata } from 'next'
import MetaPixel from './MetaPixel'
import Clarity from './Clarity'

/* India audit page: full share/SEO metadata (title, desc, OG, Twitter).
   The 1200x630 og:image is a current screenshot of this landing page's hero
   (public/og/10k-roadmap-india-hero.png).
   Indexable so search + AI assistants can fetch and cite it. */
const TITLE = 'How To Close High Ticket Clients: You’ve Tried Coaches, ChatGPT And Claude. Why Aren’t You Closing Them? | The5th'
const OG_TITLE = 'How To Close High Ticket Clients: You’ve Tried Coaches, ChatGPT And Claude. Why Aren’t You Closing Them?'
const DESC =
  'Learn how to close high ticket clients. Before you spend another rupee on coaching, courses, or marketing tools, get a ₹199 business audit of your high ticket offer and sales process. Fully refundable within 7 days if it isn’t worth it.'
const URL = 'https://the5thglobal.consulting/india'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ['how to close high ticket clients', 'high ticket coaching India', 'high ticket sales', 'coaching business India', 'consultant growth India', 'predictable income', 'strategy audit', 'business roadmap', 'side business India', 'The5th Global Consulting'],
  alternates: { canonical: '/india' },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    url: URL,
    siteName: 'The5th Global Consulting',
    title: OG_TITLE,
    description: DESC,
    images: [{ url: '/og/10k-roadmap-india-hero.png', width: 1200, height: 630, alt: OG_TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: OG_TITLE,
    description: DESC,
    images: ['/og/10k-roadmap-india-hero.png'],
  },
}

/* Hide third-party feedback/survey/toolbar widgets on the funnel only, and pin
   a light theme-color so mobile browser chrome matches. */
const FUNNEL_CSS = `
  html { color-scheme: dark; background:var(--color-paper); }
  #vercel-toolbar, vercel-live-feedback, [data-vercel-toolbar-root],
  [aria-label="Feedback" i], [aria-label*="feedback" i], [title="Feedback" i],
  iframe[title*="feedback" i], iframe[title*="survey" i],
  .cs-voc-widget, [class*="feedback-button" i], #hotjar-survey, .hj-widget-container {
    display: none !important; visibility: hidden !important;
  }
`

export default function RoadmapAuditIndiaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <meta name="theme-color" content="#070A06" />
      <style dangerouslySetInnerHTML={{ __html: FUNNEL_CSS }} />
      <MetaPixel />
      <Clarity />
      {children}
    </>
  )
}
