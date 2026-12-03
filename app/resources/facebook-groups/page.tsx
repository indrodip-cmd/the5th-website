import type { Metadata } from 'next'
import Directory from './Directory'
import { FACEBOOK_GROUPS } from '@/lib/facebookGroups'

const SITE = 'https://the5thglobal.consulting'
const URL = `${SITE}/resources/facebook-groups`
const TITLE = '106 Facebook Groups That Attract Clients, Grow Your Email List & Maximize Your Visibility | The5th'
const DESC = 'A curated directory of Facebook groups for coaches, consultants and female entrepreneurs — sizes, free vs. paid promo rules, admins and membership links, all in one place.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESC, url: URL },
  twitter: { title: TITLE, description: DESC },
}

const PLUM_DARK = '#2E1A35'
const GOLD = '#C9A84C'
const GOLD_DEEP = '#B0902F'
const BORDER = '#E2DCD2'
const INK_SOFT = '#4a4038'
const MUTED = '#8A8075'

export default function FacebookGroupsPage() {
  return (
    <main style={{ background: '#FAF6F0', minHeight: '100vh' }}>
      <section style={{ background: PLUM_DARK, padding: '64px 20px 56px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 11.5, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', color: GOLD, marginBottom: 16 }}>
            The5th · Free Resource
          </div>
          <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(28px, 5vw, 44px)', color: '#fff', lineHeight: 1.15, margin: '0 0 16px', letterSpacing: '-.01em' }}>
            106 Facebook Groups That Attract Clients, Grow Your Email List & Maximize Your Visibility
          </h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: 'rgba(255,255,255,.75)', margin: '0 auto' }}>
            A hand-vetted directory of {FACEBOOK_GROUPS.length} Facebook communities for coaches, consultants and
            female entrepreneurs — group size, whether free or paid promo is allowed, the admin, and a membership
            link where one exists.
          </p>
        </div>
      </section>

      <section style={{ maxWidth: 820, margin: '0 auto', padding: '44px 20px 20px' }}>
        <Directory />
      </section>

      <section style={{ maxWidth: 820, margin: '0 auto', padding: '20px 20px 72px' }}>
        <div style={{ height: 1, background: BORDER, margin: '32px 0 36px' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', color: GOLD_DEEP, marginBottom: 12 }}>
            Ready to turn that visibility into revenue?
          </div>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(22px, 3.2vw, 30px)', color: PLUM_DARK, margin: '0 0 14px', lineHeight: 1.2 }}>
            A few ways to go deeper with The5th
          </h2>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: INK_SOFT, margin: '0 0 30px', maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>
            Posting in these groups gets you seen. Turning that into a repeatable $10K/month offer is a different
            skill — here's where to start.
          </p>
          <div style={{ display: 'grid', gap: 14, textAlign: 'left' }}>
            <CtaCard
              eyebrow="Free workbook"
              title="Expertise to Income: The 10K Roadmap Workbook"
              body="A step-by-step workbook to turn what you know into a digital product, an offer and a 7-day launch plan."
              href="/book"
              cta="Get the workbook →"
            />
            <CtaCard
              eyebrow="1:1 strategy call"
              title="The 10K Roadmap Business Assessment"
              body="A personalized Business Health Score and a 90-day roadmap, built for coaches and consultants turning expertise into income."
              href="/10k-roadmap"
              cta="Get your roadmap →"
            />
            <CtaCard
              eyebrow="Research"
              title="How People Actually Buy Expertise"
              body="Fifty years of behavioral science on what makes someone trust and pay for a coach, consultant or expert."
              href="/research"
              cta="Read the research →"
            />
          </div>
        </div>
      </section>
    </main>
  )
}

function CtaCard({ eyebrow, title, body, href, cta }: { eyebrow: string; title: string; body: string; href: string; cta: string }) {
  return (
    <a href={href} style={{ display: 'block', background: '#fff', border: `1px solid ${BORDER}`, borderLeft: `3px solid ${GOLD}`, borderRadius: 14, padding: '20px 22px', textDecoration: 'none' }}>
      <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', color: MUTED, marginBottom: 6 }}>{eyebrow}</div>
      <div style={{ fontFamily: 'Georgia, serif', fontSize: 18.5, color: PLUM_DARK, margin: '0 0 8px', lineHeight: 1.25 }}>{title}</div>
      <p style={{ fontSize: 14.5, lineHeight: 1.55, color: INK_SOFT, margin: '0 0 10px' }}>{body}</p>
      <span style={{ fontSize: 14, fontWeight: 800, color: GOLD_DEEP }}>{cta}</span>
    </a>
  )
}
