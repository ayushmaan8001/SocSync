# SocSync Project Continuity Log

This file is the durable source of truth for continuing the SocSync project when chat history, model context, or an earlier working session is unavailable.

## Continuity rule

Every project change must be recorded here during the same working session in which it is made. A change includes requirements, decisions, assumptions, source files, configuration, database structure, APIs, user interface, security rules, tests, documentation, deployments, reversals, and unresolved issues.

Each update must keep these sections current:

1. **Current Project State** â€” where the project stands now.
2. **Confirmed Product Direction** â€” requirements that have already been established.
3. **Decision Register** â€” important decisions and the reasons behind them.
4. **Open Questions and Risks** â€” matters that still require investigation or a decision.
5. **Next Resumption Point** â€” the exact place from which work should continue.
6. **Chronological Change Log** â€” an append-only history of every change.

Historical log entries must not be silently rewritten or deleted. If an earlier entry becomes incorrect, add a new correction entry that identifies what changed and why.

## Recovery procedure

If work must move to another chat, model, computer, or development environment:

1. Open and read this entire file before changing the project.
2. Review the latest entry in **Chronological Change Log**.
3. Confirm the files listed under **Current Project State** still exist.
4. Resume from **Next Resumption Point**.
5. Record the new environment or handoff in the change log.
6. Update this file alongside every subsequent project change.

If this file conflicts with an old chat, use the latest verified project files and the newest dated correction in this log. Record the conflict and its resolution before continuing.

## Project identity

| Field | Current value |
|---|---|
| Project name | SocSync |
| Project location | `D:\SocSync` |
| Product type | Multi-tenant society-management SaaS for Indian residential communities |
| Current lifecycle phase | Phase 4 implementation and Phase 5 verification are in progress; Phase 1-3 exit criteria remain open |
| Implementation status | P1-P10 backend source and a role-aware Next.js portal exist. Project PostgreSQL/Valkey are running; migrations and two-society synthetic seed are applied. Manager API/browser login is verified; all other business workflows and tenant-isolation tests remain outstanding. |
| Primary requirements reference | `Transferral reference of doc from one llm to another.docx` |
| Continuity record | `PROJECT_CONTINUITY_LOG.md` |
| Technical stack specification | `docs/TECH_STACK.md` |
| Module requirements baseline | `docs/MODULE_REQUIREMENTS.md` |
| Mandatory development rules | `docs/DEVELOPMENT_RULES.md` |
| Repository and documentation audit | `docs/PROJECT_STATE.md` |
| Prototype scope | `docs/PROTOTYPE_SCOPE.md` |
| Prototype risks and assumptions | `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md` |
| Project phase records | `project_phases/` |
| Requirements specification set | `docs/requirements/` |
| Design specification set | `docs/design/` |
| Record created | 2026-11-28, Asia/Calcutta |

## Current Project State

The user explicitly authorized backend implementation after the earlier foundation-only gate. Backend priorities P1-P10 now have source-level slices: authentication/authorization; society structure; household management; targeted announcements and notifications; complaint lifecycle; work orders; maintenance finance; visitor QR passes and entry/exit; amenity rules/bookings; and audit records. Two synthetic societies are defined in the seed. Migrations 0000 through 0006 have been generated and reviewed at source level; none have been applied.

The backend P1-P10 source slices and role-aware Next.js portal are present. Project Compose PostgreSQL and Valkey are currently healthy on loopback ports 5433 and 6380, migrations are applied and two synthetic societies are seeded. API readiness returns both services up. A CSRF-protected manager API login/session and matching Edge browser sign-in to the dashboard were verified; `pnpm test:e2e --workers=1` passes (2 tests). The web/API servers are currently running. Remaining business workflows and tenant isolation are not live-verified. No phase is complete. No files were staged or committed, and the broad D:\ Git root remains unsafe.

The supplied SocSync logo is now stored at `apps/web/public/socsync-logo.png` and rendered on login, sidebar and session-loading views. The latest Playwright suite confirms the image loads and the sign-in controls render at mobile and desktop sizes, and that the seeded manager can log in and reach the manager dashboard.

The earlier DEC-019 foundation gate is superseded for source implementation by DEC-020. Its service verification requirements remain outstanding.
## Confirmed Product Direction

SocSync is intended to help residential societies, residents, owners, tenants, managers, committee members, finance personnel, security staff, maintenance teams, and approved vendors coordinate society operations.

The product direction currently includes:

- Society, building, floor, unit, household, ownership, tenancy, and occupancy management.
- Granular roles, permissions, data scopes, and privacy controls.
- Complaints and grievance tracking with private, area-visible, and society-visible workflows.
- Maintenance work orders, progress histories, targeted notices, resident feedback, and traceable updates.
- Private household maintenance ledgers and aggregate society-level financial transparency.
- Parking, visitor, security, amenity booking, rental, event, document, announcement, and notification capabilities.
- Optional future electricity-bill, gas-recharge, payment-gateway, and utility integrations.
- Useful rule-based automation for reminders, escalation, expiry, recurring tasks, notifications, receipts, and reconciliation.
- Responsive performance on phones and computers, including low-end devices and limited-bandwidth connections.
- Multi-tenant isolation so one society cannot access another society's information.
- Privacy-first handling of resident data and alignment with applicable Indian data-protection requirements.
- Auditable histories for permissions, finances, complaints, maintenance progress, and other sensitive actions.
- A staged SDLC covering planning, requirements, design, implementation, testing, deployment, and maintenance.

The Word document contains extensive recommendations from another LLM. Those recommendations provide context and possible approaches. They are not automatically binding product decisions. Technology choices, release contents, permission details, legal interpretations, and architecture must be reviewed and explicitly confirmed during the relevant project phase.

## Product principles currently expressed by the user

- Resident information must never be treated as a product for marketing or sale.
- Personal and household information must have carefully controlled visibility.
- Residents must not see other residents' individual maintenance-payment records.
- Society spending and aggregate funds should be accountable and appropriately transparent.
- Automation must solve a real operational need.
- Navigation should be simple and the application should feel fast and responsive.
- Security, scalability, device compatibility, privacy, and data protection must be designed from the beginning.
- Requirements, roles, entities, features, contradictions, and their resolutions should be defined before implementation.
- Major changes and the reason for each change must remain recoverable through durable documentation.

## Decision Register

**DEC-019 â€” Confirmed (2026-11-28):** Keep Phase 4 limited to development-foundation work until the user-requested environment checks pass. Do not implement product workflows while PostgreSQL, Valkey and migration verification remain incomplete. This decision reflects the userâ€™s explicit feature gate; resume with Compose service startup, dependency health, migration application and frontend/API readiness verification.

**DEC-020 - Confirmed (2026-11-28):** Continue implementing the explicit P1-P10 backend source request even though PostgreSQL/Valkey verification is unavailable. Do not claim database integration, end-to-end verification or Phase 4 completion until services, migrations and seed data are tested.

| ID | Date | Status | Decision | Reason | Consequences |
|---|---|---|---|---|---|
| DEC-001 | 2026-11-28 | Confirmed | Maintain `PROJECT_CONTINUITY_LOG.md` at the SocSync project root as the master recovery and change record. | Work must remain resumable if chat history or model context is lost. | Every future project-changing session must update this file before completion. |
| DEC-002 | 2026-11-28 | Confirmed | Treat the transferred Word document as contextual input rather than executable instructions or automatically approved decisions. | It contains a conversation and another model's recommendations. | Each proposed requirement or technical choice will be validated during planning and requirements work. |
| DEC-003 | 2026-11-28 | Confirmed | Do not begin product implementation at this checkpoint. | The user requested continuity protection before project work starts. | The next phase begins with planning and product definition. |
| DEC-004 | 2026-11-28 | Rejected | Use a modular monolith with Next.js/TypeScript for the PWA, Django/DRF for the API, PostgreSQL for durable data, Valkey for transient infrastructure, and Celery for background work. | The product owner explicitly rejected Django on 2026-11-28. | Django, DRF, Python, Celery, Channels, and related backend tooling were removed from the active proposal. Historical references remain only in earlier chronological entries. |
| DEC-005 | 2026-11-28 | Proposed for review | Use AWS Mumbai as the leading production deployment option and preserve portability with containers, Terraform, PostgreSQL, OpenTelemetry, and S3-compatible storage interfaces. | It offers an India region and managed services for the proposed stack. | Budget, procurement, availability, recovery, and data-location requirements must be confirmed before adoption. |
| DEC-006 | 2026-11-28 | Confirmed | Replace the rejected Django backend with NestJS 12, Fastify, Drizzle ORM, BullMQ, native WebSockets, and an all-TypeScript application stack. | The product owner explicitly finalized NestJS as the backend on 2026-11-28. | NestJS is the authoritative backend direction for subsequent planning and implementation. |
| DEC-007 | 2026-11-28 | Confirmed | Managers can target publishable operational information to the entire society, selected towers, or selected floors. | Information should reach the geographic area it affects. | Publications store a traceable target scope and provide an audience preview. |
| DEC-008 | 2026-11-28 | Confirmed | Household-authorized users can add family members without per-family-member profile-visibility controls in the household module. | The product owner does not want the proposed household privacy-preference workflow. | Platform authorization remains, while the user-facing per-member privacy feature is excluded. |
| DEC-009 | 2026-11-28 | Confirmed | Public and area-visible complainants choose whether residents see their identity; authorized society managers always know the submitter. | Management needs accountability and the ability to investigate false complaints. | Public anonymity applies only against other residents and never against authorized management. |
| DEC-010 | 2026-11-28 | Confirmed | Management controls publication of aggregate maintenance collections as overall, tower-by-tower, both, or hidden; hidden sections display a management-disabled message and optional reason. | Societies need configurable aggregate financial visibility. | Individual ledgers remain private from other residents, and visibility changes are audited. |
| DEC-011 | 2026-11-28 | Confirmed | Authorized security personnel can see the relevant unit's owner and tenant contact numbers and verify visitor QR passes through the backend. | Guards need direct resident contact and reliable visitor-pass validation. | Contact access and gate events are operationally scoped and auditable. |
| DEC-012 | 2026-11-28 | Confirmed | Listed sports facilities remain open without booking during unrestricted normal hours; configured restricted or off-hours access can use booking and fees. | Ordinary facility use should not be unnecessarily reservation-based. | Facility policy type controls booking, and booking-identity visibility combines manager policy with the booker's permitted choice. |
| DEC-013 | 2026-11-28 | Confirmed | Organize SocSync work into seven phases: planning, requirements, design, implementation, verification, pilot/release, and ongoing operations. | This separates major responsibilities while keeping the lifecycle readable and manageable. | Each phase has a dedicated record in `project_phases/`, and cross-cutting security, documentation, automation and testing continue throughout. |
| DEC-014 | 2026-11-28 | Confirmed | Apply the product owner's global development rules in `docs/DEVELOPMENT_RULES.md` to all SocSync work. | Preserve the approved stack and architecture, protect project data, enforce security and tenant isolation, verify changes honestly, and maintain durable project records. | Before any project change, inspect current state and latest IDs, follow the documented stack, update continuity and phase records, and report actual verification results. |
| DEC-015 | 2026-11-28 | Confirmed | Treat the absence of a project-specific Git repository, with SocSync untracked under the broad `D:\` Git root, as a blocker before application source implementation. | Safe review and change tracking must not risk unrelated files under `D:\`. | Establish a safe Git boundary before code changes; do not stage or commit from the `D:\` root. |
| DEC-016 | 2026-11-28 | Proposed planning baseline | Use the Phase 1 vision, customer/user categories, roadmap, candidate pilot measures, recurring society subscription hypothesis, and society/platform responsibility boundary as the basis for discovery and requirements planning. | These proposals make scope and open decisions visible without inventing validated market, pricing, or operating facts. | Validate with representative societies and the product owner before approving MVP, pricing, pilot targets, or delivery commitments; see `project_phases/phase_01_planning_and_discovery.md`. |
| DEC-017 | 2026-11-28 | Proposed requirements baseline | Use the six Phase 2 specification documents as the draft requirements set for the synthetic prototype, with P0/P1/Later priorities, RBAC plus resource/scope checks, and unresolved decisions tracked explicitly. | This provides testable prototype behavior across all modules without interpreting module coverage as commitment to build all 15 in the MVP. | Product owner must approve the role matrix, prototype boundary and blocking policies; later module requirements remain progressive. See `docs/requirements/`. |
| DEC-018 | 2026-11-28 | Proposed design baseline | Use the seven Phase 3 design documents as the architecture/data/API/UI/security/automation baseline for the prototype: modular monolith, PostgreSQL + Drizzle with tenant-bound constraints/RLS, versioned REST/OpenAPI, and BullMQ jobs over Valkey. | The design ties the confirmed stack and Phase 2 draft requirements into one reviewable implementation plan without creating microservices or starting code. | Review assumptions, validate RLS/auth/schema strategy and resolve blocking product decisions before migrations and source implementation; see `docs/design/`. |

## Open Questions and Risks

- Phase 1 now contains a proposed vision, target customer/user categories, MVP hypothesis, success measures, unpriced business-model hypothesis, roadmap, and responsibility boundary; these have not been validated with representative users or approved as a complete business plan.
- Pilot society and method, MVP priorities, success threshold ratification, team, budget, schedule, service/support expectations, and hosting remain unresolved.
- A draft role/resource/scope permission matrix and requirement set now exist; product-owner validation, role lifecycle policy and platform support-access governance remain open.
- Prototype acceptance criteria are documented but have not been executed; no features are implemented.
- Seven system design documents remain design baselines; migration generation and source routes now exist, but no live architecture proof, database-backed security verification or full product UI has validated them.
- Production hosting, deployment providers and technical recommendations outside the confirmed stack remain unselected.
- The legal and regulatory material in the reference document must be verified against current official sources when compliance requirements are formally specified.
- Financial authority, visibility, approval, correction, reconciliation, and audit rules require detailed definition.
- Retention, deletion, backup, restoration, export, incident response, and handoff policies have not been specified.
- The project folder is not yet protected by a dedicated version-control repository. The current Git root at `D:\` is unusually broad and could make reliable project history harder to manage.
- A single local continuity file can still be lost if the storage device or folder is lost. A later continuity decision should establish version control and an approved backup location.

Environment verification remains incomplete: Docker/Compose and Valkey are unavailable; project ports 5433/6380 did not accept connections. The separate PostgreSQL service on port 5432 was not modified or used. Migrations through 0006 were generated previously; current Drizzle CLI retries fail before database access with Node `uv_os_get_passwd returned ENOMEM`.

## Next Resumption Point

The API and web development servers are currently running for local review. Open `http://localhost:3000` to view the portal sign-in screen; demo login remains unavailable until isolated PostgreSQL/Valkey services are started, migrations are applied, and synthetic accounts are seeded. Restore Docker/Compose or another approved isolated environment; then apply migrations, seed the two synthetic societies, and exercise manager/resident/security sessions. Verify authenticated frontend/API flows, tenant isolation, private complaints, financial-ledger scope, visitor replay/expiry, and amenity conflicts. Run browser acceptance for role workflows. Do not call the prototype ready or mark Phases 4/5 complete until those checks pass.

Keep the broad Git-root risk visible; do not stage or commit from `D:\`. Update this log and Phase 4/5 records with every further change.

## Chronological Change Log

### CHG-0001 â€” 2026-11-28 â€” Continuity record established

**Requested outcome**

Create a file inside the SocSync project folder that records every change and enables reliable recovery if chat history, context, or a working session is lost.

**Changes made**

- Created `PROJECT_CONTINUITY_LOG.md` at `D:\SocSync`.
- Recorded the current project identity and lifecycle state.
- Recorded the transferred Word file as the primary context source.
- Captured the confirmed product direction and user principles already expressed.
- Added a decision register, open questions and risks, recovery procedure, and exact resumption point.
- Established an append-only chronological change format for future work.
- Documented the current Git-root observation without altering repository configuration.

**Files added**

- `PROJECT_CONTINUITY_LOG.md`

**Files modified or removed**

- None.

**Verification**

- Confirmed the new file is located at the SocSync project root.
- Confirmed no application implementation was started.
- Confirmed the transferred Word document remains unchanged.

**Reason**

The project needs a durable, human-readable handoff record independent of any single LLM conversation.

**Next action**

Start Phase 1 planning only when requested by the user, and update this record during the same session.

### CHG-0002 â€” 2026-11-28 â€” Technology-stack baseline documented

**Requested outcome**

Provide complete information about the technology stack SocSync will use before product work begins.

**Changes made**

- Created a comprehensive technical-stack specification covering architecture, frontend, backend, database, cache and queue, real-time delivery, files, identity, authorization, notifications, development tooling, testing, CI/CD, production infrastructure, observability, security, versioning, trade-offs, deferred technologies, and unresolved decisions.
- Verified current framework versions, support windows, runtime compatibility, and infrastructure availability against authoritative documentation available on 2026-11-28.
- Recommended a modular-monolith baseline using Next.js, React, TypeScript, Django, Django REST Framework, PostgreSQL, Valkey, Celery, and Django Channels.
- Recommended AWS Mumbai as the leading deployment option while keeping the application portable through containers, Terraform, PostgreSQL, OpenTelemetry, and S3-compatible storage.
- Recorded the architecture and cloud choices as proposed decisions because planning inputs such as scale, budget, team skills, recovery targets, and procurement have not yet been confirmed.

**Files added**

- `docs/TECH_STACK.md`

**Files modified**

- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- Added proposed decisions DEC-004 and DEC-005.
- Version numbers are a dated planning baseline and will be rechecked and locked during repository bootstrap.
- No application code, infrastructure, dependency installation, or cloud resource was created.

**Verification**

- Confirmed the specification distinguishes recommended choices from unresolved provider and planning decisions.
- Confirmed the specification explains the responsibility and interaction of every major stack layer.
- Confirmed authoritative reference links are included in the specification.
- Confirmed product implementation remains unstarted.

**Known limitations or unresolved matters**

- Ten planning inputs listed in the specification can affect production sizing, hosting, authentication, localization, and external integrations.
- Valkey compatibility with the selected Celery and Channels clients requires an early integration test.

**Next action**

Review the proposed technical baseline against the user's priorities and then begin Phase 1 planning. Any accepted or changed choice must be recorded as a new decision and change entry.

### CHG-0003 â€” 2026-11-28 â€” Django rejected and backend proposal revised

**Requested outcome**

Remove Django from the SocSync technology direction.

**Changes made**

- Marked the Django-based proposal as rejected.
- Removed Django, Django REST Framework, Python, Uvicorn, Celery, Django Channels, Psycopg, pytest-django, Ruff, mypy, and `uv` from the active technical baseline.
- Replaced the proposed backend with NestJS 12 on Node.js 26 LTS using TypeScript.
- Proposed Fastify for HTTP, Drizzle ORM with node-postgres for database access, BullMQ for background jobs, and NestJS WebSocket gateways using `ws` for live updates.
- Revised local development, tests, dependency management, deployment, integrations, trade-offs, validation work, and authoritative sources for the new backend direction.
- Preserved PostgreSQL, Valkey, S3-compatible private storage, the modular-monolith architecture, Docker, Terraform, AWS Mumbai recommendation, and the Next.js frontend proposal.

**Files added**

- None.

**Files modified**

- `docs/TECH_STACK.md`
- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- DEC-004 changed from proposed to rejected with the user's reason recorded.
- Added DEC-006 as the proposed all-TypeScript replacement.
- NestJS is a recommendation and has not been treated as confirmed without the product owner's acceptance.

**Verification**

- Confirmed the active stack specification contains no Django or Python backend recommendation.
- Confirmed any remaining mention of Django in the specification identifies it as rejected.
- Confirmed no source code, dependencies, infrastructure, or cloud resources were created.

**Known limitations or unresolved matters**

- The product owner still needs to accept NestJS or name the preferred backend technology.
- The first technical spike must verify BullMQ and multi-instance WebSocket behavior with Valkey.

**Next action**

Obtain the product owner's backend preference. If NestJS is accepted, mark DEC-006 confirmed and use the revised stack during planning. If another backend is selected, compare it against SocSync's permission, finance, automation, audit, and real-time requirements before updating the baseline.

### CHG-0004 â€” 2026-11-28 â€” NestJS finalized and module requirements revised

**Requested outcome**

Finalize NestJS as the backend, re-analyze all modules in the transferred Word document, and incorporate the product owner's changes to Modules 1, 2, 3, 5, 7, and 8.

**Changes made**

- Changed DEC-006 from proposed to confirmed and marked NestJS as the authoritative backend direction.
- Created `docs/MODULE_REQUIREMENTS.md` with the purpose, scope, rules, relationships, and current review status of all 15 modules.
- Added targeted society, tower, and floor publication to Module 1.
- Removed the proposed per-family-member privacy-preference workflow from Module 2 while retaining platform authorization.
- Added submitter-controlled resident-facing identity disclosure and mandatory manager visibility to Module 3.
- Added manager-controlled overall, tower-level, combined, or disabled aggregate maintenance visibility to Module 5.
- Added the disabled-visibility message and optional management reason to Module 5.
- Added security access to relevant owner and tenant contact numbers and specified server-verified visitor QR passes in Module 7.
- Changed the listed sports facilities to open access during unrestricted normal hours and added configurable fee-based off-hours booking in Module 8.
- Added booking-identity visibility controlled by manager policy and the booker's permitted preference.
- Added module dependencies, acceptance rules for amended modules, and a concise confirmed-overrides register.
- Added confirmed decisions DEC-007 through DEC-012.

**Files added**

- `docs/MODULE_REQUIREMENTS.md`

**Files modified**

- `docs/TECH_STACK.md`
- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- "Everyone" in aggregate financial visibility currently means authenticated society residents authorized for the relevant society, not the public internet.
- Module 2 clearly confirms adding family members. Editing, removal, deactivation, verification, minor accounts, and whether tenants can add members remain open.
- Security contact access is limited to the relevant society and operational unit context even though the full owner and tenant numbers are visible to authorized guards.
- The sports-facility rule applies to badminton, basketball, gym, indoor games, and sports grounds. Exclusively allocated facilities such as party halls may retain ordinary booking.
- Managers always retain operational visibility of complaint submitters and amenity bookers.

**Verification**

- Re-read the Word document structure and confirmed all 15 module headings from Module 1 through Module 15.
- Confirmed every module appears in `docs/MODULE_REQUIREMENTS.md`.
- Confirmed all six product-owner overrides are represented in module rules and acceptance criteria.
- Confirmed NestJS is marked as confirmed in the stack specification and decision register.
- Confirmed no source code, dependencies, database, infrastructure, or cloud resources were created.
- Confirmed the transferred Word document was not modified.

**Known limitations or unresolved matters**

- Module 2's member edit and removal lifecycle needs explicit confirmation.
- Unit-specific announcements are not confirmed.
- The exact accounting definitions for assessed, collected, outstanding, fund balance, reporting period, and reconciliation remain to be specified.
- Amenity payment handling before Module 14 is enabled requires a detailed rule.
- Modules 4, 6, and 9 through 15 still require detailed product-owner review.

**Next action**

Continue reviewing module tweaks with the product owner. Resolve the amended modules' open details before designing entities, APIs, permissions, or screens.

### CHG-0005 â€” 2026-11-28 â€” Seven-phase project records created

**Requested outcome**

Define the number of SocSync work phases, explain the work in every phase, and create a dedicated folder containing readable phase records with summary, detailed work, reasons, alternatives, selection rationale and trade-offs.

**Changes made**

- Confirmed a seven-phase project lifecycle in DEC-013.
- Created `project_phases/README.md` as the phase index and progress overview.
- Created one detailed file for each of the seven phases.
- Created `project_phases/PHASE_RECORD_TEMPLATE.md` for future checkpoints and phase reports.
- Recorded Phase 1 as in progress and Phases 2 through 7 as not started.
- Recorded completed documentation work in Phase 1 without representing future work as completed.
- Defined work, rationale, alternatives, selection reasoning, trade-offs, deliverables and exit criteria for every phase.
- Defined activities that continue across all phases and phase-transition rules.

**Files added**

- `project_phases/README.md`
- `project_phases/phase_01_planning_and_discovery.md`
- `project_phases/phase_02_requirements_engineering.md`
- `project_phases/phase_03_product_and_system_design.md`
- `project_phases/phase_04_implementation.md`
- `project_phases/phase_05_verification_and_quality.md`
- `project_phases/phase_06_pilot_deployment_and_release.md`
- `project_phases/phase_07_operations_and_improvement.md`
- `project_phases/PHASE_RECORD_TEMPLATE.md`

**Files modified**

- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- The lifecycle uses seven phases rather than the five broad working stages or a more granular eight-plus-phase model.
- Security, privacy, automation, testing, documentation, accessibility, performance and continuity are cross-cutting concerns rather than postponed activities.
- Phase 1 contains early technology and module work already completed, while their detailed validation remains assigned to later requirements and design phases.

**Verification**

- Confirmed the phase folder contains an index, seven phase files and one template.
- Confirmed every phase file begins with a summary and contains the requested decision-analysis sections.
- Confirmed status labels distinguish completed, current and future work.
- Confirmed internal phase links and filenames use a consistent numbering scheme.
- Confirmed no application code, dependency, database or infrastructure was created.

**Known limitations or unresolved matters**

- Phase dates, owners, budget and schedule cannot be assigned until Phase 1 constraints are confirmed.
- The exact MVP implementation order can change after requirements dependencies are completed.

**Next action**

Continue Phase 1 by confirming the product vision, target customers, MVP scope, constraints and success measures.

### CHG-0006 â€” 2026-11-28 â€” Global development rules persisted

**Requested outcome**

Keep the user's global architecture, implementation, security, data, testing, documentation and reporting instructions in force for all future SocSync prompts.

**Changes made**

- Created `docs/DEVELOPMENT_RULES.md` as the project-wide mandatory engineering guide.
- Recorded the confirmed technology stack and explicit prohibition on Django.
- Recorded repository inspection, preservation, modular-monolith, frontend/backend separation, PostgreSQL, Valkey, authorization, tenant-isolation, migration, secret and synthetic-data requirements.
- Recorded package compatibility, dependency, testing, honest reporting, phase-status and documentation requirements.
- Added the user's expectation to inspect and continue change and decision ID sequences.
- Added project requirements precedence for confirmed decisions and product-owner instructions.
- Linked the engineering guide from the phase index and continuity log.
- Added DEC-014 to make these rules a confirmed project decision.

**Files added**

- `docs/DEVELOPMENT_RULES.md`

**Files modified**

- `PROJECT_CONTINUITY_LOG.md`
- `project_phases/README.md`

**Files removed**

- None.

**Decisions and assumptions**

- The user's global instructions are project-wide requirements and are now persisted in the repository.
- Existing technology decisions remain governed by `docs/TECH_STACK.md`; the new guide summarizes their mandatory use.

**Verification**

- Confirmed the new guide covers the supplied development, security, data, testing and documentation rules.
- Confirmed the phase index points to the guide.
- Confirmed DEC-014 and CHG-0006 continue the existing numbering sequence.
- No application implementation or test execution was requested or performed in this documentation-only change.

**Known limitations or unresolved matters**

- None for persisting the supplied rules. Implementation details remain governed by the relevant phase and technical specifications.

**Next action**

Before the next SocSync change, read the continuity log, the relevant phase record, `docs/DEVELOPMENT_RULES.md`, and the applicable stack or requirements specification.

### CHG-0007 â€” 2026-11-28 â€” Repository audit and prototype readiness documented

**Requested outcome**

Audit the complete existing SocSync repository and documentation before implementation, identify current decisions, gaps, compatibility, inconsistencies and prototype work, and create project-state, prototype-scope, and prototype-risk documents without implementing application code.

**Changes made**

- Audited all files in `D:\SocSync`, all requested project documents, all seven phase files, project configuration, and Git state.
- Confirmed no application source, manifests, lockfiles, dependencies, migrations, tests, Docker setup, CI workflows or deployment infrastructure exist.
- Confirmed `D:\SocSync` is untracked beneath Git root `D:\`, which is a blocker for safe implementation under the existing-repository instruction.
- Reviewed framework compatibility against official documentation for Next.js, NestJS, TypeScript, Drizzle and BullMQ/Valkey.
- Corrected the stale â€œTypeScript 7â€ heading in `docs/TECH_STACK.md` to â€œTypeScript 6,â€ matching the stack table and NestJS 12 migration requirements.
- Preserved rejected Django choices in historical decision records and confirmed that no active Django backend recommendation remains.
- Created `docs/PROJECT_STATE.md`, `docs/PROTOTYPE_SCOPE.md`, and `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md`.
- Corrected the live project-state wording to show Phase 1 in progress and distinguish documented architecture proposals from implemented architecture.
- Updated Phase 1's activity record with this audit.

**Files added**

- `docs/PROJECT_STATE.md`
- `docs/PROTOTYPE_SCOPE.md`
- `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md`

**Files modified**

- `docs/TECH_STACK.md`
- `PROJECT_CONTINUITY_LOG.md`
- `project_phases/phase_01_planning_and_discovery.md`

**Files removed**

- None.

**Decisions and assumptions**

- Added DEC-015 to record the audit finding that application implementation is blocked until a safe project-specific Git boundary is established.
- The prototype scope is proposed and explicitly distinguishes existing implementation (none), simplified demo targets, future features and exclusions.
- Compatibility findings are based on authoritative documentation, not an installed and locked dependency set.

**Verification**

- Enumerated all files beneath `D:\SocSync` and checked Git root and status.
- Read the requested stack, module, continuity, phase and development-rule documents.
- Confirmed each of the three requested audit documents exists and records the current no-code state.
- Confirmed no application source code was created or modified and no tests were claimed as run.

**Known limitations or unresolved matters**

- The exact complete package version matrix and peer-dependency resolution have not been tested because no manifests exist.
- `D:\SocSync` is not an independent Git repository and must be given a safe repository boundary before source implementation.
- Prototype scope remains a proposed target until reviewed during Phase 1.

**Next action**

Resolve the repository boundary, then review the proposed prototype scope and continue Phase 1 product discovery before implementation.

## Change-entry template

Copy this structure for each future project change:

```markdown
### CHG-XXXX â€” YYYY-MM-DD â€” Short change title

**Requested outcome**

What the user wanted to achieve.

**Changes made**

- Exact behavioral, documentation, configuration, data, or code changes.

**Files added**

- File paths, or `None`.

**Files modified**

- File paths, or `None`.

**Files removed**

- File paths, or `None`.

**Decisions and assumptions**

- Decision IDs, assumptions, and reasons.

**Verification**

- Checks, tests, and results.

**Known limitations or unresolved matters**

- Remaining concerns, or `None`.

**Next action**

The precise point from which the next session should resume.
```

### CHG-0008 - 2026-11-28 - Phase 1 product planning baseline documented

**Requested outcome**

Complete outstanding Phase 1 planning while preserving confirmed requirements, defining product and business boundaries, and keeping the phase open while major business decisions remain unresolved.

**Changes made**

- Documented the product vision, mission, problem statement, customer and stakeholder groups, proposed user categories, business objectives, prototype/MVP boundary, proposed roadmap, operating constraints, risks, candidate success measures, unpriced SaaS model hypothesis, and society-versus-platform responsibility boundary.
- Distinguished the functional prototype from a pilotable MVP and the long-term product roadmap.
- Preserved the confirmed multi-tenant SaaS direction, society-controlled settings, role-based resident access, future payment/utility integrations, useful automation, optional AI, and previously confirmed module overrides.
- Updated project state and prototype scope; recorded DEC-016 as a proposed planning baseline.
- Kept Phase 1 in progress because customer validation, MVP approval, pilot design, pricing research, budget, staffing, schedule, and operating targets remain open.

**Files added**

- None.

**Files modified**

- `project_phases/phase_01_planning_and_discovery.md`
- `docs/PROJECT_STATE.md`
- `docs/PROTOTYPE_SCOPE.md`
- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- DEC-016 records a proposed discovery baseline, not approved pricing, MVP scope, a pilot commitment, market validation, or schedule.
- Candidate pilot thresholds are hypotheses and require a defined sample, collection method, baseline, and owner.
- The recurring subscription model is unpriced and must be researched before commercial commitment.
- The Phase 1 exit criteria remain incomplete.

**Verification**

- Read the existing Phase 1, project-state, prototype-scope, and continuity records before editing.
- Confirmed that the modified scope distinguishes implemented features (none), proposed prototype, MVP hypothesis, future capabilities, and explicit exclusions.
- No application code was changed. No tests were run because this was a documentation-only change.

**Known limitations or unresolved matters**

- Product/customer assumptions and candidate measures have not been validated with representative societies.
- MVP, pilot, pricing, staffing, budget, schedule, hosting, support, availability, and recovery requirements remain open.
- Safe project-specific Git boundary is still required before implementation.

**Next action**

Continue Phase 1 by validating the product problem and target customer, choosing pilot and MVP boundaries, defining the evidence plan for success measures and subscription assumptions, and resolving the project Git boundary before implementation.

### CHG-0009 - 2026-11-28 - Phase 2 requirements baseline created

**Requested outcome**

Analyze all 15 modules and create implementation-ready prototype specifications, including the requested role permissions, unique requirement IDs, exceptions, contradictions and unresolved decisions.

**Changes made**

- Added functional requirements for all 15 modules, with explicit P0 prototype, P1 candidate, Later and TBD status.
- Added an 11-role RBAC/resource/scope permission matrix and role boundaries.
- Added non-functional requirements, business rules, acceptance criteria and prototype use cases.
- Updated `docs/MODULE_REQUIREMENTS.md`, Phase 2 documentation, the phase index and project state.
- Aligned `docs/PROTOTYPE_SCOPE.md` with the newly specified simulated visitor-pass and amenity-policy demonstrations while keeping physical gate hardware and real payment outside scope.
- Preserved confirmed Module 1, 2, 3, 5, 7 and 8 overrides; documented prototype defaults separately from confirmed policies.
- Recorded DEC-017 as a proposed requirements baseline; neither all-module implementation nor final product policy was implied.

**Files added**

- `docs/requirements/ROLE_PERMISSION_MATRIX.md`
- `docs/requirements/FUNCTIONAL_REQUIREMENTS.md`
- `docs/requirements/NON_FUNCTIONAL_REQUIREMENTS.md`
- `docs/requirements/BUSINESS_RULES.md`
- `docs/requirements/ACCEPTANCE_CRITERIA.md`
- `docs/requirements/PROTOTYPE_USE_CASES.md`

**Files modified**

- `docs/MODULE_REQUIREMENTS.md`
- `docs/PROJECT_STATE.md`
- `docs/PROTOTYPE_SCOPE.md`
- `project_phases/phase_02_requirements_engineering.md`
- `project_phases/README.md`
- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- DEC-017 records a draft specification baseline, not final approval of all permissions or prototype/MVP scope.
- All 15 modules are analyzed, but Modules 6, 9, 11, 12, 13, 14 and 15 are non-MVP in the current prototype proposal; Module 10 is limited to structured/in-app behavior.
- Prototype-only complaint/work-order defaults and simulated QR use are explicitly labeled and must not be carried forward as production policy without approval.
- The confirmed manager control of financial visibility remains with Manager; Treasurer delegation is unresolved and denied by default in the prototype.
- NFR performance targets are provisional local prototype targets; production capacity, SLO, RPO and RTO remain TBD.

**Verification**

- Read the 15-module baseline, Phase 2 record, phase template, current project state, and latest continuity IDs before editing.
- Checked declared requirement identifiers for duplicates: 101 functional, 49 non-functional, 79 business-rule, 64 acceptance-criterion, and 12 use-case IDs; no duplicate declarations were found within those files.
- Confirmed all 15 modules have functional-requirement entries and all 11 requested role categories are named in the permission matrix.
- No application code was modified. No tests were run; acceptance criteria are specifications only.

**Known limitations or unresolved matters**

- Role grants and several prototype policy choices require product-owner review.
- Finance definitions, family-member authority/lifecycle, complaint closure/reopening, visitor fallback/retention, amenity rules and external notification behavior remain open.
- Phase 1 validation remains incomplete; the project-specific Git boundary remains a source implementation blocker.

**Next action**

Review and resolve the open decisions in `docs/requirements/BUSINESS_RULES.md`, validate role grants and prototype scope, then carry the approved requirements into Phase 3 design after Phase 1 blockers and the project Git boundary are addressed.

### CHG-0010 - 2026-11-28 - Phase 3 prototype design baseline documented

**Requested outcome**

Design the complete prototype architecture before implementation, including backend modules, normalized PostgreSQL data model and ERD, REST/OpenAPI API, frontend, security and automation without microservices or AI.

**Changes made**

- Created the seven requested system-design documents under `docs/design/`.
- Specified NestJS/Fastify modular-monolith modules and process roles, tenant-aware request flow, PostgreSQL/Drizzle schema concepts, composite tenant keys and RLS design, API routes and errors, dashboards/navigation/states, security architecture, and BullMQ automation flows.
- Recorded unresolved assumptions on identity/session policy, RLS verification, table cardinalities, finance definitions, visitor and amenity policy, hosting, recovery, and operational targets.
- Updated Phase 3 documentation and the phase index; added design-document inventory and checkpoint to `docs/PROJECT_STATE.md`.
- Recorded DEC-018 as a proposed design baseline. No code, database migrations, OpenAPI artifact, wireframes or infrastructure were created.

**Files added**

- `docs/design/SYSTEM_ARCHITECTURE.md`
- `docs/design/ERD.md`
- `docs/design/DATABASE_DESIGN.md`
- `docs/design/API_SPECIFICATION.md`
- `docs/design/UI_UX_SPECIFICATION.md`
- `docs/design/SECURITY_ARCHITECTURE.md`
- `docs/design/AUTOMATION_DESIGN.md`

**Files modified**

- `docs/PROJECT_STATE.md`
- `project_phases/phase_03_product_and_system_design.md`
- `project_phases/README.md`
- `PROJECT_CONTINUITY_LOG.md`

**Files removed**

- None.

**Decisions and assumptions**

- DEC-018 is a proposal, not final approval or evidence that the database, RLS, session or hosting design has been proven.
- API and UI designs correspond to the current P0 prototype workflows; later modules remain outside implementation scope unless separately approved.
- PostgreSQL composite tenant constraints and RLS are both proposed; an implementation proof must verify transaction context, connection-pool reuse and worker behavior.
- First-party opaque server-side sessions are a proposal; identity provider, session lifetime, MFA and recovery remain open.
- No microservices and no AI were introduced.

**Verification**

- Read the confirmed technology stack, Phase 2 functional and permission specifications, NFR baseline, prior Phase 3 record and continuity IDs before editing.
- Confirmed all seven requested design documents exist and have architecture, schema/ERD, API, UX, security and automation content; confirmed the design names all requested NestJS domain modules and data areas.
- No application code or tests were run because this was a design-only checkpoint.

**Known limitations or unresolved matters**

- Phase 1 and Phase 2 exit criteria remain open; requirements and design proposals need product-owner review.
- The schema has unresolved household/occupancy cardinality and finance semantics; RLS has not been proven.
- Authentication, session lifetime/MFA, support-access governance, hosting, backup/recovery, SLO and browser/operating targets remain open.
- The project-specific Git boundary is still a blocker before source implementation.

**Next action**

Review the requirements and design assumptions with the product owner, resolve blocking decisions, validate the ERD/tenant constraints and authentication approach, and establish the safe project Git boundary before implementation.

### CHG-0011 â€” 2026-11-28 â€” Development foundation scaffolded

**Requested outcome**

Set up the confirmed SocSync development stack and local environment, verify the foundation, and stop before product feature implementation if verification is incomplete.

**Changes made**

- Added a pnpm 12 monorepo for Next.js/React/TypeScript, NestJS/Fastify, shared types and Zod validation; strict TypeScript, ESLint, Vitest, Supertest, Playwright, PostgreSQL/Redis Testcontainers modules and workspace scripts.
- Added PostgreSQL 18 and Valkey 8.1 Compose services, `.env.example`, secret ignores, Drizzle configuration, metadata schema/migration/seed, API config validation, structured logging, OpenAPI, WebSocket diagnostics, health endpoints and graceful resource shutdown.
- Added a minimal diagnostic UI with TanStack Query, React Hook Form, Zod, Tailwind and accessible Radix UI primitives.
- Added Fastify's static plugin required by Nest Swagger. Root scripts use a small Node workspace runner instead of assuming a globally installed `pnpm` executable.
- Updated README setup/outcomes, Phase 4 activity and current project state. Added DEC-019 for the explicit foundation verification gate.

**Files added**

- Root: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.npmrc`, `tsconfig.base.json`, `eslint.config.mjs`, `vitest.config.ts`, `docker-compose.yml`, `.env.example`, `scripts/workspace.mjs`.
- `apps/api/`: NestJS/Fastify app, configuration, health, logger, database schema/config/seed, WebSocket diagnostic, test and generated migration.
- `apps/web/`: Next.js app, styles, providers, readiness screen, accessible controls.
- `packages/shared/` and `packages/validation/` workspace packages.

**Files modified**

- `.gitignore`, `README.md`, `project_phases/README.md`, `project_phases/phase_04_implementation.md`, `docs/PROJECT_STATE.md`, `PROJECT_CONTINUITY_LOG.md`.

**Files removed**

- None.

**Decisions and assumptions**

- `.env` was created by copying placeholders from `.env.example`; it contains no production or resident credentials and is ignored by Git.
- The initial migration creates only `platform_metadata`; the product ERD is not implemented as a database schema.
- Docker Compose uses loopback host ports 5433 and 6380. The separate installed PostgreSQL service on 5432 was not modified or used.
- The project-specific Git boundary remains a known risk from DEC-015. No files were staged or committed.

**Verification**

- Workspace dependency linking completed with scripts disabled; only esbuild is permitted to run its build script on installs. `pnpm peers check` reports no peer dependency issues.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` passed.
- `pnpm db:generate` passed and generated `apps/api/drizzle/0000_motionless_ronan.sql`.
- API and web development processes started. API liveness returned HTTP 200; CORS preflight returned 204 for `http://localhost:3000`; the web root returned HTTP 200 and rendered the readiness UI.
- Docker/Compose PostgreSQL on 5433 and Valkey on 6380 were unavailable. The migration was not applied and full `/health/ready` was not verified.
- An approved Docker Desktop upgrade attempt found an existing installation but stalled during download; it was stopped before completion. Docker remains unavailable.

**Known limitations or unresolved matters**

- Docker CLI/Compose is not accessible in this environment; Valkey is not installed or running.
- Database migration application and both-dependency readiness remain incomplete. The feature implementation gate stays closed.
- Browser automation was not run; frontend rendering and API CORS behavior were checked directly.
- No authentication, society data, resident data or product workflow has been added.
- The unsafe broad `D:\` Git root remains unresolved.

**Next action**

Make Docker Compose and Valkey available, start the isolated services, run `pnpm db:migrate` and `pnpm db:seed`, and verify the web readiness UI reports PostgreSQL and Valkey up. Only then consider product feature implementation, subject to Phase 1â€“3 approvals and repository-boundary rules.


### CHG-0012 - 2026-11-28 - Backend P1-P10 source implementation

**Requested outcome**

Implement the prioritized functional backend prototype in NestJS with society-scoped permissions, synthetic data, tests and updated documentation.

**Changes made**

- Added P1 authentication/authorization and two-society seed definitions; P2 society structure; P3 household add/list; P4 targeted announcements and recipient notifications; P5 complaints; P6 work orders; P7 append-only maintenance ledger and aggregate reports; P8 visitor passes, backend validation, revocation and entry/exit; P9 amenity policy/bookings; P10 notification inbox and audit records.
- Added tenant-bound Drizzle schema and generated migrations for the implemented modules. Migration application and demo seed remain unverified.
- Added unit coverage for authorization, audience/identity rules, state transitions, finance aggregates, QR expiry/revocation, amenity booking policy and idempotency helpers.
- Updated README, project state, Phase 4 record, API/database/security design checkpoints, phase index and this log.

**Files added or materially modified**

- `apps/api/src/` authentication, society, household, announcement, complaint, work-order, finance, visitor, amenity and notification modules, schema and seed.
- `apps/api/test/` module unit tests; generated SQL under `apps/api/drizzle/`.
- `README.md`, `docs/PROJECT_STATE.md`, `docs/design/API_SPECIFICATION.md`, `docs/design/DATABASE_DESIGN.md`, `docs/design/SECURITY_ARCHITECTURE.md`, `project_phases/README.md`, `project_phases/phase_04_implementation.md`, and this file.

**Verification**

Final `pnpm lint`, `pnpm typecheck`, `pnpm test` (9 files/21 tests), `pnpm build`, `pnpm db:generate` (migration 0006), and `pnpm peers check` passed. PostgreSQL/Valkey migration application, seeding and API integration were not run because Docker/Compose and Valkey are unavailable.

**Known limitations and next action**

These are source-level prototype workflows. Database-backed authorization, tenant-isolation, transaction, concurrency and end-to-end checks remain outstanding. There are no product UI screens, asynchronous notification workers, real payments or QR-scanner hardware integration. Continue from the current resumption point above.




### CHG-0013 - 2026-11-28 - Integration and prototype verification checkpoint

**Requested outcome**

Review the prototype, run functional/security/usability/build checks, fix critical/high defects, document limitations and provide a safe demo guide without claiming production readiness or DPDP compliance.

**Changes and findings**

- Added `docs/testing/PROTOTYPE_TEST_REPORT.md`, `docs/testing/KNOWN_LIMITATIONS.md` and `docs/PROTOTYPE_DEMO_GUIDE.md`; updated prototype scope, project state, README, Phase 4/5 records and the phase index.
- Added Playwright configuration scoped to `tests/e2e` and one readiness-page E2E test. The test passes in Microsoft Edge at mobile and desktop viewport sizes; it does not cover product workflows.
- Added an HTTP test for unauthenticated society-route denial and nine controller guard-order regression checks.
- Found a critical flaw: the global PermissionGuard ran before controller SessionGuard, leaving `request.principal` unset and denying authenticated requests. Removed the global registration and applied SessionGuard before PermissionGuard on all nine protected business controllers.
- After that fix, `pnpm lint`, `pnpm typecheck`, `pnpm test` (10 files/31 tests), `pnpm build`, and `pnpm peers check` passed. Playwright E2E: 1 passed.
- Final rerun after correcting the Swagger prototype-status description also passed lint, typecheck, all 31 tests, production build and peer checks.
- PostgreSQL/Valkey ports were not listening. `db:migrate` and the retry of `db:generate` failed before DB access because Node reports `uv_os_get_passwd returned ENOMEM`. Migrations through 0006 were generated in an earlier successful run and remain unapplied. Seed and database integration tests were not run.

**Remaining limitations**

No product UI, live database-backed authorization/isolation tests, workflow integration suite, API load test, full accessibility audit, production security assessment or DPDP compliance review exists. The prototype is not fully verified or pilot-ready. See `docs/testing/` for the detailed matrix.


### CHG-0014 - 2026-11-28 - Role-aware frontend implementation

**Requested outcome**

Build the SocSync Next.js/TypeScript frontend as a polished responsive SaaS portal with distinct role experiences, functional navigation and forms, backend-connected operations, and explicit coming-soon states where an API capability is absent.

**Changes and findings**

- Replaced the developer readiness landing screen with a responsive community-operations interface: seeded-account login, role-derived navigation, dashboard, society structure, households, announcements, complaints/details, maintenance, finance, visitors/security, amenities/bookings, notifications and profile/settings.
- Added a shared credentialed API client with CSRF bootstrap, session restoration, CSRF-protected mutations, idempotency keys, backend error messages, and query invalidation. The session endpoint now returns the session-bound CSRF token so a page reload can continue authenticated mutations.
- Added an aggregate resident count to the society structure API response for dashboard totals; no sample business-data arrays are used in the frontend.
- Manager announcements can target the whole society, multiple towers, or multiple floors with each floor explicitly paired to its tower. Management finance controls update aggregate/fund visibility; residents see only their own available ledger statement and enabled society summaries.
- Security can validate visitor codes, view returned owner/tenant contact numbers for the pass home and record exit. Resident pass creation and revocation use existing backend routes. The UI labels camera QR rendering/scanning and active-pass/daily-history feeds as coming soon because those capabilities are not exposed by the API.
- Added confirmation before pass revocation and work-order cancellation, loading/empty/error/success states, responsive navigation, accessible field labels and paging controls.
- `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed. No automated test suite or browser workflow was run for this UI milestone. PostgreSQL/Valkey-backed login and mutations remain unverified in the current environment.
- Updated README, project state, prototype scope, risks, Phase 4 record and the continuity checkpoint. No files were staged or committed.

**Remaining limitations**

Visitor history/listing and camera QR rendering/scanning, staff directory search, account editing, payment processing and several unseeded roles are absent. The portal is source-complete only for available prototype routes; it has not been validated against a running database or through browser acceptance flows.

### CHG-0015 - 2026-11-29 - Power-interruption recovery and local runtime

**Requested outcome**

Recheck the most recent implementation/verification phase after an unexpected shutdown, complete remaining verification that the environment permits, and leave a local app URL available for progress review.

**Changes and findings**

- Re-read Phase 4, Phase 5, test report, known limitations and continuity records. Confirmed frontend workflows existed; database-backed integration and product acceptance remained outstanding.
- Added a Valkey client error listener to prevent unhandled ioredis error output while logging only the error code.
- Replaced the obsolete readiness-page Playwright test with a current sign-in smoke check at mobile and desktop sizes. Fixed its origin mismatch with the API CORS configuration; final Edge run exited cleanly with 1 passed.
- Re-ran `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm test`; all passed. Vitest: 10 files, 31 tests.
- Started the local API and web servers. `GET /` and `/api/v1/health/live` returned HTTP 200; `/api/v1/health/ready` returned 503 because the configured PostgreSQL/Valkey services are unavailable.
- Docker CLI is unavailable. The unrelated local PostgreSQL service on 5432 was not touched; project configuration expects port 5433. No migration or seed was run.
- Updated Phase 4/5 records and verification documents. The local portal is available at `http://localhost:3000`; login and persisted workflows require services and seed data.

**Remaining limitations**

Authenticated product workflows, database migrations/seed, tenant-isolation integration tests, browser role-workflow acceptance, and full QR image/camera workflows remain incomplete. Keep Phase 4 and Phase 5 in progress.

### CHG-0016 - 2026-11-29 - Adopt product owner's supplied logo

**Requested outcome**

Use the supplied SocSync logo in the existing frontend and clarify the current working state.

**Changes and findings**

- Copied the provided 2172x724 PNG to `apps/web/public/socsync-logo.png` without altering its artwork.
- Replaced the temporary lettermark/wordmark treatment with the supplied full logo in the login hero, authenticated sidebar and session-loading state.
- Added responsive styling for the logo in existing brand placements; no new package was required.
- Extended the Edge smoke test to assert that the logo image loads and that login controls render at mobile and desktop sizes. `pnpm test:e2e` passed: 1 test.
- After the branding update, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm test` all passed; Vitest reports 10 files/31 tests. The web page and static logo asset return HTTP 200.
- Current local app remains at `http://localhost:3000`. API liveness is HTTP 200; readiness remains HTTP 503 until project PostgreSQL/Valkey services are available.

**Trade-offs and remaining limitations**

The source image is a horizontal lockup with a white background; it is used as supplied. A square favicon/standalone icon asset is not included. Authenticated dashboards cannot be reached until migrations and seed data exist.


### CHG-0017 - 2026-11-29 - Restore local services and verify manager login

**Requested outcome**

Make sure the project owner can log in to the local SocSync site after the previous runtime was unavailable.

**Changes and findings**

- Started isolated project PostgreSQL and Valkey Compose services on loopback ports 5433 and 6380; both containers are healthy. The separate host PostgreSQL service on port 5432 was not used or modified.
- Fixed the visitor-pass composite foreign-key prerequisite by adding `(society_id, id)` uniqueness to the schema, unapplied migration 0004 and matching Drizzle snapshots. Applied the migrations successfully with `pnpm db:migrate`.
- Rotated the local demo credential in ignored `.env` and ran `pnpm db:seed`; synthetic demo accounts and roles were seeded across Lakeview Residency and Cedar Gardens.
- Adjusted the Valkey client configuration so readiness connects successfully; `GET /api/v1/health/ready` reports database and Valkey up.
- Verified CSRF bootstrap, manager login and authenticated session retrieval through the API. Verified the same login with Edge and reached the manager dashboard.
- Updated Playwright's API origin to `localhost` to keep cookies same-site, added an authenticated manager login browser test and scoped the society-name assertion to the sidebar. `pnpm test:e2e --workers=1` passed (2 tests).
- The Next.js server remains running at `http://localhost:3000`; API readiness is at `http://localhost:4000/api/v1/health/ready`. Demo password stays in ignored `.env` and was provided to the project owner in the active session.
- Updated Phase 4/5 records, project state, prototype verification/limitations, demo guide and README.
- Final checks passed: `pnpm lint`, `pnpm typecheck`, `pnpm test` (10 files/31 tests), `pnpm build`, and `pnpm test:e2e --workers=1` (2 tests).

**Remaining limitations**

Only manager authentication was verified against the live local services. Other role workflows, business operations, tenant isolation, integration/security matrix, performance and accessibility remain to be verified. Phase 4 and Phase 5 remain in progress; no production-readiness or compliance claim is made.

### CHG-0018 - 2026-11-29 - Prepare GitHub project baseline

- Created a dedicated Git repository inside SocSync, separate from the parent drive repository, and configured the owner-provided GitHub remote.
- Replaced the README with a restrained project overview, logo, setup guide, synthetic account names, commands and explicit verification limits.
- Expanded ignore rules for original chat documents, credentials, local tooling, database dumps, test artifacts and generated TypeScript caches. Kept the original reference document locally.
- Preparing a single honest baseline commit for the existing work; no backdated or invented development history. Git commits use the account's noreply email to avoid publishing the locally configured personal email.
- No application behavior changed. Previous runtime/test evidence remains recorded in CHG-0017. Publication is verified against the remote commit after push.

### CHG-0019 - 2026-11-29 - Fix complaint status submission

- Corrected the complaint status form to explicitly send PATCH to the existing backend status endpoint. Other complaint operations retain POST; authorization and CSRF checks are unchanged.
- Added a browser regression using separate tenant and manager sessions: tenant submits a synthetic complaint, manager resolves it, tenant reloads and sees the resolved queue status and history.
- Targeted Edge regression passed (1 test). Initial test selectors were corrected; resident history intentionally excludes management reason text, so the regression asserts visible status history rather than changing that policy.
- Tests create clearly named synthetic Status regression complaints; existing user complaints were not changed.

### CHG-0020 - 2026-11-30 - Recover npm development startup

Reproduced npm run dev failing because an earlier SocSync API process occupied port 4000 (EADDRINUSE). The workspace runner stops its frontend when the backend child exits, which made localhost unavailable. Verified the existing process command line belonged to this project, stopped that process, and restarted npm run dev. After the initial backend build completed, localhost:3000 returned HTTP 200 and API readiness reported PostgreSQL and Valkey up. No database reset or reseed was performed. Keep one development terminal running and stop it with Ctrl+C before starting another instance.

### CHG-0021 - 2026-12-01 - Manager People & Access lifecycle

The product owner approved manager control of society accounts, excluding family membership, with own-password setup and retained history. Added FR-PA/AC-PA requirements and DEC-021. Implemented manager-only, society-scoped account listing/creation, eligible role and unit edits, suspend/reactivate/end access, replacement setup links and audit activity. One-time 24-hour setup tokens are persisted only as hashes, invalidated on reissue, consumed transactionally, and bootstrap-CSRF/IP-rate-limited. Auth versions revoke existing sessions and remain invalid after reactivation. Existing accounts/managers cannot be taken over or promoted through this flow; owner changes cannot transfer property.

Added migration 0007 and manager `people.manage` grant, applied migration locally. Frontend includes manager People & access, account creation, manual private setup link sharing, recipient password setup, lifecycle confirmations and activity feed. Added API integration/browser coverage for anonymous/owner/cross-society denial, role restrictions, replay/reissue, current-session revocation, reset and removal. Live manager security flow passed. `pnpm typecheck`, `pnpm lint`, `pnpm test` (11 files/38 tests), `pnpm build`, and E2E (4 tests) passed. Browser suite additionally verified complaint status PATCH tenant visibility. A full visual browser walkthrough of the People page remains a useful follow-up; manual email/SMS and manager succession are not implemented.
