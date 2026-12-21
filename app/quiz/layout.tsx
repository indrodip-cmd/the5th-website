import type { Metadata, Viewport } from 'next'
import './quiz.css'


const TITLE = 'Free Income Blocker Quiz: What Is Really Stopping You From Making Money? | The5th'
const DESC = 'Take the free 3-minute quiz and get your personal Income Blocker Report: the mental and money block holding your income down, what it costs you, and a 7-day plan to move it. From Indrodip Ghosh, The5th Global Consulting.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/quiz' },
  openGraph: { title: TITLE, description: DESC, url: '/quiz', type: 'website', siteName: 'The5th Global Consulting', images: [{ url: '/og/quiz-hero.png', width: 1200, height: 630, alt: 'Free Income Blocker Quiz' }] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: ['/og/quiz-hero.png'] },
}

export const viewport: Viewport = { themeColor: '#F8F2ED' }

export default function QuizLayout({ children }: { children: React.ReactNode }) {
  return <div className="qz-root">{children}</div>
}
