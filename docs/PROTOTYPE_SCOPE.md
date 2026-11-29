# SocSync Prototype and Release Boundaries

**Status:** Backend source and role-aware Next.js frontend implemented; workflows are not database or browser integration-verified.
**Planning date:** 2026-11-28
**Implementation status:** Backend P1-P10 source slices and a role-aware portal for seeded manager, owner, tenant, security guard, treasurer and maintenance manager accounts are implemented. PostgreSQL/Valkey integration is unverified.

## Summary

SocSync is planned as a multi-tenant SaaS for Indian residential societies. Each society has independent configuration and records. Society managers control local operational settings, and residents and staff receive access through roles and permissions enforced by the backend.

The proposed functional prototype demonstrates a small set of workflows using synthetic data: area-targeted notices, household member addition, complaints with identity visibility choices, basic work orders, and manager-configurable aggregate maintenance visibility. It is for workflow learning and does not represent a production service. The MVP is a later, pilotable product boundary that remains subject to user validation, permissions and operational planning.

## Feature status

| Category | Status |
|---|---|
| Implemented | Backend source slices and browser UI for login/session, role navigation, society structure, household members, announcements, complaint lifecycle, work orders, finance visibility/ledger entry, visitor pass create/verify/revoke/exit, amenity policies/bookings, notifications and profile view. Data reads and mutations use the backend; live persistence has not been verified. |
| Requires simplified demonstration | Seeded authenticated workflows need PostgreSQL/Valkey. Visitor codes are manually entered; camera QR rendering/scanning and visit/pass history feeds are absent. Staff assignment uses a membership UUID because there is no staff directory endpoint. The frontend has not had a browser workflow review. |
| Future | Roadmap modules, real external integrations, and operational expansion listed below. |
| Explicitly excluded from prototype | Real resident data, real money movement, live utility calls, external visitor hardware, production deployment claims, and compliance/security certification claims. |

## Product and release boundaries

### Functional prototype (source implemented; integration verification pending)

**Purpose:** Demonstrate and learn from a coherent cross-role workflow using synthetic data. It is not an MVP, live pilot service, or production release. Authentication and operational shortcuts, if any, must be labeled as prototype shortcuts.

**Proposed actors:** Synthetic society manager, resident/owner, and security operator. Additional roles are represented only if needed to demonstrate a selected workflow.

**Proposed capabilities:**

- Display synthetic societies, towers, floors, units and demo roles. Seed at least two societies for cross-tenant isolation verification.
- Publish a notice to the whole society, selected tower(s), or selected floor(s), preview the audience, and show notices to the applicable synthetic residents.
- Add a synthetic household/family member through an authorized workflow, without per-member privacy preference controls.
- Submit and process a complaint. For public/area-visible complaints, let the submitter choose whether residents see their identity; the authorized manager can always see who submitted it.
- Create a basic work order linked to a complaint or planned work and show an update to its selected synthetic audience.
- Display synthetic overall and tower-level maintenance collection totals. Let the manager set visibility to overall, by tower, both, or hidden. Hidden state shows a manager-disabled message and optional reason. Individual payment details remain private from other residents.
- Create a time-bound synthetic visitor pass, simulate QR scanning, validate pass state on the backend, revoke/expire passes, protect against duplicate one-time use, expose relevant owner/tenant contacts to an authorized guard after successful verification, and record entry/exit. No gate hardware is connected.
- Show amenity policy: unrestricted sports facilities are open during normal hours without booking; demonstrate a separate reservation-based amenity such as a synthetic party hall. No real fee or payment is processed.
- Provide compact manager, resident, and security screens with responsive layout and basic loading, empty, success, validation-error and service-error states.
- Use backend role and society-scope checks. PostgreSQL stores durable records. Any prototype role selector is clearly not production authentication.
- Verify principal workflows, including cross-tenant denial, and report only tests actually run.

**Not implied:** Visitor QR hardware or live gate operations, actual entry control, offline pass verification, payment, production-quality identity verification, complete role builder, full accounting, notifications through paid providers, or service availability commitments.

### MVP working hypothesis (not approved)

A pilotable first release could prioritize:

1. Society, tower, floor, unit and household setup, with authorized family-member addition.
2. Identity and account lifecycle sufficient for a limited pilot, plus a defined role/action/scope permission matrix.
3. Manager notices targeted to society, tower(s), or floor(s).
4. Complaint intake and status handling with resident identity display choice and manager identity access.
5. Basic work-order assignment and progress history.
6. Configurable aggregate maintenance visibility: overall, tower-by-tower, both, or hidden with a disabled notice and optional reason; no resident access to another household's individual ledger.
7. Operational audit history, tenant isolation, data lifecycle, backup/recovery, support, and monitoring appropriate to the pilot.
8. Visitor verification only if the QR workflow, owner/tenant contact exposure, fallback, retention, and operating responsibilities are specified and supportable.

This hypothesis does not commit all listed workflows to MVP. Discovery must determine priority, feasibility, role safety, and pilot capacity. Real payment collection and utility integrations remain future integrations. Full accounting, parking, rental marketplace, events, documents, broad messaging, and every module are not assumed to be first release scope.

## User categories and tenant boundary

Proposed categories include platform administrator and platform support/operations; society manager/administrator, committee member, finance user, security supervisor/guard, maintenance staff, owner, tenant, household/family member, and later approved vendors/contractors. Visitors and delivery/service workers may participate as external workflow subjects without accounts. This is not a final permission matrix; a user can hold multiple permitted roles.

Society managers administer only their society's operations and records. They cannot access other society tenants or platform-wide controls. Platform operators run tenant provisioning, technical service operations, plans and support. Any human support access to tenant records requires a narrowly scoped, justified, time-limited and auditable process; its detailed policy remains open. The platform must not become a society's routine manager.

## Long-term roadmap (proposed sequence; no dated commitment)

1. Validate customer problems, priority roles, pilot plan, success measures and commercial assumptions.
2. Define detailed requirements, permissions, workflows, data lifecycle, architecture and acceptance criteria for selected scope.
3. Build a synthetic-data functional prototype and review it with representative users.
4. Deliver an approved, operationally supported pilot MVP and use evidence to refine it.
5. Expand into selected society modules such as parking, events, documents, vendor coordination and broader amenity operations when justified by user needs and capacity.
6. Evaluate payment, utility and communication integrations after costs, provider dependencies, customer demand and security/operational requirements are understood. Consider AI only for a defined, verified operational problem; it is not required initially.

## Success measures proposed for pilot planning

No actual users, baseline, or pilot results are available. Candidate initial hypotheses to ratify before testing:

| Measure | Candidate threshold | Measurement notes |
|---|---|---|
| Core task usability | At least 80% of representative participants complete each selected task without facilitator help. | Track by role and task; define participant count and task script before sessions. |
| Notice audience correctness | 100% intended access and zero out-of-scope access in defined test cases. | Verify both behavior and backend authorization. |
| Complaint identity behavior | Manager sees submitter in every case; resident disclosure matches submitter choice in every acceptance case. | Cover private/public and role combinations. |
| Tenant isolation | Zero cross-tenant reads or writes in the negative test suite. | Automated test scope must be documented. |
| Workflow completion | At least 80% of pilot participants who begin a selected workflow complete it, reported separately by role/workflow. | Define event denominator, exclusions and privacy-safe collection. |
| Operational value | Manager and operations users identify whether a named coordination step became easier or faster, using baseline and follow-up examples. | Do not claim measured time savings without comparable observations. |

These are proposed starting thresholds, not contractual goals or verified outcomes. Reliability and support thresholds require workload, staffing and pilot planning.

## Proposed SaaS business-model hypothesis

Consider a recurring society subscription, with a future plan structure based on a clear unit-count band, included capabilities, or a combination. Validate willingness-to-pay, onboarding/support effort, infrastructure costs, purchasing expectations, and finance/tax treatment before publishing prices. Alternatives to research include flat per-society subscription and feature tiers. No pricing or revenue assumptions are approved. Per-transaction fees are not selected. Advertising or selling residents' personal information is outside the product direction.

## Future features

- Production authentication hardening, MFA, account recovery, invitation delivery and identity verification.
- Full permission builder; ownership, tenancy and move lifecycle; household lifecycle and verification.
- Complete complaints (SLA, escalation, moderation, attachment, feedback) and work management (contractors, recurring tasks, invoices, verification).
- Full maintenance billing/accounting, reconciliation, approvals, reporting and correction workflows.
- Visitor QR passes connected to real gates, offline procedures and any external hardware integration.
- Amenity schedules, capacity management, restricted/off-hours booking, fees, cancellation and refunds.
- Parking, rental, documents, events, contributions, surveys, polls and governance workflows.
- Paid email/SMS/WhatsApp or push delivery, payment gateways, refunds, receipts and reconciliation.
- Electricity bills, gas recharge and other utility integrations.
- Native mobile apps, advanced analytics, optional AI, enterprise configurations and multi-region operations.
- Production observability, service objectives, disaster recovery and independent security assessment.

These are possibilities, not commitments or a fixed order.

## Explicit prototype exclusions

- Real society or resident data, real personal contact details, or live financial records.
- Real money movement, payment credentials, bank credentials, UPI PINs or payment gateway calls.
- Live electricity, gas or other utility provider connections.
- Paid messaging-provider integrations or connection to actual gates, cameras, QR appliances, access-control systems or emergency services.
- Legal compliance certification, legal advice, production security certification, or production availability claims.
- Public rental marketplace, unrestricted resident chat, AI decision-making, or separate microservices.

## Assumptions requiring validation

- English (`en-IN`) is sufficient for the first demonstration; language needs must be checked with actual users.
- Local Docker Compose services are acceptable for development.
- A single synthetic demo tenant is sufficient for the guided presentation, while at least two synthetic tenants are needed for isolation tests.
- Seeded identities or a role selector may be used only as a labeled prototype shortcut; never represent them as production authentication.
- Payment and utility sections are absent or clearly identified as future capabilities.
- The existing confirmed module rules remain authoritative while detailed acceptance criteria are developed.
- Subscription pricing, target society profile, pilot customer, team, schedule, budget, operating scale, support and availability remain unresolved.

## Work sequence to a functional prototype

1. Resolve the repository-boundary blocker in `docs/PROJECT_STATE.md` before implementation.
2. Validate and approve a bounded prototype/MVP plan and its learning objectives.
3. Scaffold the confirmed stack and lock dependencies through package-manager resolution.
4. Establish local database, Valkey, and private S3-compatible development infrastructure as needed by the approved flows.
5. Build society and demo identity foundations with server-side tenant/role checks.
6. Implement only approved prototype workflows using synthetic data.
7. Add relevant authorization, API, persistence, and browser checks.
8. Complete PostgreSQL/Valkey-backed integration and product UI verification; update project state, phase records, README and continuity log to distinguish verified behavior from source-only implementation.

