# Functional Requirements

**Version:** 0.1 planning baseline  
**Status:** Prototype-ready for the scoped workflows below; non-MVP requirements remain capability-level until reviewed.  
**Authority:** Product-owner instructions, `docs/MODULE_REQUIREMENTS.md`, and the Phase 1 planning baseline.  
**Priority key:** `P0` = required for the proposed functional prototype; `P1` = candidate pilot/MVP; `Later` = non-MVP; `TBD` = policy needs an explicit decision.

## 1. Scope and conventions

The prototype uses synthetic records and a modular-monolith implementation. PostgreSQL is the durable source of truth. All tenant-bound records carry a society context and all API authorization is enforced server-side. Requirements marked P0 define observable behavior; P1 and Later entries preserve the wider 15-module product without implying inclusion in the prototype. `TBD` is not permission to guess: use a documented prototype assumption only where needed and keep the production rule open.

## 2. Cross-module platform requirements

| ID | Priority | Requirement |
|---|---|---|
| FR-PLT-001 | P0 | The system shall maintain separate tenant records and configuration for each society and shall derive tenant scope from the authenticated/demo principal, never trust a client-supplied society ID alone. |
| FR-PLT-002 | P0 | The system shall deny access by default unless the principal has an active role, action permission, resource scope, and society scope for the requested operation. |
| FR-PLT-003 | P0 | The system shall preserve a traceable history for privileged changes and state transitions, including actor, time, resource, action, and relevant before/after values without copying unnecessary personal data. |
| FR-PLT-004 | P0 | The prototype shall use only invented synthetic people, units, contacts, financial figures, and visitor records. |
| FR-PLT-005 | P0 | The system shall return non-enumerating authorization/not-found behavior for resources outside the caller's scope; it shall not reveal another tenant's existence. Exact HTTP response mapping is an implementation decision documented by the API specification. |
| FR-PLT-006 | P0 | Retried create or transition requests carrying the same idempotency key shall not create duplicate durable records. |
| FR-PLT-007 | P0 | The UI shall identify features that are demonstrations or disabled future integrations and shall not imply real payment, utility, notification-provider, or gate-hardware capability. |
| FR-PLT-008 | P1 | The platform shall support society-specific local configuration without allowing a society manager to change platform-wide controls or another society's configuration. |

## 3. Module requirements

### Module 1 - Society structure and configuration

| ID | Priority | Requirement |
|---|---|---|
| FR-M01-001 | P0 | The system shall represent a society, towers, floors explicitly associated with one tower, units associated with one floor, common areas, and household/occupancy references. |
| FR-M01-002 | P0 | An authorized manager shall create and publish an announcement to the entire society, one selected tower, multiple selected towers, one selected floor, or multiple selected floors. |
| FR-M01-003 | P0 | Every selected floor audience shall include its tower association; ambiguous or orphaned floor selections shall be rejected. |
| FR-M01-004 | P0 | Before publication, the manager shall see the selected geographic audience and a preview/count of eligible active residents. Unit-specific targeting shall not be offered. |
| FR-M01-005 | P0 | The system shall resolve audience membership using active unit and occupancy relationships at publication time, store the publication scope and a traceable audience snapshot/reference, and preserve corrections/cancellations as history. |
| FR-M01-006 | P0 | Residents shall retrieve only announcements authorized for their active society and location scope, subject to publication visibility settings. |
| FR-M01-007 | P1 | Managers shall configure society structure, contact details, time zone, common areas, facilities, operating rules, module settings, and operating contacts within their tenant. |
| FR-M01-008 | TBD | Rules for scheduled notices, expiration, archive visibility beyond the target audience, correction propagation, and inactive occupant delivery require final product policy. |

### Module 2 - Resident, ownership and household management

| ID | Priority | Requirement |
|---|---|---|
| FR-M02-001 | P0 | The system shall store person, property ownership, tenancy, occupancy period, account access, and household membership as distinguishable relationships. |
| FR-M02-002 | P0 | An authorized household user shall be able to add a family member to their own authorized household. The system shall not present or store the previously rejected optional family-member privacy preference. |
| FR-M02-003 | P0 | Adding a family member shall not create or modify an ownership, tenancy, or occupancy relationship unless a separate authorized workflow does so. |
| FR-M02-004 | P0 | Residents shall see only household/member information within their authorized household scope; backend access checks shall apply even when the UI hides links. |
| FR-M02-005 | P1 | The system shall support an owner who is resident or non-resident, an active tenant, family members of either, and historical occupancy without overwriting ownership history. |
| FR-M02-006 | TBD | Authority beyond the household owner/authorized user to add members, identity verification, invitations, edits, removal, deactivation, minors, and account activation remain unresolved and shall not be invented as product policy. Prototype changes are add-only synthetic records unless a test fixture reset is used. |

### Module 3 - Complaints and grievance management

| ID | Priority | Requirement |
|---|---|---|
| FR-M03-001 | P0 | A resident shall submit a complaint with title, description, category, location, visibility, and optional evidence supported by the prototype. |
| FR-M03-002 | P0 | Complaint visibility shall support private and society-visible modes in the prototype. The broader product may support area-visible scope where selected and specified. |
| FR-M03-003 | P0 | For a society-visible complaint, the submitter shall choose whether other residents see their approved identity representation; the choice shall be confirmed before submission. |
| FR-M03-004 | P0 | Authorized society management shall always be able to identify the complainant regardless of resident-facing anonymity. Other residents and vendors shall not receive identity through API, notifications, exports, or metadata when hidden. |
| FR-M03-005 | P0 | An authorized manager shall assign a complaint, change it through allowed statuses, add audience-appropriate comments, record resolution information, and reopen an eligible resolved complaint. Each transition shall have actor, timestamp, and history. |
| FR-M03-006 | P0 | A resident shall provide feedback for an eligible resolved complaint; whether the feedback reopens or closes the case shall be represented as a separate action. |
| FR-M03-007 | P0 | The system shall keep resident-visible comments distinct from management-only notes and enforce audience access on reads and writes. |
| FR-M03-008 | P1 | Managers shall configure categories, priority, assignment rules, escalation, SLA, duplicate linkage, rejection/cancellation reasons, attachment policy, and feedback windows after those rules are approved. |
| FR-M03-009 | TBD | Complaint status names, who may reopen, reopening window, whether a complaint becomes private after public resolution, and whether commenters can identify submitters need decision. Prototype default state flow is specified in `BUSINESS_RULES.md`. |

### Module 4 - Maintenance and work orders

| ID | Priority | Requirement |
|---|---|---|
| FR-M04-001 | P0 | A manager shall create a basic work order as planned work or link it to an authorized complaint. |
| FR-M04-002 | P0 | A work order shall record title, description, affected tower/floor or common area, status, responsible internal personnel, progress update, and completion information. |
| FR-M04-003 | P0 | A manager shall assign responsible personnel and publish an update to an explicit allowed audience; residents outside that audience shall not see it. |
| FR-M04-004 | P0 | The system shall retain status/progress history and link complaint references without copying confidential complaint content into a public work update. |
| FR-M04-005 | P1 | The system shall support scheduled, preventive, corrective, and emergency work, vendors, expected completion, attachments, rescheduling, on-hold, cancellation, costs, verification, and completion evidence. |
| FR-M04-006 | TBD | Final statuses, approval authority, required reasons, assignment rules, resident notification events, vendor visibility, and cost authorization remain open. Prototype uses the minimal state flow in `BUSINESS_RULES.md`. |

### Module 5 - Maintenance billing and financial transparency

| ID | Priority | Requirement |
|---|---|---|
| FR-M05-001 | P0 | The prototype shall display clearly labeled synthetic assessed, collected, outstanding, expense, and fund-balance measures as distinct concepts; it shall not infer fund balance by subtracting unlike or unreconciled figures. |
| FR-M05-002 | P0 | A resident shall not retrieve any other resident/unit's individual maintenance ledger. Authorized finance staff may access records only within delegated society/resource scope. |
| FR-M05-003 | P0 | An authorized manager shall configure collection-summary visibility as overall, tower-wise, both, or hidden. |
| FR-M05-004 | P0 | An authorized manager shall independently configure whether society-fund information is visible to residents. |
| FR-M05-005 | P0 | When either summary is hidden, its resident-facing section shall show a neutral message that management disabled visibility; an optional manager-provided reason may accompany it. A reason shall never be required. |
| FR-M05-006 | P0 | When visible, aggregate figures shall be computed from synthetic ledger/summary source data, display reporting period and calculation/reconciliation status, and contain no unit-level identifying data. |
| FR-M05-007 | P0 | Changes to financial visibility shall be auditable and shall not alter underlying ledger values. |
| FR-M05-008 | P1 | The finance module shall support individual charges, payments, receipts, late fees, adjustments, refunds, expenses, vendor payments, budgets, and traceable corrections. |
| FR-M05-009 | TBD | Definitions and accounting basis for assessed, collected, outstanding, expenses and actual fund balance; reporting periods; reconciliation; rounding; approval; expense publication; and finance-role delegation require finance/product review. |

### Module 6 - Parking management (non-MVP)

| ID | Priority | Requirement |
|---|---|---|
| FR-M06-001 | Later | The system may maintain parking inventory, type (owned/common/guest/temporary), availability, and status per society. |
| FR-M06-002 | Later | Authorized roles may register vehicles and allocate slots according to configured society rules and approved limits. |
| FR-M06-003 | Later | The system may record guest/temporary permissions, disputes, violations, renewal and allocation history. |
| FR-M06-004 | TBD | Slot ownership evidence, multiple-vehicle limits, waiting lists, violation process, fees, and security data exposure are unresolved. |

### Module 7 - Visitor and security management

| ID | Priority | Requirement |
|---|---|---|
| FR-M07-001 | P0 | An authorized resident/manager shall create a time-bound visitor pass for an authorized destination, with an opaque unguessable server-verifiable token and valid-from/valid-until limits. |
| FR-M07-002 | P0 | An authorized guard shall submit a scanned/simulated QR token to the backend; the backend shall validate token authenticity, society, destination, time window, active/revoked/used state, allowed entries, and applicable pass rule. |
| FR-M07-003 | P0 | The system shall return distinct operational outcomes for valid, expired, revoked, invalid, wrong-society, already-used, and not-yet-valid passes without leaking unrelated records. |
| FR-M07-004 | P0 | A valid verification shall expose relevant owner and tenant names/contact numbers to authorized security personnel for that verification context only. Contact data shall not be embedded in the QR payload. |
| FR-M07-005 | P0 | Passes may be revoked by an authorized creator/manager before expiry; confirmed entry consumes a one-time pass atomically and duplicate scans/entry submissions shall not create a second entry. |
| FR-M07-006 | P0 | Security personnel shall record entry, denial, and exit with actor, gate/context, pass, and timestamp. A scan alone shall not record admission; guard confirmation is required. |
| FR-M07-007 | P0 | Prototype QR scanning may use a camera-less token input/simulated scan control and must be labeled as simulation. |
| FR-M07-008 | P1 | Residents shall create/view/revoke passes and view authorized household visit history; unexpected-visitor approval, delivery handling, emergency instructions, and offline fallback require defined workflows. |
| FR-M07-009 | TBD | Visitor identity fields, reusable pass policy, entry exceptions, gate assignment, offline verification, data retention, guard contact-view logging, and resident notifications remain open. Prototype uses one-time synthetic passes unless configured otherwise. |

### Module 8 - Amenity and facility access

| ID | Priority | Requirement |
|---|---|---|
| FR-M08-001 | P0 | The system shall support configurable amenity records, including badminton, basketball, gym, indoor games, sports ground, party hall, guest room, and other society-defined amenities. |
| FR-M08-002 | P0 | Unrestricted sports amenities during configured normal opening hours shall be shown as open access and shall not require or permit a reservation that blocks ordinary use. |
| FR-M08-003 | P0 | If no time restriction is configured for a sports amenity, the system shall not introduce a booking requirement. |
| FR-M08-004 | P0 | A society may configure restricted hours and optional off-hours booking windows, capacity/exclusivity, eligibility, approval, and fee. A required fee shall prevent final confirmation until the approved payment-state rule is satisfied; real payment integration is excluded from the prototype. |
| FR-M08-005 | P0 | Reservation-based amenities such as party halls or guest rooms may use ordinary slot booking. The prototype may demonstrate one synthetic reservation amenity. |
| FR-M08-006 | P0 | Management shall always be able to identify the booker. Resident-facing booking identity shall obey manager policy and the booker's permitted choice. |
| FR-M08-007 | P0 | The system shall prevent conflicting exclusive reservations atomically and shall not silently invalidate existing confirmed reservations when policy changes. |
| FR-M08-008 | P1 | The product shall support cancellation/refund policy, guest rules, reminders, facility instructions, capacity and approval workflows once specified. |
| FR-M08-009 | TBD | Normal-hours definition, eligibility, capacity for open-use activities, booking fee collection, cancellation/refund, and policy-change handling require society configuration and product decisions. |

### Module 9 - Rental and occupancy management (non-MVP)

| ID | Priority | Requirement |
|---|---|---|
| FR-M09-001 | Later | An authorized owner may mark an owned unit available for rent to an approved audience without changing the ownership record. |
| FR-M09-002 | Later | The system may support an interest request and a manager-controlled tenant onboarding/occupancy workflow. |
| FR-M09-003 | Later | Tenant access shall be limited to an authorized occupancy period and shall expire or be revoked when that occupancy ends. |
| FR-M09-004 | Later | The system may retain occupancy history with restricted access and document verification status. |
| FR-M09-005 | TBD | Public marketplace scope, document types, verification standards, deposits, brokerage, and legal-document workflow are unresolved. |

### Module 10 - Messaging, announcements and notifications

| ID | Priority | Requirement |
|---|---|---|
| FR-M10-001 | P0 | Prototype announcement content and location targeting shall use Module 1's audience and authorization rules; Module 10 shall not introduce a second, conflicting targeting model. |
| FR-M10-002 | P0 | The system shall show in-app publication and delivery state for prototype notices; it shall not claim external push/email/SMS/WhatsApp delivery. |
| FR-M10-003 | P1 | The system shall support structured communication linked to notices, complaints, work, emergencies, events, and operational modules. |
| FR-M10-004 | P1 | Each notification shall record recipient scope, channel, status, timestamps and retry outcome; provider messages shall be idempotent where supported. |
| FR-M10-005 | Later | Web push, email, SMS, WhatsApp, emergency provider delivery and private manager-resident messaging may be added behind configured channels. Unrestricted person-to-person chat is excluded absent approval. |
| FR-M10-006 | TBD | Notification preference, urgency, delivery retries, throttling, quiet hours, external providers, and archive visibility need decisions. |

### Module 11 - Events and community engagement (non-MVP)

| ID | Priority | Requirement |
|---|---|---|
| FR-M11-001 | Later | An authorized organizer may create an event with schedule, location, audience, capacity, registration and cancellation rules. |
| FR-M11-002 | Later | Residents may register, cancel, volunteer, and receive configured reminders for eligible events. |
| FR-M11-003 | Later | Optional contributions shall be labeled voluntary and remain distinct from mandatory maintenance charges. |
| FR-M11-004 | TBD | Organizer authority, guest participation, contribution collection, cancellation, waitlist and event feedback rules need specification. |

### Module 12 - Documents and society records (non-MVP)

| ID | Priority | Requirement |
|---|---|---|
| FR-M12-001 | Later | Authorized users may upload society records with category, classification, audience, publisher, effective date and publication status. |
| FR-M12-002 | Later | The system shall keep document version history and shall not make a file resident-visible merely because it was uploaded. |
| FR-M12-003 | Later | Files shall use private object storage and controlled, expiring access; application authorization shall be checked before issuing access. |
| FR-M12-004 | TBD | Accepted file types/size, malware scanning, retention, version replacement, deletion, export and legal hold need specification. |

### Module 13 - Utility services (future integration; excluded)

| ID | Priority | Requirement |
|---|---|---|
| FR-M13-001 | Later | Utility capability shall be disabled by default and collect no provider credentials while disabled. |
| FR-M13-002 | Later | Provider integrations shall be isolated behind adapters and shall not treat Valkey as durable utility data. |
| FR-M13-003 | Later | Bill view, recharge, reminders and consumption history may be supported only after provider and operational requirements are approved. |
| FR-M13-004 | TBD | Providers, utility account model, consent, data retention, geography, outages and reconciliation remain unselected. |

### Module 14 - Payment integration (future integration; excluded)

| ID | Priority | Requirement |
|---|---|---|
| FR-M14-001 | Later | Payment providers may support approved maintenance charges, amenity fees and voluntary contributions through an approved integration. |
| FR-M14-002 | Later | Provider callbacks shall be authenticated, replay-safe and idempotent; ledger credit shall occur once and be reconciled against provider settlement records. |
| FR-M14-003 | Later | SocSync shall not store card credentials, UPI PINs or banking passwords. |
| FR-M14-004 | Later | Refunds, failed payments, receipts, disputes and reversals shall be traceable ledger events. |
| FR-M14-005 | TBD | Provider, settlement model, payment authority, refund approval, fees, tax/accounting treatment and external responsibilities remain unselected. |

### Module 15 - Feedback, surveys and governance (non-MVP)

| ID | Priority | Requirement |
|---|---|---|
| FR-M15-001 | Later | The system may collect feedback linked to an eligible completed complaint, work order, booking or event. |
| FR-M15-002 | Later | Authorized roles may create surveys, suggestions, polls and meeting-agenda input with defined audience and closing time. |
| FR-M15-003 | Later | Moderation and audit history shall be supported for published community feedback. |
| FR-M15-004 | Later | Informal polls shall not be represented as legally binding elections or statutory decisions unless separate approved governance requirements exist. |
| FR-M15-005 | TBD | Eligibility, anonymity, moderation, quorum, vote integrity, retention, appeals and statutory-governance boundaries require review. |

## 4. Prototype implementation boundary

Prototype-required modules: platform foundation and tenant enforcement; selected Module 1 announcement targeting; Module 2 add-only synthetic family member flow; Module 3 complaint intake/status/comment/resolution/reopen/feedback at the simplified prototype policy; Module 4 basic work orders; Module 5 aggregate visibility and summary display; Module 7 simulated QR pass lifecycle and guard verification; Module 8 open-use state and one reservation example; and minimum in-app Module 10 delivery state.

Modules 6, 9, 11, 12, 13, 14 and 15 remain non-MVP capability specifications. The functional prototype may show disabled placeholders only where useful and must not imply a working external integration. No real payments or utility calls are in scope.

## 5. Open decisions and exceptions

Unresolved matters are explicitly marked `TBD` in the relevant requirement. See `docs/requirements/BUSINESS_RULES.md` for the consolidated decision register and exceptions. The product owner must resolve blocking policy before the corresponding workflow moves beyond synthetic prototype behavior.

## People & Access extension (2026-11-30)

The product owner approved manager-administered accounts and password setup/reset, excluding family accounts. Requirements FR-PA-001 through FR-PA-010 and acceptance criteria AC-PA-001 through AC-PA-008 are defined in [PEOPLE_ACCESS.md](PEOPLE_ACCESS.md). This supersedes the earlier seeded-identities-only boundary for the implemented local account lifecycle; production invitation, identity verification and manager succession remain unresolved.
