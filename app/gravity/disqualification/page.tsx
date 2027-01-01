import Disqualified from './Disqualified'

/* Where the /gravity and /quantum forms send everyone they turn away: the $4.99 book with its checkout on the page.

   NO META HERE, ON PURPOSE. This page must never load a Meta pixel or send an event to Meta, so the ads do not
   learn from people who did not qualify. Do not add /gravity/track-gravity.js. The rest of the rule lives in:
     public/gravity/apply/index.html   turnAway() sends no event
     app/api/leads/capture/route.ts    server events for qualified people only
     lib/whop-fulfillment.ts           a book sale is never reported as a Purchase
     app/layout.tsx                    the Whop pixel is off on this page */
export const metadata = {
  title: 'Start with the book: Expertise to Income | The5th',
  description: 'A call is not the right next step right now. Start with the book.',
  robots: { index: false, follow: false },
}

export default function DisqualificationPage() {
  return <Disqualified />
}
