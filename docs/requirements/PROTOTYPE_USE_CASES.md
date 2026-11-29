# Prototype Use Cases

**Version:** 0.1  
**Status:** Use-case baseline for the synthetic functional prototype. These are not implementation evidence.  
**Actors:** Roles in `ROLE_PERMISSION_MATRIX.md`; demo identities are synthetic and not production authentication.

## UC-001 - Publish a targeted announcement

- **Priority:** P0
- **Primary actor:** Society Manager
- **Supporting actors:** Owner, Tenant, Family Member (audience recipients)
- **Requirements:** FR-M01-001 through FR-M01-006; FR-M10-001
- **Preconditions:** Manager is scoped to Society A; tower/floor/unit fixtures exist; the audience contains at least one eligible synthetic resident.
- **Main flow:**
  1. Manager opens announcement composer.
  2. Manager enters title, content and category.
  3. Manager chooses Society, one/multiple Tower(s), or one/multiple Floor(s).
  4. For each floor selection, system displays its parent tower.
  5. System calculates audience preview using active synthetic occupancy.
  6. Manager reviews audience and confirms publication.
  7. System persists notice, target scope, publisher, timestamp, and audience snapshot/reference.
  8. Eligible residents see the notice in the in-app feed; other residents do not.
- **Exceptions:** Invalid or cross-tenant scope is rejected; empty audience requires explicit handling (prototype may block publication with explanation); unit targeting is unavailable; persistence failure returns error and does not claim success.
- **Postconditions:** Notice is auditable and available only to intended scope.

## UC-002 - Add a family member

- **Priority:** P0
- **Primary actor:** Authorized household user (prototype role: Owner; Tenant only if the fixture grants authorization)
- **Requirements:** FR-M02-001 through FR-M02-004
- **Preconditions:** User has authorized relation to the target synthetic household.
- **Main flow:** User opens household, enters the limited synthetic member fields, reviews the relationship label, and submits. System creates household membership only.
- **Exceptions:** Unrelated household/unit, mismatched society, or missing required fields is rejected. The flow does not offer an optional member privacy preference and does not change ownership/tenancy.
- **Postconditions:** Added member is visible only within authorized household/management scopes. Editing/removal policy is not modeled.

## UC-003 - Submit a private complaint

- **Priority:** P0
- **Primary actor:** Owner, Tenant, or eligible Family Member
- **Requirements:** FR-M03-001, FR-M03-002, FR-M03-004
- **Preconditions:** Actor is linked to an active synthetic household in a society.
- **Main flow:** Actor enters category, title, description, location and selects Private; reviews and submits. System creates a ticket and displays confirmation/reference to submitter and authorized managers.
- **Exceptions:** Invalid location or out-of-scope unit is rejected. Duplicate retry with same idempotency key returns the original ticket result.
- **Postconditions:** No other resident or vendor can read the complaint.

## UC-004 - Submit a society-visible complaint with identity choice

- **Priority:** P0
- **Primary actor:** Owner, Tenant, or eligible Family Member
- **Supporting actor:** Society Manager
- **Requirements:** FR-M03-001 through FR-M03-004
- **Preconditions:** Actor belongs to the target society; chosen visibility is society-visible.
- **Main flow:** Actor enters complaint details, selects whether other residents may see identity, sees an explicit review message describing that management always sees identity, and submits. System records actual submitter and disclosure choice. Residents see permitted complaint content; identity is included only if selected.
- **Exceptions:** Hidden identity must be omitted from all resident API and notification payloads. Manager access remains available. Invalid disclosure value is rejected.
- **Postconditions:** System retains accountable submitter attribution while applying resident-facing visibility.

## UC-005 - Manage complaint lifecycle and feedback

- **Priority:** P0
- **Primary actor:** Society Manager
- **Supporting actors:** Submitter, Maintenance Manager if linked work is assigned
- **Requirements:** FR-M03-005 through FR-M03-009
- **Preconditions:** Complaint exists in the manager's society.
- **Main flow:** Manager reviews complaint and identity, assigns it, moves it to In Progress, adds resident-visible update or internal note, records resolution, and marks Resolved. Submitter may provide feedback. An authorized explicit reopen action restores active handling while preserving history.
- **Exceptions:** Unauthorized actor or invalid transition causes no mutation. Vendor cannot see private complaint content by default. Feedback alone does not reopen.
- **Postconditions:** Status, assignment, comments and resolution history are retained and audiences are enforced.

## UC-006 - Create and update a work order

- **Priority:** P0
- **Primary actor:** Society Manager
- **Supporting actors:** Maintenance Manager, resident audience
- **Requirements:** FR-M04-001 through FR-M04-006
- **Preconditions:** Manager is in the correct society; affected location exists.
- **Main flow:** Manager creates planned work or links a complaint, selects affected location and responsible personnel, sets initial status and audience, and publishes an update. Assigned maintenance staff add progress and completion information. System appends history.
- **Exceptions:** Cross-tenant complaint/location or unassigned maintenance edit is denied. Complaint confidentiality is not broadened through linkage.
- **Postconditions:** Work-order record and updates remain traceable; audience sees only allowed updates.

## UC-007 - View manager-configured financial summary

- **Priority:** P0
- **Primary actor:** Owner, Tenant, or eligible Family Member
- **Supporting actor:** Society Manager, Treasurer / Accountant
- **Requirements:** FR-M05-001 through FR-M05-009
- **Preconditions:** Synthetic aggregate values exist; manager has configured independent collection and fund visibility.
- **Main flow:** Resident opens maintenance summary. System reads configuration, displays overall/tower/both aggregate values as configured, independently shows or hides fund information, labels figures and period, and shows the manager-disabled message for hidden sections. Optional reason is displayed only if supplied.
- **Exceptions:** Resident request for another unit ledger is denied. Hidden visibility never returns hidden values in API or export. Missing reconciliation state is labeled provisional/demo, not actual fund balance.
- **Postconditions:** No ledger or visibility setting is modified by a read.

## UC-008 - Create and validate a visitor pass

- **Priority:** P0
- **Primary actors:** Owner/Tenant (pass creator); Security Guard (validator)
- **Supporting actor:** Security Supervisor
- **Requirements:** FR-M07-001 through FR-M07-009
- **Preconditions:** Resident has authorized destination unit; guard is assigned to the same society/gate.
- **Main flow:** Resident creates a one-time pass with visitor label and valid window; system generates opaque QR/token. Guard uses simulated scan, backend validates it, and interface displays valid status plus minimum details and relevant owner/tenant contacts. Guard explicitly confirms entry. On departure, guard records exit. System tracks all events.
- **Exceptions:** Expired/not-yet-valid/revoked/invalid/wrong-tenant/already-used pass is rejected. Simultaneous confirmation consumes only once. Scan alone is not entry. Backend unavailable does not produce a valid result.
- **Postconditions:** Entry pass is consumed atomically; entry and exit events are retained and auditable.

## UC-009 - Use an unrestricted sports facility without booking

- **Priority:** P0
- **Primary actor:** Owner, Tenant, or eligible Family Member
- **Supporting actor:** Society Manager configures facility
- **Requirements:** FR-M08-001 through FR-M08-004
- **Preconditions:** Facility exists and is marked unrestricted during normal opening hours.
- **Main flow:** Resident views amenity page and sees current hours and open-access status. Resident may use the facility under society rules without creating a SocSync booking.
- **Exceptions:** System must not offer a blocking ordinary-hours reservation for the unrestricted facility. Off-hours behavior is shown only if explicitly configured.
- **Postconditions:** No booking record is created for open-use activity.

## UC-010 - Reserve an exclusive amenity or configured off-hours slot

- **Priority:** P0 (one synthetic reservation amenity); fee integration is excluded
- **Primary actor:** Owner, Tenant, or eligible Family Member
- **Supporting actor:** Society Manager
- **Requirements:** FR-M08-004 through FR-M08-009
- **Preconditions:** Facility policy permits reservation; requested slot is within an allowed window; caller is eligible.
- **Main flow:** Resident selects slot and permitted identity visibility, reviews fee/payment-state disclosure if applicable, and submits. System checks availability atomically and records booker. Manager can always identify booker; other residents receive only the permitted identity representation.
- **Exceptions:** Conflicting slot is rejected. Required fee is not claimed paid by prototype; if no approved manual state exists, reservation remains pending/not confirmed. A policy change does not silently erase a confirmed booking.
- **Postconditions:** Reservation and audit record exist, or no booking mutation occurs.

## UC-011 - Exercise role and tenant denial cases

- **Priority:** P0
- **Primary actor:** Test/demo principal in any role
- **Requirements:** FR-PLT-001 through FR-PLT-006; all role and scope constraints
- **Preconditions:** At least two synthetic societies and multiple roles are seeded.
- **Main flow:** Attempt read/write with insufficient role, wrong society, unrelated unit, unassigned work, wrong gate, hidden complaint identity, and another household ledger. Backend denies each attempt without leaking records.
- **Exceptions:** None may be bypassed through UI, altered request body, websocket subscription, guessed ID, or export path.
- **Postconditions:** No unauthorized data mutation or disclosure; denials can be diagnosed without exposing protected data.

## UC-012 - Review a disabled non-MVP capability

- **Priority:** Later
- **Primary actor:** Society Manager or resident
- **Requirements:** FR-M06-001, FR-M09-001, FR-M11-001, FR-M12-001, FR-M13-001, FR-M14-001, FR-M15-001
- **Preconditions:** Feature is outside prototype or disabled.
- **Main flow:** User encounters no operational action or sees an unambiguous “not available in this prototype/future capability” status.
- **Exceptions:** Interface shall not simulate a real payment, utility request, document verification, parking allocation, binding vote, or external message as completed.
- **Postconditions:** No external action, payment, or durable unsupported business event is created.

## 3. Use-case crosswalk

| Use case | Modules covered | Primary acceptance cases |
|---|---|---|
| UC-001 | 1, 10 | AC-101 to AC-107 |
| UC-002 | 2 | AC-201 to AC-205 |
| UC-003-005 | 3 | AC-301 to AC-309 |
| UC-006 | 4 | AC-401 to AC-404 |
| UC-007 | 5 | AC-501 to AC-510 |
| UC-008 | 7 | AC-701 to AC-709 |
| UC-009-010 | 8 | AC-801 to AC-807 |
| UC-011 | Cross-cutting | AC-001 to AC-005 plus resource-specific denials |
| UC-012 | 6, 9, 11-15 | AC-901 to AC-908 (later verification) |
