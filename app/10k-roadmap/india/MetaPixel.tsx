'use client'
/* Meta Pixel for the India funnel (landing, questions, schedule, thank-you).
   Base code + the first PageView load once via the layout; later client-side
   route changes fire their own PageView. Page-specific events live in the
   pages themselves (Purchase on schedule, Schedule on thank-you). */
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { META_PIXEL_ID, pixelTrack } from '@/lib/meta-pixel'

const BASE = `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`

export default function MetaPixel() {
  const pathname = usePathname()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return } // base snippet already fired the first PageView
    pixelTrack('PageView')
  }, [pathname])
  return (
    <>
      <Script id="meta-pixel-base" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: BASE }} />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img height="1" width="1" style={{ display: 'none' }} alt="" src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`} />
      </noscript>
    </>
  )
}
