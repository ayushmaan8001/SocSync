# SocSync Prototype Verification Report

**Date:** 2026-11-29 (Asia/Calcutta)  
**Result:** **Not fully verified; not ready to call a functional or pilot-ready prototype.**  
**Scope:** Source review and checks possible in the current development environment. No real resident or financial data was used.

Latest code checks after the login fix: `pnpm lint`, `pnpm typecheck`, `pnpm test` (10 files/31 tests), `pnpm build`, and `pnpm test:e2e --workers=1` (2 tests) all passed. PostgreSQL migrations and seed also completed; the live API readiness endpoint is healthy.

## Summary

The backend P1-P10 source slices and role-aware Next.js portal are implemented. Project PostgreSQL and Valkey are now running in isolated Compose containers at ports 5433 and 6380; the separate host PostgreSQL service on 5432 was not used or modified. Migrations were applied and the two synthetic societies seeded. API readiness reports database and Valkey up. A CSRF-protected manager login and authenticated session retrieval succeeded through the API, and Edge browser sign-in reached the manager dashboard. `pnpm test:e2e --workers=1` passed (2 tests): responsive logo/sign-in rendering and manager authentication. The Playwright API origin is `localhost` to preserve same-site session cookies. The prototype is still **not fully verified or pilot-ready**; the live authentication result does not establish other workflows or tenant isolation.

## Verification results

| Check | Result | Evidence and limits |
|---|---|---|
| ESLint | Passed | `pnpm lint` passed after the guard-order fix and test setup changes. |
| TypeScript | Passed | `pnpm typecheck` passed after the guard-order fix. |
| Vitest | Passed | 10 files, 31 tests. Includes unit policy tests, API health liveness, unauthenticated society-route denial and guard-order metadata checks. These tests do not connect to PostgreSQL/Valkey. |
| Production build | Passed | `pnpm build` completed for NestJS and Next.js after the guard-order fix. |
| Dependency peer compatibility | Passed | `pnpm peers check`: no peer dependency issues. |
| Playwright browser tests | Passed (2) | Logo/sign-in UI renders at 390x844 and 1440x900; seeded Lakeview manager signs in and reaches the dashboard in Edge. |
| Local frontend HTTP | Passed | Development server started and `GET /` returned HTTP 200. |
| Local API liveness | Passed | Development server started and `GET /api/v1/health/live` returned HTTP 200. |
| Local API readiness | Passed | `GET /api/v1/health/ready` returned `ready` with PostgreSQL and Valkey both `up`. |
| API health HTTP unit test | Passed | Nest test application returned HTTP 200 from liveness without external services. |
| Unauthenticated access | Passed | Society-scoped structure route returns HTTP 401 without a session. |
| Role/permission unit tests | Passed | Owner lacks manager-only permission; mocked permission guard denies access. Controller metadata test verifies SessionGuard precedes PermissionGuard on all nine business controllers. |
| `pnpm db:generate` | Previously passed; latest retry blocked | Migrations through `0006_jittery_scarlet_spider.sql` were generated before this audit. The audit retry failed in Drizzle Kit with Node `uv_os_get_passwd returned ENOMEM` before schema comparison. No schema source changed after migration 0006. |
| Migration application | Passed | `pnpm db:migrate` applied all pending migrations to the isolated project database using the Drizzle ORM migrator. A composite visitor foreign-key prerequisite was fixed in the unapplied migration and snapshots first. |
| Seed data | Passed | `pnpm db:seed` created/updated synthetic manager, owner, tenant, security guard, treasurer and maintenance manager accounts across two societies. |
| Database integration suite | Not configured / not run | No DB-backed integration tests exist. Testcontainers dependencies are present but no workflow test uses them. |
| Authenticated browser E2E | Passed, limited scope | Manager account sign-in completed and the Lakeview manager dashboard rendered. Other role and business workflows were not exercised. |
| API performance/load | Not run | No running DB-backed API or performance harness is available. |
| Accessibility audit | Partial source check only | Semantic main/section/headings, form labels, status and alert roles were inspected/exercised. No axe, keyboard-only, screen-reader or full WCAG audit ran. |

## Functional verification matrix

“Source reviewed” means code exists; it is not a claim that the user-visible workflow passed. **Not run** means the workflow needs a live database/session or a UI that is not available here.

| Requested behavior | Result |
|---|---|
| Manager configures society structure | Source reviewed; authenticated API flow not run. |
| Society-wide, tower and floor announcements | Source supports society/tower/floor audiences and validates same-society locations; no DB-backed test run. |
| Residents receive only relevant announcements | Source filters by active unit occupancy; not tested against seeded societies. |
| Residents add household members | Source has occupancy checks and idempotency; no DB-backed test run. |
| Complaint submission, privacy and manager identity | Identity projection unit test passes; private/society/area access and manager retrieval not exercised through authenticated APIs. |
| Complaint status history, assignment, reopen and feedback | Source transactions/history exist; no DB-backed lifecycle test run. |
| Maintenance visibility and disabled explanation | Arithmetic aggregation unit tests pass; configuration, projections and disabled message not tested against a database. |
| Resident isolation for financial ledgers | Query is constrained to active occupancy/unit; no cross-resident database test run. |
| Intended-audience work updates | Transition/assignment policy unit tests pass; audience filtering and staff-only updates not DB-tested. |
| Valid/expired/revoked visitor QR behavior | Expiry/revocation policy unit test passes; valid QR lookup, replay rejection, entry/exit and contact projection not DB-tested. |
| Owner/tenant contact numbers for guards | Same-unit owner/tenant query is present with synthetic seeded fields; not executed against PostgreSQL. |
| Amenity opening hours, fees and identity visibility | Pure policy tests pass for open use, off-hours fees and manager/booker visibility choices; stored policy, booking overlap and time-zone behavior not integration-tested. |
| In-app notifications and audit trail | Announcement notification persistence and selected audit writes exist; no DB-backed delivery/history test or background worker test. |

## Security checks

| Check | Result |
|---|---|
| Unauthenticated protected-route access | HTTP test returns 401. |
| Role escalation / manager-only permission | Role-grant and mocked permission-guard unit tests deny owner escalation. Authenticated endpoint behavior is not DB-tested. |
| Cross-society path access | Pure tenant-scope test denies a different society ID. Cross-tenant reads/writes across real DB rows remain unverified. |
| Cross-resident finance access | Not DB-tested. Source query scopes resident statements to active occupied unit IDs. |
| Private complaint access | Not API/integration-tested. Source access policy restricts private complaints to manager, submitter and assigned maintenance staff. |
| Unauthorized management functions | Unit permission test denies owner access; manager routes have backend permission metadata. No seeded-role route integration test ran. |
| QR replay and expired access | Expiry/revocation helper test passes; replay relies on a database uniqueness constraint and is not integration-tested. |
| Invalid request inputs | DTO schemas exist; comprehensive negative HTTP tests have not been implemented. |
| Sensitive-information exposure | Hidden complaint identity/unit projection unit test passes. Finance, contact and visitor projections need DB-backed tests. |

## Performance and usability

- Responsive layouts and mobile navigation are implemented in the portal CSS, but the current screens have not been inspected in a browser at mobile or desktop sizes.
- The portal includes loading, empty, API error, validation and success states in source; these states have not been exercised against a live API.
- Product navigation is role-derived in source; actual seeded-role navigation has not been browser-verified.
- Queries generally use tenant predicates, bounded pagination and ordering. No `EXPLAIN`, representative data-volume test, load test or latency target was evaluated.

## Defects found and disposition

| Severity | Finding | Disposition |
|---|---|---|
| Critical | A global PermissionGuard could run before controller SessionGuard and reject every authenticated request for missing `request.principal`. | Fixed by removing global registration and applying `SessionGuard` before `PermissionGuard` to all nine business controllers. Regression test asserts the order for each controller; lint, typecheck, tests and build passed afterward. A DB-backed authenticated request still needs verification. |
| High / verification blocker | No PostgreSQL/Valkey services; migration application, demo seed, tenant-isolation and business-workflow integration tests cannot run. | Unresolved environmental blocker. Do not declare the prototype ready. |
| High / verification blocker | The current resident/manager/security portal has not been exercised against seeded live services; browser coverage checks only the sign-in screen. | Keep browser acceptance and live API workflow verification outstanding. |
| Test harness | Initial Playwright configuration used `127.0.0.1` while the API CORS origin is `localhost`, leaving session restoration pending during the test. | Align the web server URL and browser base URL to `localhost`; current sign-in smoke test passes. |
| Environment | Drizzle CLI retry fails before DB access because Node reports `uv_os_get_passwd` ENOMEM. | Generated migration 0006 remains on disk; retry generation/application in a working Node environment. |

This is not a penetration test, production security assessment, legal review, DPDP compliance finding or production readiness claim.

### 2026-11-29 - Complaint status regression

The targeted Edge browser test passed: tenant submits a synthetic complaint, manager resolves it through the UI with PATCH (HTTP 200), and tenant sees resolved status and history after reloading. This adds evidence for that specific workflow; other complaint lifecycle and isolation scenarios remain outstanding.

### People & Access verification (2026-12-01)

Manager authenticated runtime verification passed: listing, create account, link reissue invalidation, one-use concurrent token consume, setup password, role and cross-society denials, session invalidation after suspend/reactivate/reset/end, protected manager access, and audit activity. Database migration 0007 applied successfully. Workspace typecheck/lint, 11 Vitest files (38 tests), production build and 4 Edge browser tests passed. This does not cover email delivery, identity proof, manager succession or production security certification.
