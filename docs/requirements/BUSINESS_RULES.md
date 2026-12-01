# Business Rules, Exceptions and Open Decisions

**Version:** 0.1  
**Status:** Confirmed rules are binding; prototype defaults are explicitly scoped; open decisions require product-owner/domain review.

## 1. Rule conventions

`BR-###` identifiers are stable. Status: **Confirmed** = explicit product direction or existing confirmed module rule; **Prototype default** = synthetic demonstration behavior only; **Open** = unresolved, do not generalize beyond the prototype. Each rule applies with backend authorization and tenant isolation.

## 2. Cross-tenant and account rules

| ID | Status | Rule |
|---|---|---|
| BR-001 | Confirmed | Each society is an independent SaaS tenant with independent operational settings and records. |
| BR-002 | Confirmed | PostgreSQL is the authoritative source for durable business data. Valkey may cache or queue work but shall not be the durable business source of truth. |
| BR-003 | Confirmed | Authorization is enforced by the backend for every operation. UI visibility is not a security boundary. |
| BR-004 | Confirmed | A society manager's authority is limited to their society. A platform administrator's platform role does not itself grant resident-record access. |
| BR-005 | Prototype default | Demo role selection maps to fixed synthetic principals and fixed scopes; users cannot forge role or tenant by editing request input. Demo mode is explicitly labeled non-production authentication. |
| BR-006 | Open | Account invitation, verification, MFA, role expiry, delegation and recovery policies must be defined before a real pilot. |

## 3. Module 1 - Structure and announcements

| ID | Status | Rule |
|---|---|---|
| BR-101 | Confirmed | Geographic hierarchy is Society > Tower > Floor > Unit. A floor belongs to exactly one tower and society. |
| BR-102 | Confirmed | Announcement audience options are whole society, one/multiple towers, or one/multiple floors. Unit-specific targeting is outside approved scope. |
| BR-103 | Confirmed | Every floor selection includes its tower association; a floor from another society or tower cannot be attached by a client-supplied ID. |
| BR-104 | Confirmed | Audience is resolved from active occupancy/household relationships; audience preview is shown before publication. The system stores publication scope and traceable audience-at-publication reference. |
| BR-105 | Prototype default | New prototype announcements publish immediately; scheduling and expiration are not required for the prototype unless separately implemented and documented. |
| BR-106 | Open | General archive visibility outside the selected audience, notice edits/corrections/cancellations, delivery failure semantics, and historical audience snapshot retention need final policy. Corrections must not silently erase the original publication history. |

## 4. Module 2 - Household, ownership and occupancy

| ID | Status | Rule |
|---|---|---|
| BR-201 | Confirmed | Property ownership, tenancy, occupancy, account access, and household membership are distinct relationships. |
| BR-202 | Confirmed | An authorized household user may add a family member to their authorized household. Adding a member does not create an owner, tenant, or occupancy relationship. |
| BR-203 | Confirmed | Do not implement the previously rejected optional family-member privacy preference. Standard backend authorization and personal-data safeguards still apply. |
| BR-204 | Prototype default | Prototype family-member flow is synthetic and add-only; editing/removing/deactivating members is not modeled as a product capability. Test fixture reset is not a user removal policy. |
| BR-205 | Open | Tenant authority to add members, member verification/invitation, minors, member edit/removal, access activation, and occupancy evidence are not decided. Do not silently decide these from the add-member requirement. |

## 5. Module 3 - Complaints

| ID | Status | Rule |
|---|---|---|
| BR-301 | Confirmed | A private complaint is visible to its submitter and authorized society personnel only. |
| BR-302 | Confirmed | A society-visible complaint is readable by authorized society residents subject to its resident-facing identity choice and content visibility rules. |
| BR-303 | Confirmed | Submitter chooses show/hide identity to other residents for public complaints. Authorized society managers always see the complainant. |
| BR-304 | Confirmed | Hidden identity must not leak through API payloads, exports, websocket events, notifications, media metadata or predictable identifiers. |
| BR-305 | Prototype default | Prototype lifecycle: Submitted -> Received -> Assigned -> In Progress -> Resolved -> Closed; Resolved may be Reopened by submitter or manager. Only the Manager may assign. Every transition and comment is timestamped and attributable. |
| BR-306 | Prototype default | Comments are either resident-visible or manager-only. A resident cannot create manager-only notes; vendors cannot read complaint records by default. |
| BR-307 | Prototype default | Feedback is available after Resolved/Closed and is recorded separately; feedback does not automatically reopen the complaint. A reopen action is explicit. |
| BR-308 | Open | Priority, SLA, escalation, category ownership, duplicate merge, reject/cancel reasons, reopening time window, attachment retention, and who may close need product review. |

## 6. Module 4 - Work orders

| ID | Status | Rule |
|---|---|---|
| BR-401 | Confirmed | Work orders can arise from a complaint or planned/preventive society work. Linking does not merge complaint visibility or content into work-order visibility. |
| BR-402 | Confirmed | Affected areas use the Module 1 hierarchy and are explicitly recorded. |
| BR-403 | Prototype default | Prototype work lifecycle: Planned -> In Progress -> On Hold (optional) -> Completed. Manager may assign; assigned Maintenance Manager may progress and submit completion information. |
| BR-404 | Prototype default | A resident-facing work update is published only to its configured audience and omits private complaint details. |
| BR-405 | Open | Approval requirements, contractor access, verification, cancellation/rescheduling, completion evidence, costs and escalation remain open. |

## 7. Module 5 - Financial transparency

| ID | Status | Rule |
|---|---|---|
| BR-501 | Confirmed | Residents must not see another resident's individual maintenance ledger. Own-ledger access must be relation-checked against authorized unit/household association. |
| BR-502 | Confirmed | Manager controls collection visibility as overall, tower-wise, both, or hidden. |
| BR-503 | Confirmed | Society fund visibility is an independent setting from collection visibility. |
| BR-504 | Confirmed | When a visibility section is off, display a message that management disabled that information. The reason field is available and optional; do not require or invent a reason. |
| BR-505 | Confirmed | Visibility configuration is not a financial transaction and shall not alter ledger data. Configuration changes are audited. |
| BR-506 | Confirmed | Assessed, collected, outstanding, expenses and actual fund balance are separate concepts. Tower summaries must not identify individual units. |
| BR-507 | Prototype default | Summary figures are synthetic, visibly labeled, and display an explicitly stated period and provisional/demo calculation status. Do not represent a synthetic or unreconciled balance as actual cash. |
| BR-508 | Prototype default | Manager alone controls the collection/fund resident visibility settings in the prototype; Treasurer may read finance data but cannot change those settings until delegation is approved. |
| BR-509 | Open | Accounting basis, included/excluded receipts, late fees, refunds, adjustments, expense publication, fund reconciliation, rounding, period boundaries, approvals and correction policy are unresolved. |

## 8. Module 6 - Parking

| ID | Status | Rule |
|---|---|---|
| BR-601 | Open | Owned parking and common parking require different allocation rules. Product owner has not approved ownership evidence, allocation priority, vehicle caps, guest policy, violation process, fee, appeal or waitlist behavior. This module is non-MVP. |
| BR-602 | Open | Security views of parking and vehicle data must be limited to an assigned operational need and defined before implementation. |

## 9. Module 7 - Security and visitor passes

| ID | Status | Rule |
|---|---|---|
| BR-701 | Confirmed | Authorized security personnel may view the relevant unit's owner and tenant contact numbers for visitor verification. |
| BR-702 | Confirmed | QR content is opaque and does not directly disclose phone numbers or household details. Validation occurs on the backend for matching society and pass context. |
| BR-703 | Confirmed | A visitor pass has a validity start and end, status, destination, creator and allowed-use rule; authorized user can revoke before expiry. |
| BR-704 | Confirmed | Expired, not-yet-valid, invalid, revoked, wrong-society and already-used tokens are rejected. |
| BR-705 | Confirmed | One-time pass consumption is atomic; duplicate or concurrent entry attempts cannot produce multiple successful admissions. Guard explicitly confirms admission after scan. |
| BR-706 | Confirmed | Entry, denial and exit events are auditable. A successful entry is not the same as a scan/validation event. |
| BR-707 | Prototype default | Prototype uses simulated scanning through manual token input or generated sample QR image, labeled as simulation; no gate hardware is connected. One-time pass is the default synthetic rule. |
| BR-708 | Open | Reusable passes, entry exceptions, gate assignment, offline validation, resident approval, visitor ID capture, contact-view audit detail, notifications and retention need decisions. If connectivity is unavailable in prototype, show an unavailable result and require manual manager/ resident check; do not bypass server verification. |

## 10. Module 8 - Amenities

| ID | Status | Rule |
|---|---|---|
| BR-801 | Confirmed | Badminton, basketball, gym, indoor games and sports grounds are not bookable during unrestricted normal opening hours. They are open to eligible residents according to society rules. |
| BR-802 | Confirmed | If no restriction exists for an ordinary sports facility, do not impose reservation or booking fee. |
| BR-803 | Confirmed | Where a society restricts access or permits off-hours access, management may configure off-hours reservation and fee rules. A required fee gates final booking confirmation according to an approved payment-state workflow. |
| BR-804 | Confirmed | Party halls, guest rooms and other exclusive resources may use normal reservations. |
| BR-805 | Confirmed | Management always sees booker identity. Other-resident identity disclosure follows manager policy and the booker's selection among permitted choices. |
| BR-806 | Prototype default | Prototype may represent a reservation-only synthetic party hall, and separately show sports open-access hours. It must not require booking for unrestricted sports use. No real fee collection occurs. |
| BR-807 | Open | Open-use capacity/queue, normal-hours calendar, eligibility, fee amount, cancellation/refund, guest use and existing reservation treatment after policy change require society-specific policy. |

## 11. Modules 9-15 rules and non-MVP scope

| ID | Status | Rule |
|---|---|---|
| BR-901 | Open | Rental marketplace audience, tenant-document verification, occupancy approval, and any fees remain undecided; occupancy period must not overwrite ownership. Module 9 is non-MVP. |
| BR-1001 | Confirmed | Structured notices use Module 1 targeting; unrestricted person-to-person chat is not included by default. |
| BR-1002 | Open | External delivery provider, retry policy, preferences, quiet hours, emergency delivery assurances, archive and consent rules are unselected. |
| BR-1101 | Confirmed | Event contributions are voluntary and distinct from mandatory maintenance; event funds require separate accounting. |
| BR-1102 | Open | Event eligibility, organizer authority, capacity, waitlist, cancellation and contribution handling remain unresolved. |
| BR-1201 | Confirmed | A document upload does not automatically publish it to residents; access is governed by audience and classification. |
| BR-1202 | Open | File types, size limits, malware handling, retention, deletion, legal hold and version replacement are undecided. |
| BR-1301 | Confirmed | Utilities are future integrations, disabled by default; do not collect provider credentials while disabled. |
| BR-1302 | Confirmed | No utility provider or live utility integration is included in prototype. |
| BR-1401 | Confirmed | Payments are future integrations. SocSync must not store card credentials, UPI PINs or banking passwords. |
| BR-1402 | Open | Provider, settlement, refunds, callbacks, chargebacks, accounting, reconciliation and fees are not selected. No real payment in prototype. |
| BR-1501 | Confirmed | Informal polls are not represented as statutory elections or legally binding decisions without separate approved rules. |
| BR-1502 | Open | Feedback moderation, anonymity, survey eligibility, governance quorum and vote integrity remain open. |

## 12. Cross-cutting exception, conflict and decision register

| ID | Type | Matter and resolution/handling |
|---|---|---|
| BR-X01 | Scope exception | User asked all 15 modules analyzed, but the functional prototype remains intentionally narrow. Modules 6, 9, 11, 12, 13, 14 and 15 are non-MVP; Modules 10, 13 and 14 may be limited to a foundation/disabled state. |
| BR-X02 | Apparent conflict resolved | Module 2 removal of optional family privacy controls does not remove platform authorization, household scoping, or security safeguards. |
| BR-X03 | Apparent conflict resolved | Public complaint identity hiding applies to residents, not authorized management; managers always see submitter identity. |
| BR-X04 | Apparent conflict resolved | Society manager financial transparency controls do not imply residents can inspect individual unit ledgers. |
| BR-X05 | Apparent conflict resolved | Manager visibility of a booking identity does not require that identity to be shown to other residents; resident visibility is policy constrained. |
| BR-X06 | Ambiguity | Manager versus Treasurer authority to change aggregate financial settings: confirmed manager authority takes precedence; delegation remains open. Prototype: Manager only. |
| BR-X07 | Ambiguity | “All 15 modules” could imply full prototype breadth. This specification interprets it as requiring requirements coverage; only identified P0 workflows are proposed for prototype. Confirm before implementation. |
| BR-X08 | Ambiguity | Visitor contact visibility says guards may view relevant owner and tenant numbers; exact display timing and access-log retention remain open. Prototype reveals contacts only after successful pass validation. |
| BR-X09 | Ambiguity | Module 3 baseline mentions private, area-visible, and society-visible, while new direction explicitly requires private and society-visible. Prototype uses those two modes; area-visible remains P1/TBD unless product owner confirms scope. |
| BR-X10 | Open decision | Phase 1 and Git-boundary blockers, real-user validation, role onboarding, finance definitions, data retention, and pilot constraints remain prerequisites to production release. |

## 13. Decision ownership

Product owner must resolve product behavior and scope questions. A qualified finance/domain reviewer must validate accounting definitions before financial claims are used. Security/privacy/legal requirements must be reviewed by qualified professionals before production commitments. This document does not claim legal compliance or certification.

## Account lifecycle rules (2026-11-30)

BR-PA-001 through BR-PA-008 in [PEOPLE_ACCESS.md](PEOPLE_ACCESS.md) define the approved local account lifecycle extension and its documented assumptions. Earlier open onboarding questions remain open for production delivery/verification, cross-society invitation acceptance and manager succession.
