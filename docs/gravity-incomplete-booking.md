# Gravity: started but not booked

Status: in production, TEST mode only. Only addresses in `booking_notify_emails` are recorded or emailed.

## Flow
1. A person passes the /gravity form and presses "Choose my call time". Name, email, phone and answers are saved before the calendar opens.
2. State becomes "Application Started Not Booked" (table `gravity_applications`, CRM tag, Brevo list).
3. Five reminders are planned: 1 hour, day 1, day 2, day 3, day 5 (table `gravity_reminders`).
4. A booking, a cancellation or an unsubscribe ends all of them. Before each email the sender also asks Cal.com and Brevo.
5. Beehiiv: people who book join with the welcome email. Everyone else joins quietly after one hour.

## Environment variables (Vercel, project the5th-website, Settings, Environment Variables)
| Name | Needed | Note |
| --- | --- | --- |
| `BREVO_API_KEY` | yes | already used by the site code; confirm it is set |
| `BEEHIIV_API_KEY`, `BEEHIIV_PUBLICATION_ID` | yes | already used by the site code; confirm they are set |
| `CAL_WEBHOOK_SECRET` | advised | instant stop when someone books or cancels directly in Cal.com |
| `BEEHIIV_BOOKED_AUTOMATION_ID` | no | audit prep automation, needs a paid Beehiiv plan |

Never put a key in the database or in this repository.

## Switching it on, in this order
1. Merge the code.
2. Apply `20261231_gravity_incomplete.sql`, then `20261231_gravity_incomplete_timer.sql`.
3. Set `vanguard_config.gravity_incomplete` to `test`. Only addresses in `booking_notify_emails` are recorded or emailed.
4. Fill in the form with one of those addresses and check the emails, Brevo and Beehiiv.
5. Set it to `live`. Set it to `off` to stop everything at once.

A preview website never goes further than `test`.

## Reminder states
`unknown` means no clear answer came back from Brevo, so the email may have gone out. It is never sent again.
