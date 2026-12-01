# Acceptance Criteria and Traceability

**Version:** 0.1  
**Status:** Proposed verification conditions; none have been executed.  
**Scope:** `P0` cases define the functional prototype. `P1` and `Later` cases document release boundaries and are not prototype pass conditions unless selected.

## 1. Cross-cutting authorization and tenant isolation

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-001 | P0 | FR-PLT-001, FR-PLT-002, NFR-SEC-001 | Given a principal with no matching role/action/scope, when it calls a protected API directly, then the backend denies the action even if the UI route is manually opened. |
| AC-002 | P0 | FR-PLT-001, FR-PLT-005, NFR-SEC-002, NFR-SEC-004 | Given a user in Society A and a Society B resource ID, when the user reads, changes, searches, subscribes to, or exports that resource, then no Society B data or existence is disclosed. |
| AC-003 | P0 | FR-PLT-002, NFR-SEC-003 | Given a request whose client body names a different tenant or elevated role, when processed, then authorization uses the server-side principal and rejects out-of-scope access. |
| AC-004 | P0 | FR-PLT-003, NFR-DAT-004 | Given a privileged setting or workflow transition, when committed, then a corresponding audit entry records actor, tenant, resource, action and time, without logging secrets. |
| AC-005 | P0 | FR-PLT-004, BR-005 | Given the demo environment, when seeded or created records are inspected, then all people, contact details, units, visits and financial figures are synthetic and the identity shortcut is labeled. |

## 2. Module 1 - Structure and targeted announcements

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-101 | P0 | FR-M01-001 | Given a floor, when it is created or selected, then it is associated with exactly one tower in the same society. |
| AC-102 | P0 | FR-M01-002, FR-M01-003 | Given a manager selects one/multiple floors, when confirming, then each floor is displayed with its parent tower; a foreign or mismatched floor is rejected. |
| AC-103 | P0 | FR-M01-002 | Given valid society, single-tower, multi-tower, single-floor, and multi-floor audiences, when the manager publishes an announcement, then each selected audience type can be saved. |
| AC-104 | P0 | FR-M01-004 | Given a selected audience, when viewing confirmation, then the manager sees target names and eligible recipient preview before publishing. |
| AC-105 | P0 | FR-M01-005, FR-M01-006 | Given a published Tower B, Floor 4 announcement, when an eligible resident of that floor views notices, then it appears; when a resident outside the selected scope views notices, then it does not appear. |
| AC-106 | P0 | FR-M01-004 | Given the prototype, when a manager composes a publication, then there is no unit-specific audience option. |
| AC-107 | P0 | FR-M01-005, FR-PLT-003 | Given a published announcement is corrected or cancelled, when the change is made, then the original and subsequent change remain traceable. |

## 3. Module 2 - Household

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-201 | P0 | FR-M02-001, FR-M02-002 | Given an authorized user for Household A, when adding a family member, then the new member is associated only with Household A and the required synthetic fields are stored. |
| AC-202 | P0 | FR-M02-003 | Given a family member is added, when ownership and occupancy records are inspected, then neither relationship is created or altered by that add operation. |
| AC-203 | P0 | FR-M02-004 | Given an unrelated household user, when requesting Household A's member records through UI or API, then access is denied. |
| AC-204 | P0 | FR-M02-002 | Given the family-member add flow, when rendered, then no optional profile-visibility/privacy preference is offered or persisted. |
| AC-205 | P0 | BR-204, FR-M02-006 | Given unresolved edit/removal policy, when using the prototype, then no user-facing member edit/removal policy is implied; test reset is documented as a demo operation. |

## 4. Module 3 - Complaints

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-301 | P0 | FR-M03-001, FR-M03-002 | Given a resident with valid fields, when submitting a private complaint, then it is stored and visible to its submitter and authorized society management only. |
| AC-302 | P0 | FR-M03-003 | Given a society-visible complaint, when the submitter chooses show identity, then permitted residents see the approved identity representation. |
| AC-303 | P0 | FR-M03-003, FR-M03-004 | Given a society-visible complaint with identity hidden, when another resident reads by API, UI, notification or export, then submitter identity is absent; when authorized manager reads, then submitter is identifiable. |
| AC-304 | P0 | FR-M03-005, FR-M03-007 | Given an authorized manager, when assigning or transitioning the complaint, then the allowed status change and actor/time appear in history. |
| AC-305 | P0 | FR-M03-005, BR-305 | Given a resolved complaint, when an authorized party explicitly reopens it, then state becomes Reopened and history preserves prior resolution. |
| AC-306 | P0 | FR-M03-005 | Given an invalid transition or unauthorized role, when attempted, then no state change occurs and the caller receives an appropriate error. |
| AC-307 | P0 | FR-M03-006, BR-307 | Given an eligible resolved/closed complaint, when a resident submits feedback, then feedback is recorded separately and complaint state remains unchanged unless a distinct reopen action is made. |
| AC-308 | P0 | FR-M03-001, FR-PLT-006 | Given the same submission is retried with the same idempotency key, when processed, then only one complaint is created. |
| AC-309 | P0 | FR-M03-007 | Given a resident-visible comment and manager-only note, when resident reads the complaint, then only resident-visible comment is returned. |

## 5. Module 4 - Work orders

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-401 | P0 | FR-M04-001, FR-M04-002 | Given a manager, when creating planned work with an affected tower/floor and responsible personnel, then the record is created with initial status and location. |
| AC-402 | P0 | FR-M04-001 | Given a complaint, when linked to a work order, then complaint visibility and private fields are not broadened to work-order viewers. |
| AC-403 | P0 | FR-M04-003, FR-M04-004 | Given a maintenance manager assigned to work, when posting progress, then history records the actor/time and the update is visible only to the configured audience. |
| AC-404 | P0 | FR-M04-002 | Given completion, when the manager completes the work, then completion information is retained and previous status/progress is not overwritten. |

## 6. Module 5 - Financial summary

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-501 | P0 | FR-M05-002, BR-501 | Given Resident A and Unit B's individual ledger, when Resident A requests it through any API/UI route, then access is denied. |
| AC-502 | P0 | FR-M05-003 | Given manager configuration Overall, when a resident opens the summary, then only overall aggregate collection is shown. |
| AC-503 | P0 | FR-M05-003 | Given manager configuration Tower-wise, when a resident opens the summary, then tower aggregates without unit identity are shown. |
| AC-504 | P0 | FR-M05-003 | Given manager configuration Both, when a resident opens the summary, then overall and tower aggregates are shown. |
| AC-505 | P0 | FR-M05-003 | Given manager configuration Hidden, when a resident opens the section, then a management-disabled message appears and no aggregate value is exposed. |
| AC-506 | P0 | FR-M05-004, FR-M05-005 | Given society-fund visibility independently off, when collection totals remain on, then collection totals remain visible while fund information shows the disabled message. |
| AC-507 | P0 | FR-M05-005 | Given the manager disables a section without entering a reason, when residents view it, then the neutral disabled message appears without a reason and save succeeds. |
| AC-508 | P0 | FR-M05-005 | Given the manager supplies an optional reason, when residents view the hidden section, then the approved reason appears with the disabled message. |
| AC-509 | P0 | FR-M05-006, FR-M05-007 | Given a visibility change, when saved, then source ledger figures remain unchanged and the setting change is audited. |
| AC-510 | P0 | FR-M05-001, BR-507 | Given synthetic summary data, when displayed, then assessed, collected, outstanding, expenses and fund balance are labeled distinctly with period and demo/provisional status. |

## 7. Module 7 - Security and visitor QR

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-701 | P0 | FR-M07-001 | Given an authorized resident/manager, when creating a pass, then it has a destination, start/end validity, one-time rule and generated opaque token. |
| AC-702 | P0 | FR-M07-002, FR-M07-003 | Given a valid pass, when an assigned guard simulates scanning it, then backend validates it and returns valid plus only necessary visitor/destination details. |
| AC-703 | P0 | FR-M07-002, FR-M07-003 | Given a not-yet-valid, expired, revoked, unknown, wrong-society or consumed token, when scanned, then the backend rejects it with the matching safe operational state. |
| AC-704 | P0 | FR-M07-004 | Given a successfully validated pass, when an authorized guard views verification, then relevant owner and tenant contact numbers are available and correctly labeled; before successful validation, unrelated contact records are not exposed. |
| AC-705 | P0 | FR-M07-005, NFR-REL-002 | Given two concurrent attempts to confirm entry for the same one-time pass, when processed, then no more than one entry succeeds. |
| AC-706 | P0 | FR-M07-006 | Given a valid scan, when the guard does not confirm entry, then no admitted-entry event is recorded. |
| AC-707 | P0 | FR-M07-006 | Given guard confirms entry and later records exit, then both events include guard, society, pass, timestamp and event type in audit history. |
| AC-708 | P0 | FR-M07-007 | Given prototype scanning, when presented to a user, then it is clearly described as simulated and does not imply hardware integration. |
| AC-709 | P0 | FR-M07-005 | Given the pass creator or manager revokes an active pass, when the guard scans afterward, then it is rejected and revocation is audited. |

## 8. Module 8 - Amenities

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-801 | P0 | FR-M08-001, FR-M08-002 | Given an unrestricted badminton/basketball/gym/indoor-games/sports-ground facility during normal hours, when a resident views it, then open-access status and hours are shown with no booking action required. |
| AC-802 | P0 | FR-M08-002, FR-M08-003 | Given no restriction exists, when a resident or manager attempts to create a blocking booking for normal sports use, then the system does not reserve/disable ordinary use. |
| AC-803 | P0 | FR-M08-004 | Given a society configured restricted off-hours window and fee, when eligible resident requests an off-hours booking, then request follows configured approval/payment state and is not falsely marked paid. |
| AC-804 | P0 | FR-M08-005 | Given an exclusive party hall slot, when two users request overlapping exclusive times, then only one confirmed booking is persisted. |
| AC-805 | P0 | FR-M08-006 | Given any booking, when management reads its details, then manager can identify booker. |
| AC-806 | P0 | FR-M08-006 | Given policy allows identity hidden and booker selects hidden, when another resident views availability, then identity is hidden; management still sees booker. |
| AC-807 | P0 | FR-M08-007 | Given a facility policy changes with existing confirmed reservations, when the update is saved, then affected bookings are not silently removed and a traceable impact is available. |

## 9. Non-MVP module acceptance examples

These examples are traceability expectations for later requirements; they are not functional prototype pass conditions.

| ID | Priority | Requirement links | Given / When / Then |
|---|---|---|---|
| AC-901 | Later | FR-M06-001, FR-M06-002 | Given parking inventory and an approved rule, when a permitted allocation is made, then slot and unit allocation history are recorded. |
| AC-902 | Later | FR-M09-001, FR-M09-003 | Given a tenant occupancy period expires, when expiry is effective, then tenant access ends and ownership remains unchanged. |
| AC-903 | Later | FR-M10-004 | Given a duplicate provider callback, when handled, then no duplicate notification state or business action is created. |
| AC-904 | Later | FR-M11-003 | Given an event contribution, when recorded, then it is voluntary and not posted as a mandatory maintenance charge. |
| AC-905 | Later | FR-M12-002, FR-M12-003 | Given a restricted document upload, when a user outside its audience requests it, then no file content or reusable download URL is returned. |
| AC-906 | Later | FR-M13-001, FR-M13-002 | Given utilities disabled, when system configuration is inspected, then no utility credentials are collected and no provider call occurs. |
| AC-907 | Later | FR-M14-002 | Given a repeated authenticated payment callback, when processed, then a charge is credited at most once and reconciliation can identify the duplicate. |
| AC-908 | Later | FR-M15-004 | Given an informal poll, when displayed, then it is not described as statutory or legally binding governance. |

## 10. Traceability and release gate

Requirement-to-test IDs in this document form the initial trace map. During implementation, each criterion shall link to a test case or an explicitly accepted manual verification record. No implementation is considered verified solely because an acceptance criterion is written. Conflicting or unresolved rules are tracked in `BUSINESS_RULES.md`; no production acceptance gate can close while a relevant blocking decision remains unresolved.

## Account lifecycle acceptance (2026-11-30)

AC-PA-001 through AC-PA-008 are defined in [PEOPLE_ACCESS.md](PEOPLE_ACCESS.md). They cover manager creation, recipient password setup, tenant boundaries, blocked escalation, token replay, session revocation and retained history.
