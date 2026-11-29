# SocSync System Architecture

**Version:** 0.1 design proposal  
**Status:** Prototype architecture baseline; product, security and operations review required before implementation.  
**Stack authority:** `docs/TECH_STACK.md`; requirement authority: `docs/requirements/`.

## 1. Goals and constraints

- Build a multi-tenant residential-society SaaS using the confirmed Next.js/React/TypeScript frontend and NestJS/TypeScript backend with Fastify.
- Keep backend domains in one modular monolith and one codebase. Do not create microservices.
- Use PostgreSQL with Drizzle ORM as the authoritative source for durable data; use Valkey and BullMQ for transient cache and asynchronous work.
- Use NestJS WebSocket gateways for optional live delivery; clients refetch REST resources for authoritative state.
- Use private S3-compatible storage for future attachments and documents.
- Enforce tenant, role, resource and scope authorization on the server and reinforce it at the database boundary.
- Keep real payments and utility providers out of the prototype; do not implement AI.

## 2. System context

```mermaid
flowchart LR
  Resident[Resident browser / PWA]
  Manager[Manager browser]
  Guard[Security browser / tablet]
  Edge[Same-site reverse proxy / edge]
  Web[Next.js web application]
  Api[NestJS API - Fastify]
  Worker[NestJS worker process]
  Scheduler[NestJS scheduler process]
  PG[(PostgreSQL - durable source of truth)]
  Valkey[(Valkey - sessions, cache, queues, fan-out)]
  S3[(Private S3-compatible object storage)]

  Resident --> Edge
  Manager --> Edge
  Guard --> Edge
  Edge --> Web
  Edge --> Api
  Web -->|REST /api/v1| Api
  Resident <-->|WebSocket, optional| Api
  Manager <-->|WebSocket, optional| Api
  Guard <-->|WebSocket, optional| Api
  Api --> PG
  Api --> Valkey
  Api --> S3
  Api -->|transactional outbox / queue enqueue| Valkey
  Scheduler --> PG
  Scheduler --> Valkey
  Valkey --> Worker
  Worker --> PG
  Worker --> S3
```

The edge may route `/` to Next.js and `/api` plus `/ws` to NestJS under one site origin to simplify secure cookies and CSRF. Exact hosting provider and routing product remain open. A development Docker Compose topology may provide local services; it is not a production deployment design.

## 3. Runtime topology

The modular monolith is one backend source tree with separately runnable process roles:

1. **Web:** Next.js app for resident, manager and security portals.
2. **API:** NestJS + Fastify HTTP process; handles authentication, validation, application services and REST.
3. **Worker:** Same NestJS codebase and domain/application services, consuming BullMQ jobs.
4. **Scheduler:** Same codebase, enqueueing periodic/due work and reconciliation sweeps. It may run as a separate process or as a single controlled scheduler instance; no separate service boundary is introduced.
5. **PostgreSQL:** One logical database and schema for the prototype, with tenant columns, composite tenant keys, transactions and RLS policies.
6. **Valkey:** BullMQ backend, session storage if the session design is approved, short-lived cache, rate-limit counters and transient realtime fan-out. Loss of Valkey must not erase durable business facts.
7. **Private object storage:** Only for future/approved attachments; access mediated by application authorization.

## 4. NestJS domain modules

Each NestJS module owns its controllers (if any), application services, domain rules, repository interfaces/adapters, DTO/schema validation, events, and tests. Modules may call another module's exported application service or publish a typed domain event; they shall not reach into another module's repositories or tables through ad hoc imports.

| Nest module | Owns / responsibility | Important dependencies |
|---|---|---|
| AuthenticationModule | Login/logout/session, password lifecycle, CSRF bootstrap, authentication guards | Users, Valkey session store, audit |
| UsersProfilesModule | Global account and profile identity; account status | Authentication |
| SocietiesModule | Society tenant, settings, manager-level configuration | Memberships, buildings |
| BuildingsUnitsModule | Buildings/towers, floors, units, common areas | Societies |
| HouseholdModule | Household links and authorized member addition; ownership and occupancy references remain distinct | Users, memberships, buildings |
| RolesPermissionsModule | Permission catalogue, society roles, scoped role grants, authorization policy services | Societies, memberships |
| AnnouncementsModule | Target selection, audience preview/snapshot, publication lifecycle | Buildings, occupancy, roles, notifications, audit |
| ComplaintsModule | Complaint lifecycle, identity visibility, comments, resolution and feedback | Household, roles, work orders, notifications, audit |
| WorkOrdersModule | Work orders, area scope, assignments, progress/completion | Buildings, complaints, finance evidence, notifications, audit |
| MaintenanceFinanceModule | Charges, payments/status records, expenses, aggregate views and visibility configuration | Units, memberships, roles, audit |
| VisitorsModule | Pass issuance/revocation/validation, visit entry/exit, operational contacts | Household, occupancy, roles, notifications, audit |
| AmenitiesModule | Facility policies, open-access checks, reservations, booking visibility | Buildings, roles, finance payment-state adapter, audit |
| NotificationsModule | In-app notification records, delivery/outbox adapters, preferences when approved | All domain modules, BullMQ, Valkey |
| AuditModule | Append-only audit interface and read policies | All modules; no domain module may alter prior audit rows |
| ParkingModule (later) | Vehicles, slots, allocations and disputes | Buildings, security, roles |
| DocumentsModule (later) | Private file metadata and audience access | S3 adapter, roles, audit |
| RentalOccupancyModule (later) | Rental interest, tenancy onboarding and occupancy expiry | Household, buildings, visitors |
| EventsGovernanceModule (later) | Events, feedback, survey and governance records | Notifications, amenities, finance adapter |
| UtilitiesIntegrationModule (future) | Disabled-by-default provider adapters | Provider contracts only |
| PaymentsIntegrationModule (future) | Provider adapter and authenticated callbacks | Finance, amenities, events |
| AutomationModule | Job definitions, scheduling/enqueue adapters and idempotent processors | Domain services, BullMQ, outbox |

Modules are logical boundaries inside the monolith, not separately deployed services. P0 implementation selection is specified in `FUNCTIONAL_REQUIREMENTS.md`.

## 5. Backend layering and dependency rules

```text
Fastify/Nest controller or queue processor
  -> request parsing/validation and authentication/authorization guards
  -> application service / use case
  -> domain policy and transaction boundary
  -> repository interface -> Drizzle/PostgreSQL adapter
  -> outbox and audit append within the same transaction
  -> asynchronous BullMQ notification/automation after commit
```

- Controllers and processors orchestrate transport only; they do not implement business rules.
- Application services accept an authenticated principal/context and resolve tenant/resource scope server-side.
- Domain services validate state transitions, financial visibility, audience rules and concurrency invariants.
- Drizzle repositories bind `society_id` to all tenant operations and issue transaction-local RLS context.
- Audit writes are performed in the same transaction as the privileged change when the event is required for correctness.
- Outbox rows are committed with business changes; a dispatcher enqueues durable job references after commit. Workers reload authoritative state before acting.
- No direct domain-module repository imports. Shared kernel is limited to stable identifiers, result/error types, money/time primitives and event contracts.

## 6. Tenant-bound request flow

1. Authenticate opaque session and load active global user.
2. Resolve requested society from a route/resource and verify active society membership; never treat a request body tenant ID as authority.
3. Resolve active role grants and resource/scope predicates.
4. Begin a database transaction and set the verified society context transaction-locally for RLS.
5. Load/mutate only rows matching `society_id` and composite relationship constraints.
6. Commit business state, required audit record and outbox item atomically.
7. Return a minimal response; asynchronous delivery uses the persisted event reference and applies the same audience policy.

Workers establish tenant context from a verified outbox/job reference, then reload the tenant-owned row. A job payload alone is not trusted to grant cross-tenant access.

## 7. Communication patterns

- **Synchronous REST:** CRUD/query and policy-sensitive actions.
- **Database transaction:** State changes, ledger records, visitor-use consumption, exclusive bookings, audit and outbox.
- **Outbox to BullMQ:** Notifications, expiry work, reminders and escalation. Job delivery is at least once; processors are idempotent.
- **WebSocket:** Minimal tenant/audience-scoped invalidation/event notice. Client refetches an authorized REST resource. Reconnect always resynchronizes.
- **Object storage:** Private files via metadata row and time-bounded authorized access; no public bucket links.

## 8. Observability and operational boundaries

Every API request gets a correlation ID and structured outcome. Logs omit passwords, raw session identifiers, visitor tokens, private complaint identity for unauthorized audiences, and full contact payloads. Audit logs and operational logs are separate. Metrics should include request latency/error rate, queue age/failures, DB pool saturation, tenant-scoped authorization denials, and visitor validation outcomes without high-cardinality personal fields.

Production region, environment topology, scaling targets, availability objective, backup, RPO/RTO, alert owner, deployment and rollback are intentionally not selected here; record these in the later deployment design after budget and operating needs are known.

## 9. Alternatives and trade-offs

- **Microservices:** Rejected for the prototype because cross-module relationships and transactional tenant controls are central; distributed transactions, service authentication and deployment overhead lack scale evidence.
- **Single Next.js full-stack:** Not selected because background work, security policy and domain ownership need a dedicated backend boundary.
- **Per-society database:** Not selected for the prototype because provisioning/migration/connection overhead is high; a shared schema relies on composite constraints and RLS, whose controls must be verified.
- **Separate web/API site origins:** Possible, but same-site routing simplifies cookie/CSRF behavior; hosting and CORS requirements still need validation.

## 10. Assumptions and design decisions to confirm

- Proposed same-site edge routing is subject to chosen deployment topology.
- A shared PostgreSQL schema with explicit `society_id`, composite FKs and RLS is the design baseline; RLS policy behavior and migration ownership need a proof of concept before application implementation.
- Authentication provider is not selected. The proposed first-party session strategy appears in `SECURITY_ARCHITECTURE.md` and needs compatibility/security review.
- Worker and scheduler may be separate process roles in the same codebase; operational sizing is open.
- Design documents do not close Phase 1 customer validation, requirements approval, or the Git-boundary implementation blocker.
