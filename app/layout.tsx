import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import Script from 'next/script';
import PageTracker from './PageTracker';

const SITE_JSONLD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://the5thglobal.consulting/#organization",
      name: "The5th Global Consulting",
      alternateName: "The5th",
      url: "https://the5thglobal.consulting/",
      logo: { "@type": "ImageObject", url: "https://the5thglobal.consulting/images/the5th-global-logo-onwhite.png" },
      founder: { "@id": "https://the5thglobal.consulting/#indrodip" },
      sameAs: [
        "https://www.instagram.com/the5thconsulting/",
        "https://open.spotify.com/show/033AYgOaBgPXGTAlNfLJfn",
        "https://www.facebook.com/withindrodip",
        "https://www.linkedin.com/in/marketing-growth-consultant/",
      ],
    },
    {
      "@type": "Person",
      "@id": "https://the5thglobal.consulting/#indrodip",
      name: "Indrodip Ghosh",
      jobTitle: "Founder & Marketing Growth Consultant",
      worksFor: { "@id": "https://the5thglobal.consulting/#organization" },
      url: "https://the5thglobal.consulting/about",
      image: "https://the5thglobal.consulting/images/founder.png",
      sameAs: [
        "https://www.facebook.com/withindrodip",
        "https://www.linkedin.com/in/marketing-growth-consultant/",
        "https://www.instagram.com/the5thconsulting/",
        "https://open.spotify.com/show/033AYgOaBgPXGTAlNfLJfn",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://the5thglobal.consulting/#website",
      url: "https://the5thglobal.consulting/",
      name: "The5th Global Consulting",
      publisher: { "@id": "https://the5thglobal.consulting/#organization" },
    },
    {
      "@type": "WebSite",
      "@id": "https://the5thglobal.consulting/#platform",
      url: "https://platform.the5thglobal.consulting/",
      name: "The5th Platform",
      publisher: { "@id": "https://the5thglobal.consulting/#organization" },
    },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL("https://the5thglobal.consulting"),
  title: "The5th AI Business Assessment | The5th Global Consulting",
  description: "A premium AI assessment that reads your coaching or consulting business, gives you a Business Health Score, names your biggest opportunity, and builds your personalised 90-day roadmap. Built for professionals over 40.",
  openGraph: {
    title: "The5th AI Business Assessment | The5th Global Consulting",
    description: "Get a Business Health Score, your biggest opportunity, and a personalised 90-day roadmap, built by AI for professionals turning expertise into income.",
  },
  twitter: {
    title: "The5th AI Business Assessment | The5th Global Consulting",
    description: "Get a Business Health Score, your biggest opportunity, and a personalised 90-day roadmap, built by AI for professionals turning expertise into income.",
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Instrument+Sans:wght@400;500;600;700&display=swap" />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-T45WJY6Q2W"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-T45WJY6Q2W');
          `}
        </Script>
        {/* Whop Pixel — biz_nKXxpj4hLE61K7 · site-wide conversion tracking (quiz + booking funnel) */}
        <Script id="whop-pixel" strategy="lazyOnload">
          {`if(location.pathname.indexOf('/gravity/disqualification')!==0){!function(w,d,s,u,n,a,b){if(w[n])return;a=w[n]={q:[],t:+new Date,s:[],o:u,track:function(){a.q.push([+new Date].concat([].slice.call(arguments)))},setScope:function(){a.s=[].slice.call(arguments).filter(function(x){return typeof x==="string"});a.q.push([+new Date,"setScope"].concat(a.s))},scope:function(){var c=[].slice.call(arguments);return{track:function(){a.q.push([+new Date].concat([].slice.call(arguments)).concat([{__scope:c}]))}}}};b=d.createElement(s);b.async=1;b.src=u+"/s.js";d.getElementsByTagName(s)[0].parentNode.insertBefore(b,d.getElementsByTagName(s)[0])}(window,document,"script","https://t.whop.tw","whop");whop.setScope("biz_nKXxpj4hLE61K7");whop.track("page");}`}
        </Script>
        {/* Microsoft Clarity — session recordings + heatmaps */}
        <Script id="ms-clarity" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "xk846cesvj");
          `}
        </Script>
        {/* First-party analytics — feeds the /admin command center */}
        <Script src="/track.js" strategy="afterInteractive" />
        {/* Cookie / privacy consent banner — shown site-wide */}
        <Script src="/cookie-consent.js" strategy="afterInteractive" />
        {/* Carolina — concierge chat widget (sales + booking) */}
        <Script src="/carolina.js?v=20261230" strategy="lazyOnload" />
        {/* Personalization layer — greets known visitors by name site-wide */}
        <Script src="/personalize.js" strategy="lazyOnload" />
        <Script src="/alive.js?v=20261229" strategy="lazyOnload" />
        {/* Whop embedded checkout loader — powers the $1 trial checkout on the offer page */}
        <Script src="https://js.whop.com/static/checkout/loader.js" strategy="lazyOnload" />
        {/* Google reCAPTCHA v3 — invisible bot protection on lead forms (loads only when configured) */}
        {process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && (
          <Script src={`https://www.google.com/recaptcha/api.js?render=${process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}`} strategy="afterInteractive" />
        )}
        {/* Structured data: Organization + Person (Indrodip Ghosh) + WebSite with sameAs */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }} />
      </head>
      <body style={{ margin: 0, padding: 0, background: '#F8F2ED' }}>{children}<PageTracker /><Script src="/theme-fix.js" strategy="lazyOnload" /><Analytics /></body>
    </html>
  );
}
