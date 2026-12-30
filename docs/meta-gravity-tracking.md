# Meta tracking for /gravity (Gravity pixel + Conversions API)

Pixel: `1232038699341968` (portfolio 1041352725688081, USD ad account 2363214161125658).
Only the four /gravity pages use this pixel. The India funnel keeps its own pixel (`lib/meta-pixel.ts`).

## Events

| Event | Real trigger | Browser | Server (CAPI) | Event ID |
|---|---|---|---|---|
| PageView | any /gravity page loads | track-gravity.js | /api/meta/event | `pv.<uuid>` |
| ViewContent | /gravity/apply opens (once per visit) | track-gravity.js | /api/meta/event | `view.<uuid>` |
| CompleteRegistration | application finished, any answers | apply page | /api/leads/capture | `reg.<uuid>` |
| Lead | application finished and qualified | apply page | /api/leads/capture | `lead.<uuid>` |
| Schedule | Cal.com booking made | thank-you page | /api/quantum/booked (booking read back from Cal.com) | `sched.<booking uid>` |
| Contact | click on a mailto, tel or WhatsApp link | track-gravity.js | /api/meta/event | `cont.<uuid>` |
| Purchase | Whop payment.succeeded by a contact tagged gravity-apply | none | lib/whop-fulfillment.ts | `purchase.<receipt id>` |

Contact has no trigger today, because no Gravity page has such a link. Purchase only covers payments made through Whop.

Matching: the server sends email, phone, first and last name, country and the visitor id as SHA-256 hashes, plus IP, user agent, `_fbp` and `_fbc` (or one built from `fbclid`). The browser pixel gets none of these.
A browser that sends Global Privacy Control gets no Meta tracking from the browser or the server.

## Environment variables (Vercel project settings)

- `META_CAPI_TOKEN`: the Conversions API access token from Events Manager (pixel 1232038699341968 > Settings > Conversions API > Generate access token). Production and Preview. Server-only: never prefix it with `NEXT_PUBLIC_`. Without it, all server sends are skipped and the site works as before.
- `META_TEST_EVENT_CODE`: the code from Events Manager > Test events. Preview only. The code ignores it in production.
- Optional: `META_GRAVITY_PIXEL_ID` (defaults to the pixel above), `META_GRAPH_VERSION` (defaults to v24.0).

## Testing on a preview

1. Set both variables for Preview, then redeploy the preview.
2. Open Events Manager > Test events and the preview's /gravity URL.
3. Expect PageView twice (Browser and Server, marked deduplicated), then ViewContent on /gravity/apply.
4. CompleteRegistration, Lead and Schedule need a real form submission and booking, which also writes to the CRM, emails the owner and schedules texts. Use a test email and phone you own, and cancel the Cal.com booking afterwards.
