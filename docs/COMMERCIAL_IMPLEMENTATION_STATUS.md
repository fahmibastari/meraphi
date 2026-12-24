# Commercial portal — implementation status

Blueprint: `internal/MERAPHI_COMMERCIAL_PORTAL_BLUEPRINT.md` v1.0 (24 Dec 2026). Branch: `feat/commercial-portal`. Status date: 24 Dec 2026.
**Not pushed, not deployed, no production database touched.** All seeded commercial numbers are drafts awaiting owner approval.

## P0 — Starting point (audit)

| Area | Before | Decision |
| --- | --- | --- |
| Framework | Next.js 16.4.6 App Router, React 19.3, Node 24, plain JS | Kept. Docs consulted in `node_modules/next/dist/docs` (auth, proxy, CSP, server actions, data security). |
| Rendering | `output: 'export'` static site, Vercel preset, local `out/` preview server | Removed static export (cannot hold secrets or authorize). Public pages are still prerendered (○/● in the build); `/pricing` and `/internal` render on the server. Preview is now `next start`. |
| Routing | Route groups `(en)` `/` and `(id)` `/id/` with catch-all pages | Kept. Added `(en)/pricing`, `(id)/id/pricing` and a separate `(portal)/internal` root layout (`lang="id"`). |
| Design tokens | ivory/charcoal/brick, Barlow + Barlow Condensed in `globals.css` | Reused for both `/pricing` and the portal (`portal.css`). No new imagery. |
| Auth / DB / API | none | Custom invite-only auth, PostgreSQL (`pg`) in production, PGlite (PostgreSQL WASM) for dev/tests, Server Actions + JSON route handlers over one domain layer. |
| Tests | `scripts/check.mjs` (static `out/`), `scripts/browser-check.mjs` (Playwright, Chrome) | Check rewritten to run against the server; added unit, integration and portal E2E tests. |

Why not Supabase/Auth.js: no account or credentials exist yet, and the blueprint forbids default accounts and requires server-side enforcement. Owner chose Supabase (25 Dec 2026), used as plain PostgreSQL only; setup in `docs/COMMERCIAL_DEPLOYMENT.md` → Supabase.

## Phases

| Phase | Status | Evidence |
| --- | --- | --- |
| P1 auth / RBAC / data | Done | `src/server/{auth,rbac,crypto,session,db,migrations}.js`, `src/proxy.js`; integration tests 1–4, E2E role checks |
| P2 catalogue & public pricing | Done | `domain/catalog.js`, `/pricing`, `/id/pricing`, `/api/public/{services,pricing}` |
| P3 rate / cost / estimate engine | Done | `lib/commercial/money.js` (10 unit tests), `domain/{rates,estimates}.js` |
| P4 proposal / quotation / versions / export | Done (print-to-PDF) | `domain/{proposals,quotations}.js`, `/internal/print/*` |
| P5 payments / maintenance / policies | Done | `domain/{payments,maintenance,admin}.js` |
| P6 security / QA / docs | Done for local; production gates open | this file, `COMMERCIAL_DEPLOYMENT.md`, `.env.example` |

## What exists

- **Public**: `Pricing / Harga` added to the main navigation (EN/ID); the services page links to it. `/pricing` shows only published, visible snapshots (allowlisted serializer), grouped by category with deliverables, exclusions, “Request a quotation”, terms and published maintenance plans; OfferCatalog JSON-LD only when prices are published. Nothing published ⇒ a neutral “being finalised” message. Privacy page notes the staff session cookie.
- **Portal (Indonesian)** at `/internal`: dashboard (real counts, outstanding verified balance, renewals, production-readiness checklist), services (draft → review → published → retired, versioned), rate cards (draft/approved/retired, duplicate-to-revise, effective dates), cost rates (owner/finance only, empty by default, amounts kept out of the audit log), clients and contacts, estimates (WBS editor with add/duplicate/reorder/remove, 3-point hours, per-line rate snapshots, explicit snapshot refresh, module/role subtotals, scenario comparison, revisions, internal CSV export), proposals (18 sections, plain text, versioned snapshots, print), quotations (MR-Q-YYYY-#### atomic numbering, lines, discount rules, payment templates, server-recalculated totals/tax/milestones, approval checks with documented owner exceptions, issue snapshot, immutable after issue, revisions supersede, acceptance record, print), payments (recorded → verified/rejected, partial payments, outstanding, evidence upload, no self-verification, over-verification blocked), maintenance (plans, contracts, bonus tiers with cap/exclusions/internal cost, usage log vs included hours), policies (margins, discount ranges, payment templates, warranty, terms; activate by owner), audit log, settings (legal identity, tax status, validity, consent text, members/roles/cost visibility, invites, session revoke), account (password, TOTP MFA, sessions).
- **Formulas** (blueprint §7) implemented with integer rupiah, basis points and centihours; missing cost ⇒ margin *unknown* (not 0) and approval blocked unless the owner records an exception; last milestone absorbs rounding.
- **Owner gates that block issuing a quotation**: policy activated, tax status configured (never assumed), legal identity filled, owner approval with written reasons for any discount needing approval, unknown/low margin, below-cost price, 30/40/30 schedule, strategic partnership (contract + risk review confirmation).

## Verification (24 Dec 2026, local, Windows, Node 24.17.0, Chrome)

| Check | Result |
| --- | --- |
| `npm test` — formula unit tests, Supabase hardening tests (Data API lockdown, TLS) + integration tests on real PostgreSQL (PGlite in memory): bootstrap, invites, rate limit, MFA, publish flow, role matrix, unknown margin, cost activation, full quote→issue→accept→DP verification, idempotency, version conflict, IDOR 404, upload sniffing, maintenance, last-owner guard, audit redaction | 25/25 pass |
| `npm run build` | pass — public pages static, portal/API dynamic |
| `scripts/check.mjs` against `next start` | PASS, 691 checks (38 public pages EN/ID, assets, parity, 404, portal redirect, noindex/no-store/CSP, API 401, cross-origin POST 403, public API allowlist) → `internal/evidence/static-check.json` |
| `scripts/browser-check.mjs` (existing public suite at 360/768/1440) | PASS, 483 checks, no browser errors |
| `scripts/portal-browser-check.mjs` (real UI, throwaway DB): owner invite → settings → policy → publish price → `/pricing` EN/ID → invite staff → 5 forbidden-route checks → commercial client+quote → owner approve with exception + issue → acceptance → print without internal data → finance records DP with PDF evidence → owner verifies → private evidence download → dashboard outstanding → developer estimate without money → mobile overflow at 390 px → session revoke | PASS, 33 checks, no browser/CSP errors → `internal/evidence/portal-browser-check.json`, screenshots in `internal/evidence/portal/` |

## Deliberate limits / open items

- **Owner decisions (§17) are not made by this work**: legal entity, PKP status and rate, real cost rates, price approval, margin thresholds, discount rules, maintenance capacity/SLA, legal terms, data retention, and confirmation that operating Meraphi fits existing employment obligations.
- PDF = browser print of a dedicated print layout (no server PDF renderer was available to audit). Exports are logged in `document_exports`.
- Proposal rich text is plain text with line breaks (no HTML stored). Proposal templates are a built-in section set, not yet owner-editable templates.
- Scenario comparison is computed on the fly from 3-point hours instead of a stored `estimate_scenarios` table; `projects`/`scope_versions` are represented by estimate project name + scope summary + revision.
- Evidence files are stored in PostgreSQL (`bytea`, ≤ 5 MB) and served through an authenticated route rather than object storage with signed URLs; move to private object storage if volumes grow.
- Login rate limiting is database-backed; add platform rate limiting/WAF in production. MFA is available but not forced; consider requiring it for owner/finance.
- Internal UI is Indonesian only (per blueprint §14); the public site stays fully bilingual.
- JSON API uses cookie sessions (no API tokens) and covers the main reads/transitions; payment evidence upload is UI-only.
- Trigon integration: not built (blueprint: manual export of approved snapshots first).
- MVP exclusions respected: no ledger, payroll, tax filing, payment gateway, CRM or e-signature provider.
