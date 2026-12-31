# Meta tracking for /gravity (Gravity pixel + Conversions API)

## IDs

| ID | Value | Where it is used |
|---|---|---|
| Gravity pixel | `1232038699341968` | `public/gravity/track-gravity.js` (PIXEL), `lib/meta-capi.ts` (GRAVITY_PIXEL_ID). Fixed in code, no setting can change it. |
| Portfolio | `1041352725688081` | Not used in code. Domain verification and the token are made there. |
| USD ad account | `2363214161125658` | Not used in code. Ads only. |
| Page | `1485873251278836` | Not used in code. Ads only. |
| Domain | `the5thglobal.consulting` | /api/meta/event only accepts events whose page is on the same host as the request. |
| Old India pixel | `1588284333057366` | Only `lib/meta-pixel.ts` (India Next.js pages) and `public/10k-roadmap/india2/index.html`. Not loaded on any /gravity page. |

The four Gravity pages (/gravity, /gravity/apply, /gravity/thank-you, /gravity/not-yet) load only Google tag G-T45WJY6Q2W, /track.js (first-party analytics, no Meta) and /gravity/track-gravity.js. All Meta calls use `trackSingle` with the Gravity pixel, so they reach only that pixel even if another pixel were ever loaded on the page.
Cal.com: the event type the form books (1:1 Consultation, id 8141715, slug 1-1-consultation) has no apps in its metadata, so no Meta Pixel app fires inside the calendar (checked Dec 30, 2026 through the Cal.com API).

## Environment variables (server only)

| Name | Where | What happens without it |
|---|---|---|
| `META_CAPI_TOKEN` | Vercel, Production and Preview, marked Sensitive | Every server send is skipped. The browser pixel still works. |
| `META_TEST_EVENT_CODE` | Vercel, Preview only | Read only when `VERCEL_ENV` is `preview`; never in production. |

Never prefix either with `NEXT_PUBLIC_`. The token is sent to Meta in the request body, never in a URL, and is never logged.

## Events

| Event | Page and step | Browser | Server | Shared event_id | Parameters |
|---|---|---|---|---|---|
| PageView | every Gravity page | yes | /api/meta/event | `pv.<uuid>` | none |
| ViewContent | /gravity/apply opens, once per visit | yes | /api/meta/event | `view.<uuid>` | content_name, content_category |
| CompleteRegistration | apply form sent: qualified, manual review or turned away | yes, after the save succeeds | /api/leads/capture | `reg.<uuid>` | content_name, content_category, status (server) |
| Lead | apply form finished and qualified | yes, after the save succeeds | /api/leads/capture, only if the server's own check of the answers agrees | `lead.<uuid>` | content_name, content_category |
| Schedule | Cal.com booking on the apply page | thank-you page | /api/quantum/booked, booking read back from Cal.com | `sched.<booking uid>` | content_name |
| Purchase | Whop payment.succeeded by a contact tagged gravity-apply | no | lib/whop-fulfillment.ts, live webhook only | `purchase.<Whop receipt id>` | value, currency, content_name |
| Contact | **not implemented**: the email links on the Gravity pages are not tracked | no | no | none | none |

Optimise ads on Lead (or Schedule once bookings build up). CompleteRegistration also counts people the form turns away, so it is for reporting only.
Who qualifies is decided by lib/gravity-qualify.ts on the server and the same rules in the apply page. Manual review and "not yet" applications never send a Lead. Someone who closes the page before pressing See If I Qualify is saved in the CRM as unfinished and sends nothing to Meta.

Matching: browser and server events share event_name and event_id, action_source `website`, the page URL, `_fbp` and `_fbc` (or one built from `fbclid`). The server adds client IP, user agent and, where the form collected them, SHA-256 hashes of email, phone, first and last name, country and the site's visitor id. The browser pixel gets none of the personal fields. Global Privacy Control, or a saved Marketing opt-out in the site's cookie settings (localStorage the5th_cookie_consent_v1), turns off Meta tracking in the browser and on the server. The Privacy Policy (section 6), Data & Cookies Policy and California notice describe this.

## Purchase (Whop)

- Signature: checked by app/api/integrations/whop/webhook before anything runs. The admin replay route never reports a Purchase.
- Repeats: Whop's webhook id dedupe, plus the event_id `purchase.<receipt id>` on Meta's side.
- Value and currency: Whop `usd_total` (USD), else `total` and its currency.
- Who counts: only buyers whose email matches a CRM contact tagged gravity-apply. A buyer who pays with a different email is missed.
- Refunds: not sent. Meta cannot take a Purchase back.
- Every successful payment counts, including subscription renewals.

## Adding the token (Indrodip or Hope only, never in chat)

1. Meta Events Manager, portfolio The5th Global Consulting (1041352725688081) > Data sources > pixel 1232038699341968 > Settings > Conversions API > Generate access token. Copy it straight into Vercel in the next step.
2. Vercel > indrodip-cmd's projects > the5th-website > Settings > Environment Variables > Add: key `META_CAPI_TOKEN`, paste the token, environments Production and Preview only, Sensitive on, Save.
3. Events Manager > the same pixel > Test events > copy the test code. In Vercel add key `META_TEST_EVENT_CODE`, environment Preview only, Save.
4. Redeploy the branch preview (Deployments > the newest claude/gravity-meta-capi deployment > Redeploy), or ask Danny to push a commit, which redeploys it.

## Domain verification (Indrodip or Hope)

Business settings > portfolio 1041352725688081 > Brand safety and suitability > Domains > Add > the5thglobal.consulting. Either add the TXT record it shows at the domain's DNS provider, or choose the meta-tag method and send Danny the tag's content value (it is public, not a secret) to add to the home page; it verifies after the merge is live.

## Test events checklist (after the token and test code are added to Preview)

1. Redeploy the branch preview so it picks up the variables.
2. Events Manager > pixel 1232038699341968 > Test events. Keep it open.
3. Open the preview's /gravity. Expect PageView from Browser and Server, shown as deduplicated.
4. Open /gravity/apply. Expect PageView and ViewContent, both deduplicated.
5. Real form tests (they write to the CRM, email the owner and schedule texts, so they need Indrodip's yes first):
   a. Finish the form with answers that qualify: CompleteRegistration and Lead, both deduplicated.
   b. Book a Cal.com time: Schedule on /gravity/thank-you, deduplicated with server event `sched.<uid>`. Cancel the booking afterwards.
   c. Finish the form with "No, not at that level right now" on the investment question: CompleteRegistration only, no Lead.
6. In each server event, check that event_source_url, fbp and fbc are present and that Event match quality shows email and phone.
7. Purchase cannot be tested this way. It needs a real Whop payment by a Gravity applicant.
