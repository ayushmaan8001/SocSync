# Phase 5 â€” Verification and Quality Assurance

## Summary

This phase proves that SocSync meets its requirements and behaves safely under normal use, misuse, failure, concurrency, load and recovery conditions.

## Current status

**In progress - source verification and unauthenticated login-screen smoke check; database-backed acceptance remains blocked.** See `docs/testing/PROTOTYPE_TEST_REPORT.md`. Lint, typecheck, production build, 31 Vitest tests and one Edge sign-in smoke test pass. API liveness and web HTTP checks return 200; readiness returns 503 without PostgreSQL/Valkey. Authenticated product workflows, tenant-isolation DB tests, performance and full accessibility checks remain incomplete; this phase is not complete.

## Work completed so far

Completed to date: source-level audit of P1-P10, 31 Vitest cases, an unauthenticated-route HTTP check, controller guard-order regression coverage, lint/typecheck/build, web/API liveness smoke checks, and an Edge sign-in smoke check at mobile and desktop widths. The sign-in smoke test does not exercise authenticated product workflows. No database integration or complete workflow acceptance has been proven.

## Work to be completed

### Functional verification

- Verify every acceptance criterion.
- Verify positive, negative, boundary and exception behavior.
- Verify state transitions and business rules.
- Verify scheduled and background workflows.

### Integration and contract verification

- Verify frontend and API contracts.
- Verify PostgreSQL transactions and migrations.
- Verify Valkey, BullMQ, WebSockets and object storage.
- Verify provider adapters in sandbox environments.

### Authorization and tenant isolation

- Test every action across roles and scopes.
- Attempt direct-object and guessed-identifier access.
- Test Society A against Society B through APIs, jobs, exports, files and WebSockets.
- Verify expired, revoked and time-bound access.

### Security and data handling

- Perform threat-model-based tests.
- Run static, dependency, container and dynamic scans.
- Test authentication, sessions, recovery, rate limits, file handling and privileged actions.
- Verify logging excludes secrets and unnecessary personal data.

### Quality attributes

- Load, stress and endurance tests.
- Mobile, low-bandwidth and low-end-device tests.
- Accessibility automation and manual testing.
- Browser compatibility.
- Usability testing with representative roles.

### Recovery and operations

- Restore backups into a clean environment.
- Verify RPO and RTO assumptions.
- Test worker failure, queue retry, WebSocket reconnection and dependency outage behavior.
- Perform deployment and rollback rehearsals.

### User acceptance

- Conduct structured UAT with authorized society representatives.
- Record findings, severity, disposition and evidence.
- Obtain approval for pilot readiness.

## Why this work is required

SocSync manages financial, household, visitor and operational information. A workflow that looks correct in a demonstration may still expose another society's data, duplicate a payment, lose an audit trail or fail during poor connectivity. Verification provides evidence beyond developer confidence.

## Alternatives considered

### Manual testing only

Manual exploration finds usability issues but is slow, inconsistent and unsuitable for repeated permission, regression and concurrency checks.

### Testing only after all development

This delays discovery and makes defects more expensive to isolate and correct.

### Selected approach

Build automated tests during implementation, then perform a dedicated system-level verification phase with security, performance, accessibility, recovery and UAT evidence.

## Why this approach was selected

Continuous tests protect each change, while the dedicated phase verifies the integrated product and production-like environment. Both are required for this risk profile.

## Trade-offs

- Test environments and representative data require time and infrastructure.
- Broad permission matrices create many test combinations.
- Security and performance testing may require specialist skills.
- Some usability and recovery tests cannot be fully automated.

## Deliverables

- Test strategy and traceability report.
- Automated test suites and results.
- Security assessment and remediation evidence.
- Performance and capacity report.
- Accessibility report.
- Backup and recovery report.
- UAT findings and approval.
- Release-readiness report.

## Exit criteria

- Every MVP requirement has passing verification evidence.
- No unresolved critical or high-severity release blocker remains.
- Tenant isolation and critical permissions pass dedicated tests.
- Performance targets are met under agreed load.
- Backup restoration and rollback are proven.
- Accessibility and supported-browser criteria are met.
- UAT approves progression to pilot.

## Detailed activity record

See the dated activity record below; verification remains incomplete until database-backed isolation and business-workflow tests, plus broader product UI acceptance, are executed.


### 2026-11-28 - Prototype verification checkpoint

- Ran lint, typecheck, 31 Vitest tests, production build and pnpm peer checks successfully.
- Ran one Playwright test successfully in Edge, verifying only the developer readiness page at mobile and desktop viewport sizes and its unavailable-backend alert.
- Added an unauthenticated-route HTTP denial test and regression tests for SessionGuard-before-PermissionGuard ordering across all nine business controllers.
- Fixed the critical guard-order defect discovered during review. Authenticated DB-backed requests still need live verification.
- PostgreSQL/Valkey were unavailable. Migration apply, demo seed, database-backed functional/security tests and performance tests were not completed. Playwright does not cover product roles/workflows because the product UI is not implemented.
- Drizzle migration generation had passed previously through 0006; audit retries failed before database access with Node `uv_os_get_passwd returned ENOMEM`.
- Phase 5 remains in progress; see `docs/testing/PROTOTYPE_TEST_REPORT.md` and `docs/testing/KNOWN_LIMITATIONS.md`.

### 2026-11-29 - Recovery verification checkpoint

- Re-ran lint, typecheck, production build and Vitest: all pass; Vitest reports 10 files and 31 tests.
- Replaced the obsolete readiness-page browser test with a sign-in screen check at 390x844 and 1440x900. The first run exposed a test-origin mismatch (`127.0.0.1` versus configured `localhost` CORS origin); after aligning the test URLs, Edge completed cleanly with 1 passed.
- Started the API and web app. `GET /` and `/api/v1/health/live` returned 200. `/api/v1/health/ready` returned 503, identifying unavailable PostgreSQL and Valkey. No migration, seed, or authenticated workflow was run.
- Added a Valkey error listener after the unavailable-service smoke check exposed raw ioredis error output. The listener logs only an error code.
- Phase 5 remains in progress; acceptance testing still requires working isolated services and authenticated role workflows.

### 2026-11-29 - Live service and manager sign-in verification

- Started isolated project PostgreSQL and Valkey Compose services; both reported healthy. Applied Drizzle migrations and seeded two synthetic societies. The project DB uses port 5433; the separate port 5432 host service was not used or modified.
- API readiness returned `{"status":"ready","checks":{"database":"up","valkey":"up"}}`.
- Verified CSRF bootstrap, manager login and `/auth/session` retrieval through the running API. Verified the same account in Microsoft Edge: sign-in succeeded and the Lakeview manager dashboard rendered.
- Added the browser login regression flow; aligned API origin to `localhost` so browser session cookies remain same-site. `pnpm test:e2e --workers=1` passed with 2 tests.
- The visitor migration defect and required composite uniqueness were fixed before migrations were applied to this newly created local DB.
- This checkpoint verifies the local authentication path only. Cross-society access, other roles, remaining workflows, security matrix, performance, accessibility audit, backup/restore, and production release requirements remain incomplete. Phase 5 remains in progress.
