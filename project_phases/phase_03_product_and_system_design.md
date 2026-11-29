# Phase 3 - Product and System Design

## 1. Summary

Phase 3 turns the approved product and requirements baseline into implementable architecture, data, API, UI, security and automation designs. This checkpoint creates the seven requested design documents for the SocSync prototype architecture while marking design proposals and unresolved assumptions clearly.

## 2. Current status

**In progress.** The first architecture/design set has been documented. It has not been product-owner approved, validated with a running database/application, reviewed by a qualified security professional, or proven through an implementation spike. Phase 1 and Phase 2 exit criteria remain open. No application implementation has started. Source implementation remains blocked by the missing project-specific Git boundary and by unresolved requirements/design decisions.

## 3. Work completed

- Defined a NestJS + Fastify modular-monolith architecture with separate web/API/worker/scheduler process roles from one backend codebase; no microservices.
- Defined domain module responsibilities and their dependency rules.
- Created a logical ERD and tenant-key strategy, including society-scoped composite foreign keys and RLS defense in depth.
- Designed a normalized PostgreSQL schema covering users/profiles, societies/memberships/roles/permissions, buildings/floors/units, households, announcements/audiences, complaints/comments, work orders/updates, finance, visitors, parking, amenities/bookings, notifications and audit/outbox records.
- Defined a versioned REST/OpenAPI route catalogue with request-validation rules, authentication and permission expectations, response envelopes and error mappings.
- Defined resident, manager and security dashboard structures, navigation, mobile/desktop behavior, shared components, accessibility expectations and UI states.
- Documented authentication/session/CSRF, password hashing, authorization, tenant isolation, rate limits, file access, audit trails and threat scenarios.
- Designed BullMQ/Valkey job patterns for complaint escalation, work reminders, targeted notifications, pass expiry and booking validation; excluded AI.

## 4. Work remaining

- Product-owner review of the architecture, prototype boundary, roles, API projections and unresolved assumptions.
- Confirm identity provider/account lifecycle, session lifetime, MFA, CSRF/CORS topology and support break-glass policy.
- Resolve schema cardinality/lifecycle decisions and validate composite keys and RLS policy behavior in a controlled proof of concept before migrations.
- Confirm finance definitions/reconciliation and visitor/amenity policies; schema and API fields depend on these choices.
- Produce low-fidelity wireframes and review them with representative residents, managers and security users.
- Confirm API validation tool compatibility, OpenAPI security scheme details, CORS/origin topology, rate limits and pagination bounds.
- Select and document hosting, network, secrets, backup, restore, RPO/RTO, availability, observability and operational ownership after budget and capacity discovery.
- Resolve Phase 1 and Phase 2 exit criteria and the project-specific Git boundary before source implementation.
- Convert approved design into ADRs, schema migrations, API contracts and implementation tasks; no code has been created in this checkpoint.

## 5. Why this work is required

SocSync's tenant isolation, household relationships, finance, complaint identity, visitor security and amenity rules affect the relational model and authorization paths. If coding starts before those boundaries are explicit, the product risks data leakage, misleading financial displays, unsafe gate verification, inconsistent roles and expensive schema changes.

## 6. Alternatives considered

### Microservices

Independent deployment and scaling could help later, but the prototype has no scale evidence and depends on cross-domain transactions for tenant integrity, one-time visitor use, bookings, audit and outbox records.

### Separate database for each society

Physical separation is strong, but initial provisioning, migrations, connections, reporting and cost would increase substantially without a validated scale/compliance requirement.

### Database tenant filters only in application code

This is simpler, but a missed filter can expose another tenant's data. Composite foreign keys plus PostgreSQL RLS provide a defense layer, at the cost of transaction-context and testing complexity.

### Immediate implementation without wireframes/API design

This could show progress quickly but would leave role workflows, privacy projection, errors and operational states to be invented during coding.

## 7. Why the selected approach was chosen

Use a modular monolith and one relational system of record, with strict domain boundaries and separate process roles for API, worker and scheduler. Combine server-side authorization, composite tenant constraints and RLS. Define REST/OpenAPI contracts and role-specific UI flows before code. Keep external payments/utilities disabled and AI out of the architecture until a validated need exists.

## 8. Trade-offs

- A shared PostgreSQL schema keeps migrations and cross-domain transactions simpler but makes tenant scoping and RLS validation critical.
- Outbox and queue patterns improve retry/recovery but add scheduler, queue and failure-monitoring responsibilities.
- First-party session security is a workable proposal but requires security review and account lifecycle decisions.
- A same-site web/API edge simplifies browser session/CSRF controls but constrains hosting/routing choices.
- A normalized schema preserves distinct ownership, occupancy and finance semantics but needs more joins and careful indexing.
- Wireframe/visual design remains incomplete; information architecture alone is not usability validation.
- Several prototype defaults are design hypotheses and must not silently become production policies.

## 9. Deliverables

| Deliverable | Status |
|---|---|
| `docs/design/SYSTEM_ARCHITECTURE.md` | Draft architecture baseline |
| `docs/design/ERD.md` | Draft logical ERD and tenant relationship strategy |
| `docs/design/DATABASE_DESIGN.md` | Draft normalized schema, constraints, indexes, RLS and Drizzle conventions |
| `docs/design/API_SPECIFICATION.md` | Draft REST/OpenAPI endpoint, validation, auth, permission and error contracts |
| `docs/design/UI_UX_SPECIFICATION.md` | Draft information architecture, dashboards, navigation, states and responsive behavior |
| `docs/design/SECURITY_ARCHITECTURE.md` | Draft authentication, session, authorization, tenant, file, audit and threat controls |
| `docs/design/AUTOMATION_DESIGN.md` | Draft outbox/BullMQ automation and failure handling; no AI |

## 10. Exit criteria

Phase 3 can be completed when:

- Product owner approves prototype and MVP design boundaries and blocking requirements.
- Every selected requirement maps to a module, data model, API/UI behavior and verification approach.
- Tenant isolation constraints and RLS approach have been validated with a database proof of concept.
- Authentication, session, CSRF, privilege, support-access and visitor-threat controls have an agreed implementation path.
- Database model cardinality, financial semantics, retention and migration strategy are approved.
- Critical user journeys have reviewed wireframes and responsive/accessibility behavior is testable.
- OpenAPI contract and validation approach are agreed; errors and concurrency rules are explicit.
- Job retry/idempotency and operational controls are sufficiently defined for implementation.
- Hosting, secrets, backup, recovery, observability and support responsibilities are specified for the intended environment.
- Git boundary is safe for implementation and design decisions are recorded.

These criteria are not all met. Phase 3 remains **in progress**; no phase is marked complete by this checkpoint.

## 11. Chronological activity record

### 2026-11-28 - Prototype system design baseline created

Created the seven requested design documents and updated the Phase 3 record, phase index, project state and continuity log. The design is based on the confirmed stack and Phase 2 drafts, uses a modular monolith and normalized tenant-bound relational schema, and records unresolved assumptions. No source code, migrations, OpenAPI artifact, wireframes, infrastructure or tests were created or claimed.
