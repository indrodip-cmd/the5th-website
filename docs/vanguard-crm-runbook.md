# Operation Vanguard CRM: runbook

Private admin at `/admin-crm`. Owner access only (`indrodip@10kroadmap.org`). Contains no seed data.

## Access and security model

- Login reuses the existing admin email-code flow (`/api/admin/send-otp`, `/api/admin/verify-otp`). No password exists or is created.
- Every page render and every `/api/vanguard/*` handler checks the signed `a5_admin` cookie server-side and requires the email to equal the owner. Other admin allowlist entries receive 403.
- Fail-closed: if `SESSION_SECRET` is unset or shorter than 16 characters, everything returns 503. Missing or invalid cookie returns 401.
- Responses carry `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`. `/admin-crm` is covered by `Disallow: /admin` in robots.txt and is not in the sitemap or any navigation.
- Persistence: Supabase via the server-side service-role client. Tables have RLS enabled with no policies, so the public anon key cannot read them.
- There is no machine token. Muse and Duet do not call the API directly.

## One-time setup (Indrodip)

1. Apply `supabase/migrations/20261220_vanguard_crm.sql` to the production Supabase project.
2. Confirm production env has `SESSION_SECRET` (16+ chars), Supabase service-role vars, and working email delivery for the admin code.
3. Sign in at `/admin-crm` using the emailed code. Confirm the dashboard loads.
4. Settings tab: name problem categories A to E. No meanings are preset.

## Nightly update process (Muse and Duet)

No cron, no paid service, no outbound message is enabled by this build.

1. Muse or Duet prepares an update file in the format below, with `"source": "muse"` or `"duet"`.
2. Indrodip opens Import, selects the source, pastes the JSON, clicks Preview, reviews the list of creates/updates/skips, then Apply.
3. The audit trail stores `source:actor` for every change.
4. Muse or Duet then reports to Indrodip using the template below, built from the Dashboard tab or from `GET /api/vanguard/report?format=md` (owner session only).

Optional automation later requires Indrodip to provision a scoped machine credential. Not created here.

## Import format

```json
{
  "source": "muse",
  "dry_run": true,
  "rows": [
    {
      "match": { "handle": "@example", "platform": "Instagram" },
      "set": { "seen_status": "yes", "seen_at": "2026-01-01", "next_action": "Send follow-up" }
    }
  ]
}
```

- `match`: one of `id`, `handle` (+ optional `platform`), or `name`. No match creates a new person (requires `set.name`). Ambiguous match is skipped. Import never deletes.
- `set` keys: `name, handle, pool, platform, seen_status (no|yes), seen_at (YYYY-MM-DD), reply_status (none|replied|no_reply), reply_at, reply_summary, category (A-E), next_action, followup_date, followup_status (none|pending|done), call_status (none|booked|completed|no_show|cancelled), call_at (YYYY-MM-DDTHH:MM), call_outcome, sale_status (none|pending|won|lost), sale_at, sale_value, notes, excluded, excluded_reason, archived`.
- Max 500 rows per file. Invalid rows reject the whole file.
- Do not put secrets or unrelated private data in notes.

## Nightly report template

```
Operation Vanguard, <date>
Source: Muse | Duet
New people: <n>   Seen: <n>   Replies: <n>
Follow-ups due today: <n>   Overdue: <n>
Calls booked: <n>   Calls completed: <n>
Sales: <n>   Value: <n>
Conversion: seen>reply <pct>, reply>call <pct>, call>sale <pct>
Changes tonight: <created n, updated n, skipped n>
Warnings needing a decision: <list: person, code>
Tomorrow's queue: <top follow-ups and calls>
Blockers: <none | list>
```

## Verification status

- Logic unit tests: `node --experimental-strip-types --test tests/vanguard.logic.test.ts`.
- Auth negative tests run against a local server with a throwaway random `SESSION_SECRET` and no database.
- Not verifiable without production access: the real emailed-code login for the owner, and the migration applied. Do not deploy until Indrodip has signed in once on a preview and confirmed.
