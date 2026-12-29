# Meraphi commercial portal — deployment & operations

Status: **not deployed**. Nothing in this branch has been pushed, migrated against a production database or published. Every price, rate, margin, discount, schedule and term in the seed is a **draft proposal** until the owner approves it in the portal.

## Runtime

| Part | How it runs |
| --- | --- |
| Public pages (`/`, `/id/`, work, services, …) | Prerendered static HTML at build time, as before. |
| `/pricing/`, `/id/pricing/` | Rendered per request from the **published** service snapshot (allowlisted fields). Shows a neutral “being finalised” message when nothing is published or the database is unavailable. |
| `/internal/*` | Server-rendered, session-protected staff portal. `noindex`, `Cache-Control: private, no-store`, per-request CSP nonce. |
| `/api/public/*` | Published snapshot JSON, cacheable for a few minutes. |
| `/api/internal/*` | Session-authenticated JSON API; same-origin JSON only for POST. |

The project no longer uses `output: 'export'`: a static export cannot hold secrets or run authorization. On Vercel the Next.js preset works unchanged (`npm run build`). The local `out/` preview server was replaced by `next start` (`npm run preview`, port 4180).

## Environment

See `.env.example`. Required in production:

- `DATABASE_URL` — PostgreSQL 14+ (Neon, Supabase Postgres, RDS, a VPS…). Server-only. Never prefix with `NEXT_PUBLIC_`.
- `SITE_URL` — production origin (canonical URLs, sitemap, JSON-LD).

Without `DATABASE_URL` in production the portal shows “not configured” and `/pricing` shows the neutral message. PGlite (embedded PostgreSQL in WASM) is for local development/tests only and is refused in production unless `MERAPHI_ALLOW_PGLITE=1` is set for a local `next start` preview. Use separate databases and credentials for development, staging and production.

## Supabase (chosen provider)

Supabase is used **only as managed PostgreSQL**. The app does not use Supabase Auth, the Data API, Storage or any Supabase key; it connects server-side with the database password. Do not add `@supabase/supabase-js` or any `NEXT_PUBLIC_SUPABASE_*` variable.

1. **Create the project** (owner's account): region *Southeast Asia (Singapore)*; generate a strong database password and keep it in a password manager. Use a separate project for staging.
2. **Connection strings** (Project → Connect):
   - `DATABASE_URL` = **Transaction pooler**, port **6543** — used by the app on Vercel (serverless, many short connections). `postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`
   - `DATABASE_MIGRATE_URL` = **Session pooler**, port **5432** (or the direct connection if your network has IPv6) — used only by `npm run db:migrate` and `npm run portal:bootstrap-owner`.
   - URL-encode special characters in the password. Any `?sslmode=…` in the URL is ignored; TLS is configured by the variables below.
3. **TLS**: verification is on by default. Download the CA from Project Settings → Database → SSL Configuration and put its PEM text in `DATABASE_CA_CERT` (newlines may be written as `\n` on one line). `DATABASE_SSL=no-verify` works but skips certificate verification — avoid in production.
4. **Network**: optionally enable *Enforce SSL* and, once you know the egress addresses, *Network restrictions*. Vercel functions have no fixed IPs on standard plans, so do not restrict to IPs unless you have Vercel Static IPs.
5. **Data API lockdown (automatic)**: every `db:migrate` run enables RLS (no policies) on every table in the schema and revokes all table, sequence and function privileges plus default privileges from `anon` and `authenticated`. A leaked anon key therefore reads nothing. The app is the table owner and is not affected. You may additionally turn the Data API off (Project Settings → Data API) since nothing uses it. Covered by `tests/supabase.test.mjs`.
6. **Vercel env** (Production scope only): `DATABASE_URL` (6543), `DATABASE_CA_CERT`, `DATABASE_POOL_MAX=3`, `SITE_URL`. Do **not** put `DATABASE_MIGRATE_URL` in Vercel. Set the Vercel function region to `sin1` to sit next to the database.
7. **Migrate and bootstrap from your machine** (Node 24, in this folder; keep the secrets file outside Git — `.env*.local` is ignored):

   ```sh
   # .env.supabase.local contains DATABASE_MIGRATE_URL, DATABASE_CA_CERT, SITE_URL
   node --env-file=.env.supabase.local --conditions=react-server scripts/db-migrate.mjs
   node --env-file=.env.supabase.local --conditions=react-server scripts/bootstrap-owner.mjs owner@domain https://domain
   ```

8. **Backups**: the free plan has no downloadable backups; on Pro there are daily backups (PITR as an add-on). Independently of the plan, keep your own `pg_dump -Fc "$DATABASE_MIGRATE_URL"` copies (payment evidence lives in the database). Free projects pause after a week of inactivity — use a paid plan before relying on it for client documents.

## First deploy (owner approval required)

1. Provision PostgreSQL; set `DATABASE_URL` and `SITE_URL` in the hosting environment (production scope only).
2. Run migrations from a trusted machine or a release step: `DATABASE_URL=… npm run db:migrate`. Migrations are append-only and each runs in a transaction; `002_seed_proposed_drafts` inserts the organisation, settings and **draft** proposals only — no users, no passwords, no cost rates.
3. Bootstrap the owner: `DATABASE_URL=… npm run portal:bootstrap-owner -- owner@domain https://domain`. It prints a single-use invite link valid for 24 hours and only works while no active owner exists. Open it, set a password (≥ 12 characters), then enable MFA in **Akun saya**.
4. Deploy the app (`npm run build`). Verify `/internal/` redirects to login, `/api/internal/dashboard` returns 401, `/pricing/` shows the neutral message.
5. Owner gates before any client-facing use (dashboard checklist): legal identity, tax status (PKP/non-PKP and rate), commercial policy activation, billing rate card approval, actual cost rates, published prices.

## Contact messages

`POST /api/enquiry/` stores messages from the public form in `enquiries` (migration `005_enquiries`); owner and commercial read them at `/internal/enquiries/`.

- Deploy order does not matter. Before the migration the endpoint answers 503, the form offers an email draft and the inbox says it is not active yet. The migration only adds a table.
- Same-origin JSON only, 16 KB, a hidden field for bots, 5 messages per visitor per 15 minutes and 60 per hour in total. The visitor's address is not stored, only a hash used for counting; hashes older than a day are removed when the next message arrives.
- `ENQUIRY_WEBHOOK_URL` (optional, Discord/Slack-compatible) announces the area of a new message and links to the inbox. It never sends the name, email or text.
- Message contents are not written to the server log or audit log. **Hapus permanen** removes the row, for spam and for deletion requests; backups keep it until they expire. A client created from the message is a separate record.

## Migrations & rollback

- Add a new entry to `src/server/migrations.js`; never edit an applied one.
- Before migrating production: take a backup (`pg_dump -Fc`), run against staging first.
- Rollback = restore the pre-migration backup or ship a forward migration. There are no destructive down-migrations.
- Financial records (issued quotations, acceptances, verified payments) are immutable by design; corrections are revisions or explicit reversals.

## Backup & restore

- Daily `pg_dump -Fc` (Supabase: see step 8 above) (or the provider's PITR) retained per the owner's data-retention decision; payment evidence is stored in the database (`attachments.data`), so database backups include it.
- Quarterly restore test into a scratch database: `pg_restore -d scratch backup.dump`, then `npm run db:migrate` (should be a no-op) and open the portal against it.

## Security notes

- Invite-only accounts; no public signup; no default accounts or hardcoded passwords.
- Passwords: scrypt (N=32768). Sessions: random 256-bit tokens, stored hashed, `HttpOnly` `SameSite=Lax` `Secure` cookies (`__Host-` prefix in production), 12-hour expiry, revocable per session/user; password change revokes other sessions.
- Login rate limit: 5 failures per account and 30 per IP in 15 minutes (also for MFA codes and invite acceptance). TOTP MFA (RFC 6238) with replay protection.
- Every page, Server Action and API handler re-checks the session and role; the proxy is only an optimistic redirect. Inaccessible records return 404.
- Server Actions are POST-only with Origin checks; the JSON API requires same-origin `application/json` for POST.
- Proposal content is stored as plain text and rendered escaped (no HTML storage → no stored XSS).
- Payment evidence: PDF/PNG/JPEG/WEBP identified by magic bytes, ≤ 5 MB, stored privately, downloaded only through an authenticated, `no-store`, sandboxed route.
- Audit log records actor/action/entity/version/time with redacted before/after; internal cost amounts are not copied into the audit log.
- Rate limiting uses the database; put a platform-level rate limit / WAF in front of `/internal/login` as well.

## Local development

```sh
npm ci
npm run dev                      # PGlite in .data/pglite, migrates itself
npm run portal:bootstrap-owner -- you@example.com
npm test                         # unit + integration tests (in-memory PostgreSQL)
npm run build && MERAPHI_ALLOW_PGLITE=1 npm run preview
npm run check && npm run test:browser   # against the running preview
```

Stop the dev server before running the preview (both use port 4180 and the same PGlite directory).
