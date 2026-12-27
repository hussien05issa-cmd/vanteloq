# Production integration release: initial code audit (2026-12-26)
Reviewed repository commit `beecb3469887ef68e03c3ea29d5ad9ced7156b2c`. This is a source audit and first hardening slice, NOT a provider certification or production release. No credentials, customer records or external provider accounts were accessed. Current hosting configuration/approvals and any hosted revision lag remain unknown.

## Current architecture and release blockers

The current repo is a Cloudflare/Vinext application using D1, R2 and Supabase authentication. Reuse tenant-scoped D1 queries, membership/permission checks, integration source authority, existing provider-specific adapters, review workflows, and D1 migrations; do not introduce a second PostgreSQL business-data store based on architectural assumptions. See `domain/integration-availability.ts`, `app/integration-catalog.ts`, `domain/integration-capabilities.ts`, `domain/integration-data-readiness.ts`, `server/integrations/source-authority.ts`, `server/integrations/sync-scheduler.ts` and `docs/connector-capabilities-review-2026-10-01.md`. The ten IDs in the preview list are deliberate; do not remove them without current capability-specific acceptance proof. The public catalog currently advertises availability for R-Series, Square and Slack; it is not proof of present hosted production access.

| Entry | Source finding | Next verifiable gate |
|---|---|---|
| Lightspeed X-Series | Adapter and sync source present; preview gate | Production retailer/approved scopes, complete history, mapped outlets and source reconciliation |
| Lightspeed R-Series | Public path; commercial data importer | Fresh authorized merchant test, costs/returns/mappings and verified report period |
| Shopify | Shopify route aliases to shared Shopify implementation; preview | Distribution, protected customer data/history access, channel classification and dedup |
| Shopify POS | Shared Shopify implementation with POS product path; preview | Same store plus selected retail locations; confirm no overlap with online facts |
| Square | Public path; resumable staged commerce sync | This PR hardens test/production split; full worker test, legacy provenance review and production acceptance still required |
| Clover | OAuth, locations, webhook and commerce sync present; preview | Merchant product/region/access and end-to-end report reconciliation |
| Stripe | Balance transaction/fee/payout review only; preview | Merchant—not Vanteloq billing—authorization, payout matching and deliberate reporting eligibility |
| Moneris | Payments review only; promotion gate | Correct Canadian product/report entitlement; refund/fee/settlement evidence |
| Plaid | Link, sync, disconnect, deletion, webhook; production eligibility gate | Current Plaid approval, allowed Canadian institutions, pending/posted reconciliation |
| QuickBooks Online | Company identity verification, ledger import disabled | Approved accounting access, chart/invoice/bill/GL import and reconciliation design |
| Xero | Provider build required; no route/adapter identified | Implement scoped tenant authorization, ingestion, reviewed ledger mapping, certification/access |
| GA4 | Shared Google adapter/routes; preview | Selected property, valid metrics and fresh Google approval/production test |
| Search Console | Shared Google measurement adapter; preview | Selected property, complete/limited data evidence and separate SEO report |
| Google Business Profile | Shared Google adapter; confirmed review replies are existing capability | Approved API access and selected locations; separate read/explicit reply scope |
| Google Ads | Shared workflow and access/reporting modules | Production developer token, approved use, selected customers and reporting acceptance |
| Meta | Marketing adapter; approved-account measurement; existing confirmed campaign actions | App review, scopes, report coverage; organic insights unsupported in current registry |
| DoorDash | Coming Soon; no marketplace ingestion route identified | Partner approval plus permitted financial/order adapter or reviewed CSV fallback |
| Uber Eats | Coming Soon; no reporting ingestion route identified | Applicable written reporting access and merchant/store adapter |
| Deel | Finalized aggregate payroll review only; preview | Product/partner entitlement and approved payroll summaries, finance restricted; no payroll writes |
| Slack | Public selected-channel authorized link/share with explicit confirmation | Real consent and revocation walkthrough; automatic alerts not implemented |
| CSV | Reviewed daily-metric import source and tests | Retest templates, validation, duplicate handling and exact source totals |
| Google Drive / selected Sheets | Linked-files service + Google callback; gated by GOOGLE_FILES_ENABLED | Check current scope/verification; prefer narrow file selection where supported; selected file review |
| Google Calendar | Local calendar date domain found; no dedicated provider sync route identified in this tree | Implement/verify approved calendar connection, sync tokens, recurrence and explicit event write |
| Microsoft OneDrive | Linked-files service + Microsoft callback; gated by MICROSOFT_FILES_ENABLED | Publisher/consent verification and authorized selected-file review, deletion and production walkthrough |

Existing metadata includes historical September/October reviews; none constitutes current production approval. Provider logos are handled locally; see `app/integration-brand-logo.tsx` and `docs/brand-asset-sources.md`. Verify actual permitted use and the current per-product marks. Do not infer authorization from a logo, environment variable or sandbox result. Do not change public badges or remove preview IDs for unverified functionality.

## First code change: Square environment gates

Before this change Square's readiness `mode` was `read_only_staged_sync` in both host environments; the presentation and server rollout logic did not use its separate `environment`. Sandbox configuration could start normal customer authorization, and approval and sync publication lacked explicit runtime test-host guards. This patch:
- recognizes Square's production environment in the authenticated availability calculation and server authorization guard;
- binds new connection namespaces to the selected environment; prevents a stamped account from being synchronized or a pending callback exchanged on the other host;
- ensures a sandbox runtime or tagged sandbox source cannot newly approve/publish Square business metrics;
- presents connected sandbox records as test-only, retaining review and disconnection flows (no automatic deletion);
- leaves existing historical production namespace compatibility intact. Legacy namespaces do not establish origin; audit preexisting Square records against authorized production merchant evidence before any rollout. Do not treat those historical records as newly certified or automatically relabel/delete them. An untagged connection cannot operate in sandbox under this patch.

No schema migrations, customer data mutations, provider approvals, dependency changes, or public rollout flag changes. Existing product actions elsewhere are not changed. The worker fixture uses production-shaped configuration **only with synthetic mocked API responses**; no live production call should be performed in this fixture. It additionally exercises sandbox authorization denial, environment mismatch, and sandbox approval denial.

## Test evidence

Local source-slice validation using Node v24.24.0 and a local extension-resolution test hook: `customer-integration-availability.test.ts`, `connector-guidance.test.ts`, `integration-catalog.test.ts`, `integration-source.test.ts`, `integration-capabilities.test.ts`, `provider-report-contracts.test.ts` — 53 tests passed. This is not a full build. A complete git checkout could not be established in the current execution environment because the HTTPS certificate chain was rejected; repository files were retrieved via the authorized GitHub connector. The complete worker integration suite, dependency installation, build/typecheck/lint, provider production acceptance, and deployment were not performed. Run `npm run check` and the Square flow in the normal repository environment before merger; record actual CI results. Verify additional legacy compatibility and all read models before setting any new production flag.

## Next execution order

1. Run complete CI/typecheck/lint and synthetic worker tests on this branch, review source namespace compatibility, and establish historical Square environment provenance without deleting data.
2. Establish one verified production control account per currently implemented provider; capture approved scope and country/merchant type, initial and incremental import, reconciliation and tenant isolation proof. Share only redacted control totals.
3. Close missing accounting, delivery, calendar and remaining marketing/delivery report mappings using approved provider contracts, reviewed canonical data and field-level source attribution. Extend existing review/authority model rather than combining POS sales, payouts and bank deposits as revenue.
4. Verify brand asset usage, responsive UI and honest per-capability statuses. Obtain access/approval for provider and file scopes and privacy/legal review before exposing them publicly; use the existing review-based file/CSV import where direct access is unavailable.
5. Release capability by capability via verified rollouts and current evidence; no production enabling or marketing updates on this draft.
