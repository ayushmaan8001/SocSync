# Non-Functional Requirements

**Version:** 0.1  
**Status:** Prototype acceptance baseline with provisional local targets; production targets remain open.  
**Note:** Targets below are requirements to validate, not verified performance or compliance claims.

## 1. Priorities

- **P0:** Required for the synthetic functional prototype.
- **P1:** Required before a real pilot or production use.
- **TBD:** Product/operations owner must set a measurable value before the relevant release. A local prototype value must not be reused as a production SLA.

## 2. Security and authorization

| ID | Priority | Requirement |
|---|---|---|
| NFR-SEC-001 | P0 | Enforce deny-by-default RBAC plus resource and scope checks in backend handlers and data access for every protected route, websocket subscription and background task. |
| NFR-SEC-002 | P0 | Enforce society tenant isolation for reads, writes, aggregates, searches, file access, notifications and identifiers. Prototype verification must include cross-tenant negative cases. |
| NFR-SEC-003 | P0 | Never trust client-supplied tenant ID, role, user ID, identity visibility, target audience or approval status as authorization evidence. |
| NFR-SEC-004 | P0 | Prevent IDOR-style access by resolving resource scope server-side and returning non-enumerating denial/not-found behavior for out-of-scope records. |
| NFR-SEC-005 | P0 | Mask hidden complaint submitter identity from residents in API responses, exports, realtime events, notifications, attachments and observable identifiers; management access is explicit and audited. |
| NFR-SEC-006 | P0 | Protect QR passes with an opaque, unguessable token, server-side validation, expiry/revocation checks, atomic one-time-use handling and no embedded contact details. |
| NFR-SEC-007 | P0 | Protect owner/tenant contact numbers from roles other than relevant authorized residents and assigned security verification context. |
| NFR-SEC-008 | P0 | No secrets, credentials or real resident data may be committed. Use environment-based local configuration and synthetic seed values. |
| NFR-SEC-009 | P1 | Production authentication, session protections, MFA decision, account recovery, rate limits, abuse detection, security headers, dependency scanning and secret rotation must be specified and verified before a pilot. |
| NFR-SEC-010 | P1 | Platform support access to tenant content must require a separately approved, scoped, expiring, justified, audited grant and retrospective review; access policy is currently unresolved. |

## 3. Privacy, data handling and audit

| ID | Priority | Requirement |
|---|---|---|
| NFR-DAT-001 | P0 | Prototype data must be synthetic and clearly identified as such. |
| NFR-DAT-002 | P0 | Collect only fields needed for the implemented workflow; do not include real resident contact details or unnecessary sensitive attributes. |
| NFR-DAT-003 | P0 | Financial ledgers, complaint identity, visitor contacts and security events must use role- and relationship-limited access. |
| NFR-DAT-004 | P0 | Audit state-changing and privileged operations with actor, tenant, resource, action, time and relevant delta; do not store secrets or unnecessary content in audit events. |
| NFR-DAT-005 | P0 | Store durable business records in PostgreSQL; Valkey data is recoverable/transient and is not the only copy of a business fact. |
| NFR-DAT-006 | P1 | Define retention, deletion, correction, export, legal hold, backup, restore, incident and breach-handling policies before production use. No retention duration is currently approved. |
| NFR-DAT-007 | P1 | Private files must be stored in private S3-compatible storage and delivered only after current authorization, through bounded access mechanisms. |
| NFR-DAT-008 | TBD | Data classification, encryption key management, logging retention, identity proof and data residency requirements require architecture and qualified review. |

## 4. Reliability, consistency and recovery

| ID | Priority | Requirement |
|---|---|---|
| NFR-REL-001 | P0 | Create and state-transition operations must be idempotent where retries can occur, using stable idempotency keys or equivalent deduplication. |
| NFR-REL-002 | P0 | One-time visitor entry consumption and exclusive amenity reservations must be concurrency-safe and committed transactionally. |
| NFR-REL-003 | P0 | Changes that affect audit history and their business record must not leave a partially recorded state; use database transactions where supported. |
| NFR-REL-004 | P0 | If the database or required validation service is unavailable, the system must fail clearly and must not claim a visitor pass is valid or a financial/payment action succeeded. |
| NFR-REL-005 | P1 | Define backup frequency, retention, restore testing, RPO and RTO before pilot. Values remain TBD because no operating model or capacity is approved. |
| NFR-REL-006 | P1 | Define queue retry, poison-message, duplicate-delivery, dead-letter and reconciliation behavior before background jobs or external integrations are enabled. |
| NFR-REL-007 | TBD | Availability, incident response time, service recovery targets and support hours must be approved before service commitments. |

## 5. Performance and capacity

| ID | Priority | Requirement |
|---|---|---|
| NFR-PERF-001 | P0 | On the documented local development environment, ordinary prototype API reads should complete at p95 <= 1.0 s and writes at p95 <= 2.0 s for a documented synthetic dataset and test load, excluding human interaction and cold service startup. Treat these as provisional acceptance goals; measure and report the actual result. |
| NFR-PERF-002 | P0 | Target-audience preview and aggregate summaries shall not issue per-resident/per-unit unbounded query loops; use bounded queries and indexed tenant/location keys where appropriate. |
| NFR-PERF-003 | P0 | The interface shall provide loading and failure feedback instead of blocking indefinitely; a request timeout/cancellation policy shall be documented for the prototype. Exact timeout is an implementation value to be recorded. |
| NFR-PERF-004 | P1 | Production capacity targets (societies, units per society, active users, peak requests, attachment volume, notification rate) are TBD and must be based on a workload model. |
| NFR-PERF-005 | P1 | Select and validate database indexes and queue concurrency using representative synthetic workloads before pilot; do not assert horizontal-scale capacity without measurement. |

## 6. Accessibility, usability and compatibility

| ID | Priority | Requirement |
|---|---|---|
| NFR-UX-001 | P0 | Core prototype tasks shall be operable with keyboard input, have visible focus, programmatic labels, understandable validation errors, and semantic headings/controls. |
| NFR-UX-002 | P0 | Identity hiding, audience targeting, disabled financial visibility, and prototype-only authentication must be understandable before a user commits an action. |
| NFR-UX-003 | P0 | Provide responsive usable screens at documented mobile and desktop viewport sizes; exact minimum supported viewport is to be written in the test setup. |
| NFR-UX-004 | P0 | Provide loading, empty, success, validation-error, permission-denied and service-error states for the primary workflows. |
| NFR-UX-005 | P1 | Set and validate a supported browser/device matrix before pilot; Tailwind/browser compatibility and low-end device performance remain open. |
| NFR-UX-006 | P1 | Select an accessibility conformance target and test method before pilot; this requirements baseline does not claim certification or legal compliance. |
| NFR-UX-007 | TBD | English-only prototype assumption, local-language support, text scaling, reduced-motion support and assisted use need validation with target residents and staff. |

## 7. Maintainability and architecture

| ID | Priority | Requirement |
|---|---|---|
| NFR-MNT-001 | P0 | Keep the confirmed modular-monolith architecture and separate frontend, backend, data and integration responsibilities. |
| NFR-MNT-002 | P0 | Use the confirmed stack in `docs/TECH_STACK.md`; do not introduce Django or replace confirmed technologies without a recorded product-owner decision. |
| NFR-MNT-003 | P0 | Database changes use versioned Drizzle migrations; production-style schema is not modified manually. |
| NFR-MNT-004 | P0 | External integrations remain behind adapters and disabled until specifically configured; prototype shall not fake successful external actions. |
| NFR-MNT-005 | P0 | Every requirement implemented in code must retain a trace from requirement ID to implementation and verification evidence. |
| NFR-MNT-006 | P1 | Dependency versions and peer compatibility must be resolved in a lockfile using package-manager resolution; do not invent package versions. |
| NFR-MNT-007 | P1 | Establish a dedicated safe Git boundary before source implementation and preserve change/decision history. |

## 8. Observability and operations

| ID | Priority | Requirement |
|---|---|---|
| NFR-OPS-001 | P0 | Prototype errors shall have a user-safe message and a correlatable diagnostic identifier; logs must not include secrets, QR tokens, full contact payloads, or hidden complainant identity for unauthorized audiences. |
| NFR-OPS-002 | P0 | Record enough structured event information to diagnose authorization denials and workflow failures without exposing unrelated tenant data. |
| NFR-OPS-003 | P1 | Define monitoring, alert ownership, incident severity, escalation, maintenance window, support channel and deployment rollback process before pilot. |
| NFR-OPS-004 | P1 | Define a documented synthetic-data reset/seed procedure that cannot run against a production tenant. |
| NFR-OPS-005 | TBD | Service objectives, support hours, on-call responsibilities, alert thresholds and production log retention are not set. |

## 9. Verification notes

P0 requirements are to be verified during implementation by automated API/authorization tests and browser workflow tests where appropriate. No requirements in this document have yet been tested. NFR targets are provisional design/acceptance criteria, not measured results.
