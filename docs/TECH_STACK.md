# SocSync Technology Stack

**Status:** NestJS backend confirmed; remaining infrastructure and provider choices retain their stated review status  
**Prepared:** 2026-11-28  
**Applies to:** SocSync multi-tenant society-management SaaS  

This document defines the selected core application stack, its responsibilities, the way components connect, operational implications, and decisions that remain open. NestJS is confirmed as the SocSync backend. No application code has been created from this specification yet.

## 1. Architectural approach

SocSync should begin as a **modular monolith** with independently deployable web, API, worker, and scheduler processes that share one backend codebase and one relational database.

```mermaid
flowchart LR
    U[Browser or installed PWA] --> E[CDN, WAF and load balancer]
    E --> W[Next.js web application]
    E --> A[NestJS API]
    W --> A
    A --> P[(PostgreSQL)]
    A --> V[(Valkey)]
    A --> S[(Private object storage)]
    A --> N[Email, web push and future SMS providers]
    A --> Q[BullMQ task queue]
    Q --> C[NestJS worker processes]
    C --> P
    C --> V
    C --> S
    A <--> R[NestJS WebSocket gateways]
    R --> V
```

The backend will be divided into domain modules such as identity, societies, households, complaints, work orders, finance, parking, visitors, amenities, communications, documents, privacy, audit, and automation. These modules live in one NestJS application and communicate through explicit application services and domain events. A module can be extracted later only when real scale, team ownership, or isolation requirements justify it.

### Why this architecture fits SocSync

- The data is strongly relational and transactional.
- Permissions frequently cross related records such as society, building, unit, household, role, occupancy, and financial authority.
- One deployable backend is easier to develop, test, audit, back up, and operate during the first releases.
- Separate worker processes still allow background work, scheduling, and independent horizontal scaling.
- The architecture preserves module boundaries without creating early distributed-system overhead.

## 2. Recommended stack at a glance

Versions below are the planning baseline as of 2026-11-28. Exact patch versions will be rechecked and locked when the repository is bootstrapped.

| Area | Selection | Planning version | Responsibility |
|---|---|---:|---|
| Frontend runtime | Node.js | 26 LTS | Build and run the Next.js application |
| Package manager | pnpm | 12 | Deterministic JavaScript dependency installation |
| Web framework | Next.js App Router | 16.x Active LTS | Responsive web UI, routing, rendering, code splitting |
| UI library | React | 19.3 stable | Component model and interactive interface |
| Application language | TypeScript | 6.x latest compatible stable | Static typing across the frontend, backend and workers |
| Styling | Tailwind CSS | 4.3 | Design tokens, responsive layouts, compact production CSS |
| UI primitives | Radix UI | Latest compatible stable | Accessible dialogs, menus, tabs, popovers and controls |
| Icons | Lucide React | Latest compatible stable | Consistent interface icons |
| Server-state client | TanStack Query | Latest compatible stable | API caching, invalidation, retries and request state |
| Forms | React Hook Form + Zod | Latest compatible stable | Performant forms and shared client-side validation schemas |
| Backend runtime | Node.js | 26 LTS | Run the API, workers and project tooling |
| Backend framework | NestJS | 12.x latest patch | Modular domain logic, dependency injection, guards and API structure |
| HTTP platform | Fastify through NestJS | Latest compatible stable | High-performance HTTP handling and middleware integration |
| API contract | `@nestjs/swagger` / OpenAPI 3 | Latest compatible stable | Machine-readable API schema and generated clients |
| Database toolkit | Drizzle ORM | Latest compatible stable | Type-safe SQL schema, queries, transactions and migrations |
| Live updates | NestJS WebSocket gateways with `ws` | Latest compatible stable | Targeted real-time updates using native WebSockets |
| Background processing | BullMQ with `@nestjs/bullmq` | Latest compatible stable | Scheduled jobs, notifications, reminders and workflow automation |
| Primary database | PostgreSQL | 18 latest patch | Transactional system of record |
| DB driver | node-postgres (`pg`) | Latest compatible stable | Node.js and PostgreSQL connectivity |
| Cache and broker | Valkey | 8.1 latest patch | Cache, BullMQ backend, rate-limit state and WebSocket fan-out |
| Object storage | S3-compatible private storage | Provider versioned | Attachments, receipts, images and documents |
| Local containers | Docker + Docker Compose | Current stable | Repeatable developer services and isolated dependencies |
| Infrastructure as code | Terraform | Current stable | Reproducible cloud infrastructure |
| CI/CD | GitHub Actions | Managed | Checks, builds, scans and controlled deployments |
| Error tracking | Sentry | Managed or self-hosted decision pending | Application errors, traces and release health |
| Metrics and tracing | OpenTelemetry + cloud-native metrics | Current stable | Portable telemetry and operational monitoring |

## 3. Frontend stack

### Next.js 16 with React 19.3

Next.js provides routing, server rendering, streaming, image optimization, code splitting, metadata, and production bundling. The App Router will organize portal layouts for residents, society administration, finance, maintenance, and security while sharing the design system.

React Server Components can reduce client-side JavaScript for read-heavy pages. Interactive controls remain client components. Security decisions and permission enforcement always remain on the NestJS backend.

The application will use stable and LTS release channels. Canary and experimental packages will not be production dependencies.

### TypeScript 6

TypeScript will use strict mode. API request and response types should be generated from the backend OpenAPI contract where practical. Generated types reduce drift, but backend validation remains authoritative.

### Tailwind CSS and the component system

Tailwind CSS will implement design tokens and responsive layouts. Tokens should cover color, typography, spacing, radius, elevation, breakpoints, motion, focus treatment, and semantic states.

Radix UI supplies accessible behavior for complex primitives. SocSync-owned components will wrap those primitives so product screens use one consistent API. A component will be included only when an actual workflow needs it.

The planned typography is **Inter** for general interface text and **IBM Plex Mono** for identifiers, transaction references, technical values, and audit details. Fonts should be locally hosted or served through a controlled asset pipeline to avoid unnecessary third-party requests.

### Data fetching and client state

- Server-rendered data is preferred for initial page loads when it improves speed and reduces browser work.
- TanStack Query manages interactive API data, caching, revalidation, mutations, retries, and optimistic updates where safe.
- Local component state handles temporary interface state.
- A global client-state library will be added only if a concrete cross-page state problem appears.
- Financial and permission-sensitive mutations will not use optimistic success states.

### Forms and validation

React Hook Form manages complex and conditional forms. Zod provides immediate client-side feedback. NestJS revalidates every submitted value through request schemas and validation pipes because browser validation can be bypassed.

Forms that can be retried, such as complaints, bookings, and payments, will use idempotency keys to prevent duplicate records.

### Progressive Web App

SocSync will be an installable PWA with a web manifest, service worker, icons, safe caching rules, and opt-in web push. The ordinary browser experience remains complete when installation or push is unavailable.

Offline behavior will initially cover the application shell, previously viewed non-sensitive content where safe, and clear connection status. Offline writes will be introduced only for workflows with tested conflict handling and duplicate prevention. Sensitive responses and private documents will not be placed in a broadly reusable browser cache.

### Internationalization and local formats

- User-facing text will be externalized from components from the beginning.
- Initial locale will be English for India, `en-IN`.
- Dates and times are stored in UTC and shown using the user's or society's configured time zone, initially `Asia/Kolkata`.
- Currency uses ISO 4217 codes and fixed decimal values. The initial product currency is INR.
- Indian numbering and date formats are presentation concerns and will not alter stored numeric or timestamp values.

### Browser and accessibility target

The initial target is the current two stable versions of Chrome, Edge, Firefox, and Safari, plus current mainstream Android WebView behavior. The product will target WCAG 2.2 AA with keyboard navigation, visible focus, semantic HTML, screen-reader labels, sufficient contrast, reduced-motion handling, and touch targets suitable for mobile use.

Tailwind 4 requires modern browser features. If discovery shows a contractual need for older browsers, that decision must be made before the design system is implemented.

## 4. Backend stack

### Node.js 26 LTS and NestJS 12

NestJS provides domain modules, dependency injection, controllers, guards, interceptors, validation pipes, WebSocket gateways, OpenAPI integration, and queue integration in a structured TypeScript backend. Node.js 26 is the active LTS runtime and satisfies the NestJS 12 application and CLI requirements.

The backend will use an ESM project layout. The frontend, backend, and workers share TypeScript conventions and selected domain types while remaining separate deployable applications. SocSync-specific business rules belong in backend application services rather than controllers, queue processors, or WebSocket gateways.

The backend will expose business actions through application services. HTTP controllers, BullMQ processors, administrative actions, and command-line scripts should call the same service layer so rules do not diverge between entry points.

### NestJS REST API with Fastify

The API will use JSON REST endpoints under `/api/v1/`. NestJS handles routing, validation pipes, guards, interceptors, exception filters, rate-limit integration, and authentication. The Fastify platform adapter supplies the HTTP server.

Resource-level authorization must check tenant, action, scope, and record attributes. A role name alone is insufficient for sensitive access.

### OpenAPI contract

`@nestjs/swagger` will generate the OpenAPI 3 schema from explicit request and response contracts. CI should fail when an undocumented or incompatible API change is introduced without updating the expected schema. The schema can generate frontend types and power internal API documentation.

### WebSocket gateways and real-time delivery

NestJS WebSocket gateways using the `ws` adapter will provide complaint status changes, urgent operational dashboards, live work-order progress, booking availability, and in-app notifications. The native WebSocket adapter is sufficient because SocSync does not currently require Socket.IO-specific fallbacks, namespaces, or acknowledgements.

Live messages contain minimal event data and instruct the client to refetch authoritative records. PostgreSQL remains the system of record. Valkey-backed channel messages are transient and may be missed during disconnection, so reconnecting clients always resynchronize through the REST API.

### BullMQ background jobs

BullMQ through NestJS handles work that should not delay an HTTP request:

- Notification delivery and retries.
- SLA and complaint escalation checks.
- Scheduled announcements.
- Recurring maintenance generation.
- Booking and visitor-pass expiry.
- Monthly invoice and statement generation.
- Receipt generation and future payment reconciliation.
- Document processing and malware-scan orchestration.
- Report generation and controlled exports.

BullMQ delivery is treated as at least once. Every job that can change durable state must be idempotent. Jobs use deterministic IDs where appropriate, bounded retries, exponential backoff with jitter, time limits, explicit failure records, and a path for operational review. BullMQ repeatable or job-scheduler capabilities provide scheduling initially, with schedules stored and changed through controlled application configuration.

## 5. Data and storage stack

### PostgreSQL 18

PostgreSQL is the authoritative store for identities, society structure, permissions, occupancy, complaints, work orders, finance, bookings, audit records, automation state, and metadata.

PostgreSQL 18 is recommended because it has received a year of production patching and remains supported until November 2030. PostgreSQL 19 was released only days before this document and should mature before adoption is considered.

Core database practices:

- UUID primary identifiers where external identifiers must be non-sequential.
- Foreign keys, unique constraints, check constraints, and transactions enforce invariants.
- Monetary values use fixed-precision decimal or integer minor units according to the finalized finance design, never binary floating point.
- Timestamps use timezone-aware values stored in UTC.
- Soft deletion is used only when the domain requires restoration or legal/audit retention.
- Append-only histories are used for finance, permission changes, complaint status, and work-order progress.
- Database migrations are version controlled and forward tested.
- Search starts with PostgreSQL full-text and indexed filtering. A separate search engine is added only when measured requirements exceed PostgreSQL.

### Multi-tenancy

The initial model is a shared database and shared schema with a mandatory `society_id` tenant key on tenant-owned records or an unambiguous inherited tenant relationship.

Tenant protection will use multiple layers:

1. The authenticated session resolves allowed society memberships.
2. Application services require explicit tenant context.
3. Query managers and repository methods scope every tenant query.
4. PostgreSQL Row-Level Security is evaluated as defense in depth for core tenant tables.
5. Automated tests attempt cross-society access through APIs, direct identifiers, filters, exports, background jobs, and WebSocket subscriptions.

### Valkey 8.1

Valkey is a BSD-licensed, Redis-protocol-compatible in-memory data store backed by the Linux Foundation. The 8.1 line has maintenance support through March 2028 and security support through March 2030.

It will initially provide:

- Short-lived application cache.
- BullMQ job storage and queue state.
- Cross-instance WebSocket fan-out through a compatible adapter.
- Rate-limit counters.
- Short-lived locks and deduplication keys.

Durable business data must not exist only in Valkey. Separate logical databases or key namespaces, ACLs, encryption in transit, authentication, memory limits, eviction rules, and environment isolation are required. Compatibility with BullMQ, the WebSocket fan-out adapter, and the selected Node.js client must be verified in an early integration test before production use.

### Private object storage

Documents, images, invoices, receipts, and complaint attachments belong in private S3-compatible object storage. The database stores metadata, ownership, classification, checksums, retention state, and object keys.

Files use random object keys, server-side encryption, restricted service identities, short-lived signed access, content-type and size validation, malware scanning, audit trails, and lifecycle policies. Public bucket access remains disabled. Original uploads and safe derived previews are stored separately.

## 6. Identity, sessions and authorization

### Authentication

The browser will use same-origin, secure, HTTP-only cookie sessions with CSRF protection. Keeping the frontend and API behind one public origin avoids exposing long-lived bearer tokens to browser JavaScript and simplifies cookie and CORS behavior.

Planned identity capabilities include:

- Verified email or mobile-based invitation and activation.
- Passwords hashed with a maintained Argon2id implementation using centrally configured parameters.
- Login throttling and suspicious-login monitoring.
- Session listing and revocation.
- Secure recovery with short-lived, single-use tokens.
- MFA for privileged roles, with TOTP initially and WebAuthn/passkeys evaluated during identity design.
- Step-up authentication for highly sensitive operations where required.

SMS and email providers are not selected yet. Provider interfaces will prevent business logic from depending directly on one vendor.

### Authorization

SocSync needs a combined model:

- **RBAC** defines capabilities assigned to roles.
- **ABAC** evaluates record attributes, relationship, status, and purpose.
- **Scope controls** restrict access to society, building, floor, unit, department, or assignment.
- **Resource ownership** protects a person's own household, complaint, booking, or ledger.
- **Time-bound grants** support temporary staff, vendors, and technical support.

Frontend visibility improves usability but never grants access. Every API, WebSocket subscription, file download, export, admin action, and background task enforces authorization server-side.

## 7. Notifications and communication

The notification domain will create one durable notification record and fan it out to selected channels:

- In-app notifications through the API and WebSocket gateways.
- Standards-based web push through service-worker subscriptions.
- Transactional email through a replaceable provider.
- SMS or WhatsApp only for explicitly approved high-value workflows after provider, consent, template, cost, and retention requirements are decided.

Delivery attempts, provider references, status, retry count, expiry, and failure reasons are recorded. Notification preference and emergency override rules require explicit product requirements.

## 8. Development and repository tooling

### Repository layout

The recommended dedicated repository layout is:

```text
SocSync/
├── frontend/                Next.js application
├── backend/                 NestJS API and worker applications
├── docs/                    Product and engineering documentation
├── infrastructure/          Terraform and deployment configuration
├── scripts/                 Narrow project automation
├── tests/                   Cross-system and end-to-end tests where applicable
├── PROJECT_CONTINUITY_LOG.md
└── README.md
```

The project needs its own Git repository before source implementation begins. The current broader `D:\` repository is not a suitable long-term project boundary.

### Dependency management

- `pnpm` manages and locks frontend dependencies.
- One `pnpm` workspace manages and locks frontend, backend, workers, and shared TypeScript packages.
- Runtime versions are pinned in repository configuration and container images.
- Lock files are committed.
- Automated dependency updates create reviewable pull requests.
- Production images use exact digests where practical.
- Upgrades are applied first in development and staging with regression and migration checks.

### Code quality

Frontend and backend checks use TypeScript strict mode, oxlint or ESLint according to verified plugin compatibility, Prettier, NestJS checks, and framework-specific build checks.

Pre-commit hooks provide fast local feedback. CI remains authoritative because local hooks can be skipped.

### Local development

Developers run Next.js and NestJS with local hot reload. Docker Compose provides PostgreSQL, Valkey, an S3-compatible local object store, and optional email capture. Local configuration uses non-production secrets and synthetic data.

Windows development is supported. Linux containers provide production parity and avoid relying on Windows-native Valkey or PostgreSQL behavior.

## 9. Testing stack

| Test layer | Tools | Purpose |
|---|---|---|
| Backend unit and integration | Vitest, NestJS testing utilities, Supertest and Testcontainers | Domain rules, services, jobs, database behavior and APIs |
| Frontend unit and component | Vitest, React Testing Library | Components, forms and interaction rules |
| End-to-end | Playwright | Real browser workflows across frontend and API |
| Accessibility | axe-core plus manual keyboard and screen-reader checks | WCAG regressions and human usability |
| API contract | OpenAPI validation and schema-diff checks | Prevent unintended contract drift |
| Permission and tenant isolation | Parameterized security tests | Cross-role, cross-scope and cross-society denial |
| Performance | k6 | API, workflow, concurrency and latency targets |
| Dynamic security | OWASP ZAP in a controlled test environment | Common web vulnerability detection |
| Dependency and image scanning | ecosystem audits, Trivy and GitHub security features | Known vulnerable dependencies and containers |
| Recovery | Automated backup-restore exercises | Confirm recovery procedures actually work |

Financial posting, payment callbacks, booking allocation, complaint submission, and background retries need concurrency and idempotency tests. Permission tests are first-class product tests rather than a small security add-on.

## 10. CI/CD and environments

GitHub Actions is the recommended automation platform if the source repository is hosted on GitHub.

The pipeline should perform:

1. Formatting, linting, type checking, and secret scanning.
2. Backend, frontend, and contract tests.
3. Permission and tenant-isolation test suites.
4. Production builds and container-image creation.
5. Dependency, image, and static security scans.
6. Deployment to staging.
7. Database migration checks and staging smoke tests.
8. An explicit production approval gate.
9. Controlled migration and production deployment.
10. Post-deployment health checks and release monitoring.

Environments are local, test, staging, and production. Each uses separate credentials, databases, caches, buckets, encryption keys, domains, and notification settings. Production data is never copied into development as raw personal data.

Deployments should use backward-compatible database migrations and rolling releases. Changes that cannot be rolled back safely require a written migration and recovery plan.

## 11. Recommended production infrastructure

The leading deployment recommendation is AWS in the Mumbai region, `ap-south-1`, subject to budget, legal, procurement, and data-location review.

| Need | Recommended AWS service |
|---|---|
| DNS | Route 53 |
| CDN and edge caching | CloudFront |
| Web application firewall | AWS WAF |
| TLS certificates | ACM |
| Traffic routing | Application Load Balancer |
| Web, API and workers | ECS Fargate containers |
| Relational database | RDS for PostgreSQL, Multi-AZ when production criticality requires it |
| Cache and broker | ElastiCache for Valkey |
| Private files | S3 with versioning and server-side encryption |
| Email | SES, pending deliverability and product review |
| Secrets | Secrets Manager |
| Encryption keys | KMS |
| Logs and base metrics | CloudWatch |
| Security audit events | CloudTrail and configured service logs |
| Container images | ECR |

The Next.js web process and NestJS services will run as containers in the same region. This avoids a split deployment where browser authentication, cross-origin policies, data paths, and incident ownership span unrelated platforms.

Terraform will define networks, services, databases, storage, IAM, monitoring, and environment configuration. Kubernetes is not planned for the initial product because ECS provides the required container scaling with less operational overhead.

Production sizing and cost cannot be selected responsibly until expected societies, active users, peak concurrency, attachment volume, retention, notification volume, availability target, RPO, and RTO are known. Those inputs belong in planning and non-functional requirements.

## 12. Observability and operations

Applications emit structured JSON logs with correlation IDs, tenant-safe identifiers, event names, durations, and outcomes. Passwords, tokens, private attachments, financial details, and unnecessary personal data must never enter logs.

OpenTelemetry provides portable traces and metrics. Initial dashboards should include request rates, latency, error rates, queue depth, failed tasks, WebSocket connections, database saturation, cache health, file-processing failures, notification delivery, and authentication anomalies.

Alerts need an owner, severity, actionable threshold, and runbook. Audit records for business accountability remain in the application database or an approved immutable audit store and are distinct from short-lived diagnostic logs.

Backup design includes encrypted automated PostgreSQL backups with point-in-time recovery, S3 versioning and lifecycle rules, infrastructure definitions, restoration drills, and documented RPO/RTO. The backup region and retention duration remain planning decisions because they affect data location, risk, and cost.

## 13. Security baseline

The engineering verification baseline should use OWASP ASVS 5.0 at a level selected during threat modeling. Required practices include:

- TLS for all external and service connections.
- Least-privilege IAM and database accounts.
- Tenant and object-level authorization checks.
- Secure cookie and CSRF configuration.
- Content Security Policy and other browser security headers.
- Input validation, output encoding, and safe file handling.
- Rate limiting and abuse controls.
- Secret rotation and no secrets in source control.
- Dependency and container patching.
- Immutable or tamper-evident histories for critical actions.
- Security review of exports, logs, support access, and administrative tools.
- Threat modeling before high-risk modules such as finance, visitor security, payments, and identity verification.

Technical controls will support privacy and applicable Indian data-protection requirements. Legal roles, notices, consent, retention, children's data, breach processes, and cross-border or vendor obligations require separate current legal review and cannot be established by framework choice alone.

## 14. Explicitly deferred technologies

These are excluded from the initial baseline until a measured need appears:

- Microservices and service mesh.
- Kubernetes.
- Kafka or another event-streaming platform.
- GraphQL.
- Elasticsearch or OpenSearch.
- Native Android and iOS applications.
- AI as a runtime dependency.
- A platform-owned payment wallet.
- Blockchain.
- An unrestricted resident chat platform.
- A public real-estate marketplace.

Future payment gateways, electricity providers, gas providers, SMS, WhatsApp, identity verification, accounting exports, and access-control hardware will use adapter interfaces. No provider is selected by this document.

## 15. Why the main alternatives were not selected

| Alternative | Reason the baseline favors the selected option |
|---|---|
| Django | Rejected by the product owner. The revised baseline uses NestJS and TypeScript. |
| Java with Spring Boot | A strong enterprise alternative, but it introduces a second application language and generally heavier development and runtime requirements for the initial team. It remains viable if team expertise or enterprise integration requirements favor Java. |
| Single Next.js full-stack application | SocSync has complex permissions, finance, audits, workers, scheduled processes, and administrative workflows that benefit from a dedicated backend and relational domain layer. |
| MongoDB as the primary store | Society, occupancy, permissions, bookings, ledgers, and audit relationships need constraints and multi-record transactions. PostgreSQL maps more naturally to those requirements. |
| PostgreSQL 19 | It was released on 2026-11-19. PostgreSQL 18 has a longer production history while still receiving support through 2030. |
| Redis 8 | Valkey provides the needed protocol and data structures under a straightforward BSD license. Compatibility will be proven before production use. |
| RabbitMQ as the initial job broker | It provides excellent queue semantics, but BullMQ integrates directly with NestJS and Valkey is already required for caching and live-update fan-out. RabbitMQ should be reconsidered if task volume, routing, durability, or operational isolation demands it. |
| Vercel for the frontend plus a separate backend cloud | A single AWS region simplifies same-origin authentication, networking, operations, data paths, and incident response. |
| Flutter or React Native first | A responsive PWA reaches desktop and mobile users through one product while requirements are still evolving. |

## 16. Known trade-offs and early validation work

- A single application language reduces context switching, but frontend and backend code still have different runtime, security, and architectural responsibilities.
- Next.js and NestJS remain separate applications with a contract boundary, so OpenAPI generation and contract tests are mandatory.
- A shared-schema tenancy model is cost-efficient, but every data path must be tenant-aware and isolation testing must be exhaustive.
- Valkey is used through Redis-compatible clients. BullMQ and WebSocket-adapter compatibility must be integration-tested before the choice becomes operationally binding.
- WebSockets improve responsiveness but add connection lifecycle and scaling work. Only workflows needing live delivery should use them.
- BullMQ jobs may be retried or delivered more than once around failures, so durable job handlers must be idempotent.
- A PWA provides broad reach, but installation and push behavior vary by browser and operating system.
- AWS reduces infrastructure assembly work but introduces provider-specific services and ongoing cost. Terraform, standard containers, PostgreSQL, OpenTelemetry, and S3-compatible interfaces reduce avoidable lock-in.

The first technical spike should prove the complete vertical path: secure session login, tenant-scoped NestJS request, PostgreSQL query through Drizzle, BullMQ job through Valkey, WebSocket event across multiple API instances, frontend update, private file upload, audit record, and automated cross-tenant denial test.

## 17. Version and upgrade policy

- Pin runtime major and minor versions and lock every application dependency.
- Use the latest security-supported patch within an approved release line.
- Review security advisories continuously.
- Apply urgent security updates through an expedited, tested path.
- Review ordinary dependency updates on a scheduled cadence.
- Upgrade major frameworks only after compatibility, migration, rollback, performance, and security checks.
- Maintain staging parity with production.
- Record every upgrade and its reason in `PROJECT_CONTINUITY_LOG.md`.

The version table is a dated plan, not a permanent freeze. Security support and compatibility take precedence over preserving an old number.

## 18. Decisions still required before implementation

The following inputs can materially change parts of the stack and remain open:

1. Expected society count, units per society, active users, and peak concurrency.
2. Development team size, skills, budget, and delivery timeline.
3. Availability, RPO, RTO, retention, and disaster-recovery targets.
4. Required browser and device support.
5. Required Indian languages and localization scope.
6. Hosting budget and whether AWS procurement is acceptable.
7. Data-location, backup-location, and third-party-processing requirements.
8. Email, SMS, WhatsApp, payment, utility, and identity-verification providers.
9. Authentication requirements for residents without email or smartphones.
10. Whether society administrators need a customizable role builder in the first release.

These decisions should be resolved during planning and requirements engineering. They should not be guessed during implementation.

## 19. Authoritative references used for this baseline

- [Next.js support policy](https://nextjs.org/support-policy)
- [Next.js installation and runtime requirements](https://nextjs.org/docs/app/getting-started/installation)
- [React versions](https://react.dev/versions)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS documentation](https://tailwindcss.com/)
- [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
- [pnpm installation and compatibility](https://pnpm.io/installation)
- [NestJS version compatibility](https://docs.nestjs.com/faq/versions)
- [NestJS 12 migration and runtime requirements](https://docs.nestjs.com/migration-guide)
- [NestJS database integrations](https://docs.nestjs.com/techniques/database)
- [NestJS WebSocket gateways](https://docs.nestjs.com/websockets/gateways)
- [NestJS queue integration](https://docs.nestjs.com/techniques/queues)
- [BullMQ and Valkey compatibility](https://docs.bullmq.io/guide/introduction)
- [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/)
- [Valkey release and support policy](https://valkey.io/topics/releases/)
- [Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Progressive Web Apps](https://web.dev/learn/pwa/progressive-web-apps)
- [AWS Regions](https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-regions.html)
- [Amazon ElastiCache engine versions](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/engine-versions.html)
- [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/)
- [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)

