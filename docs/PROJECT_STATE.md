# SocSync Project State Audit

**Audit date:** 2026-11-29  
**Project directory:** `D:\SocSync`  
**Audit scope:** Existing files, documentation, source structure, manifests, dependencies, configuration, tests, Git status, decisions, requirements and stack compatibility  
**Application code changed during the original repository audit:** No

## Implementation update (2026-11-28)

The audit snapshot below predates implementation. The user subsequently explicitly requested backend and frontend work. P1-P10 backend slices and a role-aware Next.js portal for seeded manager, owner, tenant, security guard, treasurer and maintenance manager accounts now exist. The frontend includes API-backed navigation and workflows for structure, households, announcements, complaints, work orders, finance, visitors, amenities and notifications. A society structure response now includes an aggregate active resident count. Drizzle migrations through `apps/api/drizzle/0006_jittery_scarlet_spider.sql` have been generated. Frontend lint, typecheck and production build pass; the previous backend suite (10 files/31 tests) predates this UI work. No product workflow browser review or database-backed integration run has been completed.

PostgreSQL and Valkey are unavailable, so migrations and seed data have not been applied and the HTTP routes have not been integration-tested. Cross-tenant behavior is enforced in source by session-derived society scope and tenant-constrained queries/foreign keys, but has not been proven against a live database. UI/API behavior, browser workflows, camera QR scanning/rendering, visitor history, staff directory selection, real payment processing, file storage and notification workers remain incomplete or unverified. Phase 4 remains in progress.

## Recovery and login checkpoint (2026-11-29)

After a power shutdown, the project-specific PostgreSQL (5433) and Valkey (6380) Compose services were started and reached healthy status; the unrelated host PostgreSQL on 5432 was not touched. Fixed a composite foreign key migration defect in the unapplied migration 0004/schema snapshots, applied migrations successfully using the Drizzle ORM migration runner, and seeded both synthetic societies. API readiness now returns HTTP 200 with database and Valkey up. A CSRF-protected manager login and authenticated session retrieval passed through the API, and a Playwright Edge browser test signed in and reached the manager dashboard. `pnpm test:e2e --workers=1` passed (2 tests). The browser and API are running at `http://localhost:3000` and `http://localhost:4000`; Swagger is at `/api/docs`. Login uses the manager demo email in `docs/PROTOTYPE_DEMO_GUIDE.md` and the local `DEMO_ACCOUNT_PASSWORD` in ignored `.env`. Other business workflows, security testing and production readiness remain unverified.

## Summary

At the time of the original repository audit, SocSync contained its planning and design documentation but no application code or project manifests. The DEVELOPMENT ENVIRONMENT AND PROJECT FOUNDATION work has since added the foundation summarized below. This audit's historical findings remain useful for context but are not a current inventory.

The confirmed backend is NestJS with TypeScript. The confirmed direction also includes Next.js, Fastify, PostgreSQL, Drizzle, Valkey, BullMQ, NestJS WebSockets, private S3-compatible storage, and the listed frontend and testing tools. Package versions are now resolved in `pnpm-lock.yaml`; lint, typecheck, test and build pass. Runtime service verification remains incomplete for PostgreSQL/Valkey because Docker Compose is unavailable.

The repository boundary is a material blocker for safe implementation. `D:\SocSync` is not a Git repository. Git reports `D:\` as its root, and SocSync appears as an untracked directory among unrelated files and folders under `D:\`. No repository changes were made during this audit.

## Current foundation checkpoint (2026-11-28)

The repository now has a pnpm monorepo with `apps/web` (Next.js), `apps/api` (NestJS/Fastify), `packages/shared`, and `packages/validation`. Root configuration includes strict TypeScript, ESLint, Vitest, Supertest, Playwright, PostgreSQL/Redis Testcontainers modules, Docker Compose for PostgreSQL 18 and Valkey 8.1, `.env.example`, a workspace runner and setup commands. P1-P10 backend source and role-aware frontend workflows are present; all demo content comes from backend records. The API also has validated configuration, Drizzle, BullMQ connection configuration, health endpoints, structured logging, Swagger/OpenAPI and a diagnostic WebSocket. No real resident data is included.

| Check | Result |
|---|---|
| Dependency installation | Passed (`pnpm install --ignore-scripts`) |
| ESLint | Passed (`pnpm lint`) |
| TypeScript | Passed (`pnpm typecheck`) |
| Vitest API liveness test | Passed (`pnpm test`; 1 test) |
| Production build | Passed (`pnpm build`; Nest and Next.js) |
| Drizzle migration generation | Passed; migrations include platform metadata plus P1â€“P3 identity, role, society structure and household schema |
| API and web startup | Passed; both development servers started |
| API liveness | Passed; `GET /api/v1/health/live` returned HTTP 200 |
| Frontend rendering and CORS | Passed; web root returned HTTP 200, CORS preflight returned 204 for the configured web origin |
| PostgreSQL / Valkey Compose startup | Not run: Docker/Compose not available; no Valkey service installed |
| Drizzle migration application and demo seed | Not run: the isolated Compose database is unavailable |
| Auth, role checks, structure and household API integration | Not run against PostgreSQL/Valkey; unit tests cover password hashing, permission denial, tenant-context denial and household idempotency hashing |
| Full readiness endpoint | Not verified with both services healthy |

An unrelated PostgreSQL Windows service was detected on port 5432 and was not modified or used. Compose is configured for isolated port 5433 and Valkey port 6380. `.env` was copied from placeholders in `.env.example`; no real secrets were added. Remaining product modules should be built incrementally, but live-service verification of the implemented routes still requires PostgreSQL, Valkey and migration application.

An approved Docker Desktop upgrade attempt found an existing registered installation but did not progress beyond downloading; it was stopped before completion. Docker/Compose remains unavailable in this environment.

## Phase 1 planning baseline (2026-11-28)

The planning baseline now defines SocSync's vision and mission, problem statement, proposed customer and stakeholder groups, user categories, business objectives, prototype/MVP distinction, proposed roadmap, operating constraints, major risks, candidate pilot measures, unpriced subscription hypothesis, and society/platform responsibility boundary. Details are recorded in `project_phases/phase_01_planning_and_discovery.md` and reflected in `docs/PROTOTYPE_SCOPE.md`.

This is a documented planning proposal, not validated market research, an approved MVP, or a complete business plan. No customer interviews, pilot results, pricing research, budget, delivery schedule, team plan, hosting decision, support model, or service targets are recorded. Candidate thresholds are hypotheses pending pilot design. Phase 1 remains **in progress**. The functional prototype is not the MVP and no feature is implemented.

## Phase 2 requirements baseline (2026-11-28)

Created six draft requirements documents under `docs/requirements/` covering the requested 11 role categories; RBAC with resource/scope authorization; uniquely identified functional requirements for all 15 modules; non-functional requirements; confirmed rules, prototype defaults, exceptions and unresolved decisions; acceptance criteria; and prototype use cases. `docs/MODULE_REQUIREMENTS.md` now cross-references the specification set. Phase 2 is **in progress**. These documents specify proposed behavior; no application code exists and no acceptance criteria have been executed.

The scope distinguishes prototype P0, pilot/MVP candidates, and later/non-MVP capabilities. Key unresolved items include permission approval, role assignment lifecycle, finance definitions, visitor fallback/retention, amenity policy details, and production NFR targets. Phase 1's customer validation and exit criteria remain open; beginning Phase 2 does not imply Phase 1 completion.

## Phase 3 design baseline (2026-11-28)

Created seven draft design documents in `docs/design/` for the modular-monolith architecture, logical ERD, normalized PostgreSQL/Drizzle schema, REST/OpenAPI contracts, UI/UX information architecture, security, and BullMQ automation. The design preserves the confirmed stack, specifies tenant-bound composite keys and RLS as defense in depth, and excludes microservices and AI. It also records assumptions and unresolved decisions. Phase 3 is **in progress**; no migrations, OpenAPI artifact, wireframes, infrastructure or application code exist. Phase 1 and Phase 2 remain in progress and their exit criteria have not been met.

## Repository and Git state

### Files found

- `PROJECT_CONTINUITY_LOG.md`
- `docs/DEVELOPMENT_RULES.md`
- `docs/MODULE_REQUIREMENTS.md`
- `docs/TECH_STACK.md`
- `project_phases/README.md`
- `project_phases/PHASE_RECORD_TEMPLATE.md`
- `project_phases/phase_01_planning_and_discovery.md` through `phase_07_operations_and_improvement.md`
- `Transferral reference of doc from one llm to another.docx`
- `.vscode/extensions.json`
- A temporary Word lock file named `~$ansferral reference of doc from one llm to another.docx`

The Word lock file is application-generated and is not a project source artifact.

### Git findings

- Git root reported by `git rev-parse --show-toplevel` is `D:/`.
- `D:\SocSync` has no `.git` directory and is not independently version-controlled.
- Git reports `SocSync/` as untracked under the `D:\` repository.
- The same status output includes unrelated sibling files and folders. This makes ordinary Git review and staging from the current root hazardous.
- No files outside `D:\SocSync` were read or changed as part of implementation. The root status was observed only to establish the existing boundary problem.

### Source and infrastructure findings

| Area | Finding |
|---|---|
| Frontend source | No `frontend/`, `app/`, `src/`, or Next.js source tree found |
| Backend source | No `backend/` or NestJS source tree found |
| Package manifests | No `package.json`, `pnpm-workspace.yaml`, or package lockfile found |
| Dependencies | No project dependency installation or `node_modules` found |
| Database | No schema, Drizzle config, migration directory, or seed data found |
| Containers | No `Dockerfile` or `docker-compose.yml` found |
| CI/CD | No `.github/workflows/` configuration found |
| Tests | No automated test source or test configuration found |
| Deployment | No infrastructure or deployment configuration found |
| Project configuration | `.vscode/extensions.json` exists; no application configuration exists |

## Documentation already created

| Document | Purpose | Current state |
|---|---|---|
| `PROJECT_CONTINUITY_LOG.md` | Recovery instructions, product context, decisions, risks, resumption point, append-only change history | Primary continuity record; now amended with this audit |
| `docs/TECH_STACK.md` | Stack responsibilities, architecture, operations, trade-offs and unresolved technical choices | NestJS confirmed; cloud/provider details and several package choices remain open |
| `docs/MODULE_REQUIREMENTS.md` | Baseline for all 15 modules, module relationships and six product-owner overrides | Cross-referenced by Phase 2 draft specs; unresolved policy decisions remain |
| `docs/requirements/ROLE_PERMISSION_MATRIX.md` | Role-based, resource-level and scope-level access baseline for 11 requested roles | Draft; requires product-owner review and production support-access policy |
| `docs/requirements/FUNCTIONAL_REQUIREMENTS.md` | Stable-ID functional specification for all 15 modules and release priorities | Prototype workflows detailed; later modules remain capability-level |
| `docs/requirements/NON_FUNCTIONAL_REQUIREMENTS.md` | Security, data, reliability, performance, accessibility and operations requirements | Prototype goals proposed; production targets remain TBD |
| `docs/requirements/BUSINESS_RULES.md` | Confirmed rules, prototype defaults, exceptions, contradictions and open decisions | Draft; blocking product/domain decisions remain |
| `docs/requirements/ACCEPTANCE_CRITERIA.md` | Acceptance scenarios linked to functional requirements | Defined but not executed |
| `docs/requirements/PROTOTYPE_USE_CASES.md` | Prototype actors, preconditions, flows, exceptions and outcomes | Draft synthetic-data use cases |
| `docs/design/SYSTEM_ARCHITECTURE.md` | Modular-monolith boundaries, runtime/process topology and interactions | Draft; hosting and operations topology remain open |
| `docs/design/ERD.md` | Logical entity relationships and tenant-key design | Draft; entity cardinalities and lifecycle questions remain |
| `docs/design/DATABASE_DESIGN.md` | Normalized PostgreSQL/Drizzle table design, constraints, indexes and RLS | Draft; no migrations; RLS proof and business semantics remain |
| `docs/design/API_SPECIFICATION.md` | REST/OpenAPI route, validation, authorization, response and error contracts | Draft; auth and schema-tool details require review |
| `docs/design/UI_UX_SPECIFICATION.md` | Dashboards, navigation, responsive behavior, components and UI states | Information architecture draft; visual wireframes/usability review remain |
| `docs/design/SECURITY_ARCHITECTURE.md` | Authentication, session, CSRF, authorization, tenant isolation, file and audit controls | Draft; threat review and qualified security review remain |
| `docs/design/AUTOMATION_DESIGN.md` | Outbox/BullMQ design for reminders, notifications, expiry and validation | Draft; schedule, policies and operational settings remain |
| `docs/DEVELOPMENT_RULES.md` | Mandatory repository, stack, data, security, testing and documentation rules | Confirmed project working rules |
| `project_phases/README.md` | Seven-phase overview and navigation | Phases 1 and 2 marked in progress; phases 3â€“7 not started |
| `project_phases/PHASE_RECORD_TEMPLATE.md` | Standard format for phase work records | Available |
| Seven phase files | Work, alternatives, rationale, trade-offs, deliverables and exit criteria per phase | Phases 1â€“3 are in progress; phases 4â€“7 are not started |
| Transferred Word document | Original product conversation and suggested blueprint | Source context; its LLM recommendations are not automatically approved |

No separate architecture, security, planning or detailed requirements document was found beyond the files listed above. Architecture is described in the stack specification and phase plan but has not been validated or implemented.

## Finalized decisions

The current decision register contains confirmed decisions `DEC-001` through `DEC-003`, `DEC-006` through `DEC-014`, with `DEC-004` explicitly rejected and `DEC-005` still proposed for review.

Confirmed technical and process decisions include:

- Modular monolith architecture.
- Next.js, React and TypeScript frontend.
- NestJS and TypeScript backend with Fastify.
- PostgreSQL as durable source of truth, with Drizzle ORM.
- Valkey and BullMQ for transient cache and job infrastructure.
- NestJS WebSocket gateways.
- Private S3-compatible file storage.
- TanStack Query, React Hook Form, Zod, Tailwind and Radix UI as the planned frontend libraries.
- Vitest, Supertest, Playwright and Testcontainers as the planned verification tools.
- Docker Compose for local dependencies and GitHub Actions for CI/CD.
- Seven project phases and the continuity/development-rule records.
- Product-owner overrides to Modules 1, 2, 3, 5, 7 and 8.

Decisions still proposed or open include:

- AWS Mumbai as production hosting provider and region (`DEC-005`).
- Production sizing, budget, availability, RPO, RTO, retention and backup region.
- Exact package versions and lockfile.
- Email, SMS, WhatsApp, payment, utility, identity verification and error-tracking providers.
- Browser and device support, languages, scale, team, schedule and business model.
- Detailed MVP boundary, pilot society, target customer validation, and ratification of proposed pilot measures.
- Subscription packaging and willingness-to-pay; no prices or revenue estimates are approved.
- Operating budget, support model, service availability, recovery targets, and production hosting.
- Detailed platform support-access policy and final role/action/scope permissions.

## Unresolved product requirements and assumptions

See `docs/MODULE_REQUIREMENTS.md`, `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md`, and Phase 1's work-remaining section for detailed lists. The most consequential open items are:

- Validation of the documented product problem, target customer, MVP proposal and measurable pilot criteria with representative societies/users.
- Pilot society, pilot design/sample, and how success measures will be collected.
- Team capacity, budget, schedule, business model validation and operating expectations.
- Product-owner approval of the draft role/resource/scope permission matrix and platform support-access governance.
- Role assignment, invitation, revocation, delegation and account recovery lifecycle.
- Family-member verification, invitation, editing, removal, deactivation and minor-account behavior.
- Unit-specific announcement targeting and correction/cancellation rules.
- Complaint severity, SLA, moderation, rejection and escalation rules.
- Definitions and accounting basis for assessed, collected, outstanding and society fund figures.
- Finance approval, correction, reconciliation, expense visibility and reporting periods.
- Visitor identity collection, QR fallback, offline gate procedure and data retention.
- Amenity schedule, capacity, fee collection, cancellation and payment behavior.
- Retention, deletion, export, incident response, backup and restore requirements.
- Legal and privacy obligations requiring current authoritative and professional review.
- Final support-access governance separating platform troubleshooting from society management.

## Technology compatibility assessment

This is a documentation-based compatibility review. No packages were installed and no integration test was run.

| Combination | Audit finding |
|---|---|
| Node.js 26 with Next.js 16 | Compatible by stated minimum: Next.js installation documentation sets a lower Node.js floor than Node 26. |
| Node.js 26 with NestJS 12 | Compatible by NestJS documentation. Node 26 meets the Nest 12 CLI generation and migration floor. |
| NestJS 12 and TypeScript 6 | TypeScript 6 is the version Nest's v12 migration guide calls for with the v12 schematics. |
| Next.js 16 and React 19 | Next.js package peer range includes React 19. The stable React 19.3 release is within that major range. Exact package resolution still belongs in the lockfile. |
| Drizzle and node-postgres | Drizzle documents a native PostgreSQL driver for node-postgres. Exact runtime and package versions remain to be pinned. |
| BullMQ and Valkey | BullMQ documentation explicitly lists Valkey as a compatible server. The selected client, Valkey configuration, queue semantics and failure behavior still require a local integration test. |
| Tailwind CSS 4 and supported browsers | Tailwind 4 requires modern browsers. Its documented browser floor must be reconciled with the currently broad browser target before frontend bootstrap. |
| Entire stack as a locked installation set | Not yet verified because package manifests and lockfiles do not exist. No claim of install-time compatibility is made. |

### Internal documentation inconsistency corrected

`docs/TECH_STACK.md` specified TypeScript 6 in its stack table but had a later section titled â€œTypeScript 7.â€ NestJS 12 documentation identifies TypeScript 6 as the migration target, so the section heading was corrected to â€œTypeScript 6.â€ The historical Django decision entries in `PROJECT_CONTINUITY_LOG.md` were preserved because they accurately record rejected history. No active Django recommendation remains in the technical stack.

## Work required for a functional prototype

1. Establish a safe project Git boundary before source implementation. Do not stage or commit from the current `D:\` root.
2. Continue Phase 1 discovery and Phase 2 requirements review; validate the customer hypotheses, approve prototype boundaries, and resolve blocking rules in `docs/requirements/BUSINESS_RULES.md`.
3. Resolve minimum setup decisions such as local Node runtime, package-manager pin, supported browser floor and local object-storage/mail substitutes.
4. Create the frontend/backend workspace and lock compatible dependencies using package-manager resolution, not guessed version strings.
5. Add Docker Compose for local PostgreSQL, Valkey and private S3-compatible development storage.
6. Create Drizzle schema and migrations for the minimum synthetic society, tower, floor, unit, demo users, announcements, complaints, work orders and maintenance summary.
7. Build NestJS modules with server-side role checks and society-scoped queries before exposing sample workflows.
8. Build a responsive Next.js interface using synthetic data and clearly labeled prototype behaviors.
9. Add functional/API tests, cross-tenant denial tests, and Playwright tests for the primary demonstration journeys.
10. Document setup, synthetic credentials, known limitations and verification results.
11. Before implementation, resolve MVP priorities, key operating assumptions, and the project Git boundary; Phase 1 is not complete until its exit criteria are met.
12. Review the Phase 3 design set and prove tenant constraints/RLS and authentication/session assumptions before authoring application code or migrations.

## Audit blockers

- **Repository boundary blocker:** SocSync is not an independent Git repository and is untracked under `D:\`. The user instructed work only inside the existing SocSync repository, but no such repository currently exists. A clean project Git boundary must be established before source changes can be safely reviewed and tracked.
- **Prototype definition dependency:** The deliverable `docs/PROTOTYPE_SCOPE.md` proposes a bounded scope and marks its assumptions. Product-owner confirmation is not essential for this documentation audit, but changes to the scope should be recorded before implementation begins.
- **Exact dependency installation not verified:** All compatibility findings are documentation-level because there are no package manifests. Exact peer dependency resolution must be checked at scaffold time.

## Audit verification

- Enumerated all files under `D:\SocSync`.
- Read the stack, module requirements, continuity, development rules, phase index, template, and all seven phase files.
- Inspected `git status`, Git root, configuration and searches for source, manifests, tests, migrations and Django references.
- Searched authoritative package documentation for the key runtime, framework, database driver and queue compatibility claims.
- No application code was created or modified.






## People & Access checkpoint (2026-12-01)

Manager account creation, password setup and society access lifecycle are now implemented. Setup links are generated locally and must be shared privately; no email/SMS is sent. The live manager security flow and password/session protections passed; see [PEOPLE_ACCESS.md](requirements/PEOPLE_ACCESS.md) and the verification report. Production identity proof and management succession are not included.
