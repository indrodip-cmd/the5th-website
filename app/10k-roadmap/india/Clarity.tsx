'use client'
/* Microsoft Clarity for the India funnel (/india and everything under
   /10k-roadmap/india). Mounted from both layouts. The project id is public. */
import Script from 'next/script'

const CLARITY_ID = 'zq74w3noxt'

const SNIPPET = `(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${CLARITY_ID}");`

export default function Clarity() {
  return <Script id="ms-clarity" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: SNIPPET }} />
}
