# SocSync Module Requirements

**Status:** Source module baseline for Phase 2 requirements; detailed prototype specifications are cross-referenced below
**Prepared:** 2026-11-28  
**Source:** `Transferral reference of doc from one llm to another.docx` plus product-owner amendments recorded on 2026-11-28  

## 1. How to read this document

This file converts the 15 modules in the transferred product blueprint into a durable requirements baseline.

Requirement precedence is:

1. The product owner's latest explicit instruction.
2. A confirmed decision in `PROJECT_CONTINUITY_LOG.md`.
3. This module requirements file.
4. The transferred Word document as historical context.
5. Suggestions made by the earlier LLM.

Modules 1, 2, 3, 5, 7, and 8 contain confirmed product-owner changes. Modules 4, 6, and 9 through 15 currently retain the direction described in the transferred document and still require detailed product review.

Security controls, tenant isolation, auditability, and legally required data handling apply across all modules. Removing a user-facing privacy preference from one module does not remove backend authorization or platform security.

## 2. Module map

| Module | Name | Current status |
|---:|---|---|
| 1 | Society structure and configuration | Amended and confirmed at concept level |
| 2 | Resident, ownership and household management | Amended and confirmed at concept level |
| 3 | Complaints and grievance redressal | Amended and confirmed at concept level |
| 4 | Maintenance and work management | Inherited baseline; detailed review pending |
| 5 | Maintenance billing and financial transparency | Amended and confirmed at concept level |
| 6 | Parking management | Inherited baseline; detailed review pending |
| 7 | Visitor and security management | Amended and confirmed at concept level |
| 8 | Amenity and facility access | Amended and confirmed at concept level |
| 9 | Rental and occupancy management | Inherited baseline; detailed review pending |
| 10 | Messaging, announcements and notifications | Inherited baseline; detailed review pending |
| 11 | Events and community engagement | Inherited baseline; detailed review pending |
| 12 | Documents and society records | Inherited baseline; detailed review pending |
| 13 | Utility services | Future-ready |
| 14 | Payment integration | Future-ready |
| 15 | Resident feedback, surveys and governance | Inherited baseline; detailed review pending |

## 2A. Phase 2 specification set

The detailed requirements baseline for the proposed functional prototype is maintained in `docs/requirements/`:

- `ROLE_PERMISSION_MATRIX.md` defines proposed role, resource and scope authorization.
- `FUNCTIONAL_REQUIREMENTS.md` assigns stable IDs and marks prototype (`P0`), pilot/MVP candidate (`P1`), later, and unresolved (`TBD`) behavior across all 15 modules.
- `NON_FUNCTIONAL_REQUIREMENTS.md` records security, data, reliability, performance, accessibility, maintainability and operations criteria.
- `BUSINESS_RULES.md` distinguishes confirmed rules, prototype-only defaults, exceptions, conflicts and unresolved decisions.
- `ACCEPTANCE_CRITERIA.md` links testable scenarios to functional requirement IDs; none are claimed executed.
- `PROTOTYPE_USE_CASES.md` defines actors, preconditions, flows, exceptions and outcomes for the proposed synthetic-data prototype.

These are planning specifications, not implemented behavior or approval to include every module in the MVP. Modules 6, 9, 11, 12, 13, 14 and 15 remain non-MVP in the current prototype hypothesis; Module 10 is limited to notice/in-app behavior. The permission matrix and unresolved policy register must be reviewed before production use.

## 3. Module 1 — Society structure and configuration

### Purpose

Represent the physical and administrative structure of each society and allow managers to target operational information to the exact affected area.

### Core structure

```text
Society
└── Tower or building
    └── Floor
        └── Unit or flat
            └── Household and occupancy relationships
```

The society also contains common areas, facilities, amenities, parking areas, service areas, emergency contacts, configurable rules, and module settings.

### Manager configuration

An authorized society manager can configure:

- Society identity, address, contact information, time zone, and operational contacts.
- Towers or buildings.
- Floors belonging to each tower.
- Units belonging to each floor.
- Common areas, facilities, amenities, parking areas, and service areas.
- Society rules, working hours, emergency contacts, billing frequency, and enabled modules.

### Confirmed targeted-publication requirement

Every announcement, operational update, maintenance notice, outage notice, emergency message, or other publishable information that supports targeting must contain an audience selector.

The manager can choose:

1. The entire society.
2. One tower.
3. Multiple selected towers.
4. One floor within a selected tower.
5. Multiple selected floors within one or more towers.

The system resolves the affected residents from active unit and occupancy relationships. The interface must show the selected geographic scope and an audience preview before publication.

The publication record stores:

- Publishing manager.
- Information category and subject.
- Title and content.
- Selected society, towers, and floors.
- Publication time and optional scheduled time.
- Expiry time where applicable.
- Audience snapshot or another traceable representation of who was targeted at publication time.
- Subsequent correction, cancellation, and replacement history.

Residents outside the selected scope must not receive a targeted notification. Visibility outside the selected scope, such as whether the update also appears in a general archive, must be controlled by an explicit publication setting.

### Acceptance rules

- A Tower B, Floor 4 notice reaches active residents associated with that floor.
- A Tower B notice reaches all active floors and units in Tower B.
- A society-wide notice reaches all active society residents authorized to receive the selected category.
- A manager can select multiple towers or floors in one publication.
- The confirmation screen clearly displays the chosen coverage before publishing.
- Audience changes and corrections are recorded rather than silently overwriting the original publication history.

### Unresolved detail

Unit-specific publication is not yet confirmed. It should be decided during the communication and permission specification.

## 4. Module 2 — Resident, ownership and household management

### Purpose

Represent people, properties, ownership, tenancy, occupancy, and household membership without treating them as the same relationship.

### Required relationships

A person may be:

- An owner who lives in the unit.
- A non-resident owner.
- A tenant with an active occupancy period.
- A family member of an owner.
- A family member of a tenant.
- Associated with more than one unit through different authorized relationships.

Property ownership, tenancy, occupancy, account access, and household membership remain separate records so that renting, moving out, selling, and family changes do not corrupt historical property information.

### Confirmed household-member rule

An authorized person for a household can add a family member to that household.

The earlier proposal for each adult family member to maintain separate profile-visibility preferences is removed from this module. SocSync will not implement a per-family-member privacy preference workflow for household membership.

Adding a family member must capture only the information required for the enabled society services and account or identity process. General platform permissions still prevent unrelated residents and unauthorized staff from browsing household records.

### Household-member information

The detailed field list remains to be finalized. Likely operational fields include:

- Name.
- Relationship to the household.
- Unit association.
- Contact information if required for account access or emergency operations.
- Account status.
- Active or inactive household status.
- Start date and, where needed, end date.

### Acceptance rules

- An authorized household account can add a family member to its own unit.
- Adding a member does not change property ownership.
- Adding a member does not create a tenant record unless a separate tenancy is established.
- Unrelated residents cannot browse the household record.
- Society staff access follows their operational permission rather than a resident-configured visibility preference.

### Unresolved details

- Who may add family members besides an owner, such as an authorized tenant.
- Whether the society must approve or verify a newly added family member.
- The exact edit, removal, deactivation, invitation, and account-access lifecycle.
- Rules for minors and dependants.

## 5. Module 3 — Complaints and grievance redressal

### Purpose

Allow residents to report issues, track action, communicate with responsible personnel, and provide feedback while maintaining accountability for the submitter.

### Complaint categories

Initial categories may include water, common-area electricity, lifts, waste, plumbing, security, noise, parking, housekeeping, maintenance, and other society-related issues. Categories remain society-configurable.

### Lifecycle

```text
Submitted → Received → Assigned → In progress → Resolved → Resident review → Closed
                                      ↑              ↓
                                      └──── Reopened ┘
```

Cancellation, rejection, duplicate linkage, escalation, and closure reasons require explicit recorded transitions.

### Visibility modes

- **Private:** Visible to the submitter and authorized society personnel.
- **Area-visible:** Visible to authorized residents in selected towers or floors and to authorized society personnel.
- **Society-visible:** Visible to authorized society residents and authorized society personnel.

### Confirmed submitter-identity rule

For an area-visible or society-visible complaint, the submitter chooses whether other residents can see the submitter's identity.

The two resident-facing options are:

- Show my identity with this complaint.
- Hide my identity from other residents.

The selected identity setting must be shown clearly before submission.

An authorized society manager must always be able to identify the submitter, including when the complaint appears anonymous to residents. The system records the submitter account and relevant unit association internally. Public anonymity never means anonymity from authorized management.

This rule supports investigation of false, abusive, duplicate, or malicious complaints. Access to the internal submitter identity is permission-controlled and audited.

### Required complaint record

- Unique ticket reference.
- Submitter and unit association.
- Category, title, description, location, and affected scope.
- Visibility mode and resident-facing identity choice.
- Priority according to the final priority policy.
- Attachments and evidence.
- Assignment, SLA, status history, and escalation history.
- Resident-facing comments and internal management notes as separate channels.
- Resolution evidence, feedback, reopening, and closure history.

### Acceptance rules

- A manager can identify the submitter of every complaint they are authorized to manage.
- Residents cannot reveal the submitter of a publicly anonymous complaint through the API, export, notification, attachment metadata, or guessed identifier.
- A complaint with identity disclosure enabled displays the approved identity representation to its permitted audience.
- Retrying the same submission does not create duplicate complaints.
- Status and visibility changes remain traceable.
- Complaint feedback is linked to a completed complaint or service outcome.

## 6. Module 4 — Maintenance and work management

### Purpose

Manage work the society has approved or scheduled, whether it originates from a resident complaint, preventive maintenance, an inspection, or a management decision.

### Core functions

- Create planned, preventive, corrective, and emergency work orders.
- Link one or more complaints to a work order without merging their private content.
- Select affected towers and floors using Module 1's geographic scope.
- Record schedule, expected completion, responsible team, vendor, resident impact, progress, attachments, and costs where authorized.
- Publish targeted progress and disruption notices.
- Preserve a complete status and update timeline.
- Support rescheduling, holding, cancellation, completion, and verification with reasons.

### Baseline statuses

```text
Scheduled → Approved → In progress → On hold → Completed → Verified
```

Cancellation and rescheduling are recorded side transitions. Final transition permissions and approval rules remain to be specified.

### Dependencies

- Module 1 for affected locations and targeted publication.
- Module 3 for complaint-originated work.
- Module 5 for authorized cost and expense records.
- Module 12 for contracts, invoices, and completion documents.

## 7. Module 5 — Maintenance billing and financial transparency

### Purpose

Maintain private unit-level accounts while giving residents configurable visibility into aggregate society maintenance collections and funds.

### Individual unit ledger

Each eligible unit can have charges, outstanding balance, payments, transaction references, receipts, late fees, adjustments, refunds, and status.

Residents can see their own authorized unit ledger. Authorized finance personnel can access individual ledgers as required for their duties. Other residents cannot see another unit's individual ledger.

### Aggregate collection information

The platform calculates aggregate maintenance figures from the authoritative ledger. Relevant aggregate measures include:

- Total maintenance amount assessed for the selected period.
- Total amount collected.
- Total outstanding amount in aggregate.
- Collection rate.
- Society maintenance-fund balance when that metric is enabled and reconciled.
- Collection totals grouped by tower when tower-level display is enabled.

The final finance specification must define whether each number is period-based, cumulative, cash-based, accrual-based, reconciled, or provisional so that labels cannot mislead residents.

### Confirmed manager-controlled visibility

An authorized society manager configures how aggregate maintenance collection information is published to society residents. A finance role can change this setting only if a later permission specification explicitly delegates that manager capability.

Supported publication choices are:

1. Overall society aggregate only.
2. Tower-by-tower aggregate only.
3. Both overall society and tower-by-tower aggregates.
4. Aggregate collection visibility turned off.

The society-fund or society-amount visibility is independently configurable where the finance design separates it from collection totals.

When a collection or society-amount visibility setting is off, the corresponding resident section remains present and displays a neutral message such as:

> Society management has turned off visibility for this financial summary.

The settings interface includes an optional reason field. Publishing or changing the setting does not require a reason. If a reason is provided, it is displayed with the visibility message. If no reason is provided, only the neutral message is shown.

Visibility changes store the actor, timestamp, old value, new value, and optional reason in the audit history.

### Tower breakdown rules

- Tower totals contain aggregate billed and collected figures only.
- A tower breakdown does not identify individual units or residents.
- Residents see the granularity enabled by management for their society.
- The dashboard displays the reporting period and last calculation or reconciliation time.
- Published figures are computed from ledger data rather than manually typed summary numbers wherever possible.

### Expense transparency baseline

Authorized finance personnel can record expenses, vendor payments, budgets, repairs, emergency expenditure, invoices, and adjustments. Resident-facing expense publication rules remain to be detailed. Historical financial corrections must use traceable entries rather than silent deletion.

### Acceptance rules

- A resident cannot retrieve another unit's ledger.
- When overall visibility is enabled, residents see the overall calculated amount for the labeled period.
- When tower visibility is enabled, residents see calculated tower aggregates.
- When a visibility setting is disabled, residents see the disabled-visibility message rather than an empty or broken section.
- The optional reason appears only when management supplied one.
- Changing visibility never changes the underlying ledger.
- Every visibility change is audited.

## 8. Module 6 — Parking management

### Purpose

Manage society-owned, common, assigned, temporary, and guest parking according to configurable society rules.

### Core functions

- Parking-slot inventory and status.
- Unit, resident, or vehicle allocation according to society policy.
- Vehicle registration and approval.
- Multiple vehicles subject to configured limits.
- Guest and temporary parking permissions.
- Availability, disputes, violations, renewals, and allocation history.
- Operational parking views for authorized security personnel.

Owned parking and common parking require different allocation rules. Security access to vehicle and contact data follows the operational permissions defined with Module 7.

## 9. Module 7 — Visitor and security management

### Purpose

Support visitor authorization, entry and exit, resident contact, delivery handling, and security operations at society access points.

### Resident functions

- Pre-authorize a visitor.
- Create a time-bound visitor pass.
- Receive an arrival notification.
- Approve or reject an unexpected visitor.
- View authorized visit history associated with the household.

### Security functions

- Verify visitor authorization.
- Scan and validate QR visitor passes.
- Record entry, denial, and exit.
- Contact the relevant resident.
- Record unusual attempts according to society policy.
- Handle deliveries and emergency instructions.

### Confirmed contact-number requirement

Authorized security personnel must be able to view the contact numbers of the relevant unit's owner and tenant when performing visitor and entry operations.

Access is limited to the security person's assigned society and operational context. Contact access should be logged where practical. The interface clearly labels owner and tenant contacts so a guard knows whom they are calling.

### Confirmed QR visitor-pass system

A resident or authorized manager can create a visitor pass containing:

- Pass identifier.
- Society and destination unit reference.
- Visitor name or approved identifying label.
- Valid-from and valid-until time.
- Allowed entry count or reusable-pass rule.
- Pass status.
- Creator and creation time.

The displayed QR code contains an opaque, unguessable, signed or server-verifiable token. It must not expose the resident's phone number, full household details, or other unnecessary personal data directly in the QR payload.

When a guard scans the QR code:

1. The security interface sends the token to the backend.
2. The backend verifies authenticity, society, validity window, status, destination, and entry rule.
3. The guard sees a clear valid, expired, revoked, already used, or invalid result.
4. A valid pass displays the operational details and owner and tenant contact numbers for the destination unit.
5. The guard confirms entry rather than the scan alone automatically admitting the visitor.
6. The system records guard, gate, time, pass, result, and eventual exit.
7. The resident receives the configured arrival notification.

The pass can be revoked before expiry. One-time passes cannot be reused after confirmed entry unless an authorized exception is recorded. Manual lookup and resident confirmation provide a fallback when scanning or connectivity fails.

### Acceptance rules

- A QR pass for Society A cannot be validated at Society B.
- Expired, revoked, invalid, and already-consumed passes are visibly rejected.
- Security can see the relevant owner and tenant contacts during verification.
- A scan does not expose unrelated household or financial information.
- Entry and exit events are auditable.
- Guessing a pass identifier is not sufficient to create a valid pass.

## 10. Module 8 — Amenity and facility access

### Purpose

Support open access and controlled reservation of society facilities according to each facility's actual operating policy.

### Confirmed policy for ordinary sports facilities

The following facilities are open-use facilities during their normal opening hours unless the society explicitly configures a restriction:

- Badminton court.
- Basketball court.
- Gym area.
- Indoor games area.
- Sports ground.

During normal unrestricted opening hours, residents do not book these facilities through SocSync. The system displays opening hours and open-access status.

If a society has no time restriction for one of these facilities, it remains open to eligible residents according to society rules and no time-slot reservation is required.

### Time restriction and off-hours booking

If the society configures restricted hours or permits access outside normal opening hours, the society can enable an off-hours booking workflow.

That workflow can define:

- Eligible users.
- Bookable off-hours windows.
- Duration and advance-booking limits.
- Capacity or exclusivity rule.
- Booking fee.
- Cancellation and refund rule.
- Guest rule.
- Approval requirement.
- Facility-specific instructions.

When an off-hours booking requires a fee, the booking is not finally confirmed until the configured payment or authorized payment-state rule is satisfied. Until Module 14 is enabled, a society may use an authorized manual payment-status workflow if that behavior is explicitly specified.

### Other facilities

Facilities such as a clubhouse, party hall, community hall, guest room, or another resource that requires exclusive allocation may use ordinary slot booking. Each facility has its own policy type:

- Open access with no booking.
- Restricted access without booking.
- Off-hours booking.
- Standard slot booking.
- Approval-based booking.

### Confirmed booking-visibility rule

The person making a booking can choose the permitted visibility of their booking identity. The society manager defines the available visibility policy and always has operational access to the booker's identity.

The manager may configure options such as:

- Show only that the slot is unavailable.
- Show the booker's approved display name.
- Restrict booking details to management and the booking household.

The booker selects among the options permitted by society policy. A booker cannot make a booking more private or more public than the manager's configured boundaries allow.

### Acceptance rules

- An unrestricted badminton court during normal opening hours cannot be reserved or blocked through the booking system.
- An eligible resident can see that the facility is open access and view its hours.
- A society can configure an off-hours window and fee for the facility.
- Two users cannot obtain the same exclusive off-hours slot.
- Management can always identify the booker.
- Other residents see booking identity only according to the manager's policy and the booker's permitted choice.
- Changing a facility policy is audited and does not silently invalidate existing confirmed bookings.

## 11. Module 9 — Rental and occupancy management

### Purpose

Manage rental availability, tenant onboarding, occupancy periods, document verification, and access expiry without changing property ownership.

### Baseline functions

- Owner can mark a property available for rent to an approved audience.
- Interested users can request permitted details.
- Owner can initiate a prospective-tenant or tenancy workflow.
- Authorized management can verify required occupancy documents under society policy.
- Tenant access activates for the authorized occupancy period.
- Tenant access expires or is revoked when occupancy ends.
- Ownership remains attached to the property.
- Occupancy history is retained with controlled visibility.

The public marketplace scope, verification requirements, deposits, brokerage, and legal-document workflows are not confirmed.

## 12. Module 10 — Messaging, announcements and notifications

### Purpose

Deliver structured communication linked to society operations.

### Communication types

- Society-wide announcements.
- Tower and floor announcements using Module 1 targeting.
- Maintenance and outage updates.
- Private manager-resident communication.
- Complaint-specific conversation.
- Emergency notifications.
- Event notices.
- In-app, web-push, email, and future approved external delivery channels.

Each publication needs an audience, category, publisher, publication time, optional schedule, optional expiry, and delivery history. Unrestricted person-to-person chat is not part of the current baseline.

## 13. Module 11 — Events and community engagement

### Purpose

Coordinate society events, participation, volunteers, and optional contributions.

### Baseline functions

- Event creation, schedule, location, organizer, audience, and capacity.
- Resident registration and cancellation.
- Volunteer registration.
- Event notices and reminders.
- Optional contribution collection and transparency settings.
- Participation and post-event feedback.

Voluntary event contributions remain distinct from mandatory maintenance charges. Contribution collection depends on Module 14 or a separately specified manual workflow.

## 14. Module 12 — Documents and society records

### Purpose

Provide controlled, versioned access to society records.

### Baseline categories

- Bylaws, rules, notices, and circulars.
- Meeting minutes and approved budgets.
- Maintenance and audit statements.
- Vendor agreements and work-completion records.
- Emergency procedures.
- Other configured document categories.

Each document needs classification, permitted audience, version history, publication status, effective date, and retention treatment. Uploading a document does not automatically make it resident-visible.

## 15. Module 13 — Utility services

### Purpose

Reserve a disabled-by-default integration boundary for electricity bills, gas recharge, and later approved utilities.

### Initial behavior

- Society can enable or disable the module.
- No utility credentials or account information are collected while the module is disabled.
- Provider-specific logic is isolated behind adapters.
- The interface can remain absent until a real provider integration is enabled.

Future functions may include bill viewing, recharge, reminders, consumption history, and payment through an authorized provider. No provider is selected.

## 16. Module 14 — Payment integration

### Purpose

Provide a future integration layer for approved charges without SocSync storing card credentials, UPI PINs, or banking passwords.

### Potential payment uses

- Maintenance payments.
- Amenity and off-hours booking fees.
- Event contributions.
- Other society-approved charges.
- Receipts, refunds, failed-payment handling, and reconciliation.

Payment-provider callbacks must be authenticated, idempotent, and reconciled. Ledger credit occurs once even if a provider repeats a callback. The payment provider, settlement model, refund authority, and regulatory responsibilities remain unselected.

## 17. Module 15 — Resident feedback, surveys and governance

### Purpose

Collect structured resident feedback and community input.

### Baseline functions

- Service and completed-work feedback.
- Resident satisfaction surveys.
- Suggestions and proposed improvements.
- Polls and meeting-agenda input.
- Community participation records.

Feedback eligibility should be tied to an actual service, work order, complaint, booking, or event where appropriate. Moderation and audit rules are required. Informal platform polls cannot be presented as legally binding elections or statutory decisions unless separate legal and governance requirements are confirmed.

## 18. Cross-module relationships

| Source | Destination | Relationship |
|---|---|---|
| Module 1 | Modules 3, 4 and 10 | Location hierarchy and targeted audiences |
| Module 2 | Modules 3, 5, 7, 8 and 9 | Person, unit, household and occupancy context |
| Module 3 | Module 4 | Complaint can generate or link to a work order |
| Module 4 | Modules 5 and 12 | Work costs, vendors, invoices and completion documents |
| Module 5 | Module 14 | Maintenance payments and reconciliation |
| Module 7 | Modules 2 and 9 | Owner and tenant contacts and active occupancy |
| Module 8 | Module 14 | Off-hours and other booking fees |
| Module 9 | Modules 2 and 7 | Tenant activation, expiry and security contact data |
| Module 10 | All operational modules | Notifications and structured communication |
| Module 11 | Module 14 | Optional event contributions |
| Module 12 | All modules | Controlled supporting records and evidence |

## 19. Confirmed overrides from the product owner

| ID | Module | Confirmed override |
|---|---:|---|
| MOD-OVR-001 | 1 | Managers can target published information to the whole society, selected towers, or selected floors. |
| MOD-OVR-002 | 2 | Authorized household users can add family members; per-family-member privacy preference controls are removed from this module. |
| MOD-OVR-003 | 3 | Public or area-visible complainants choose resident-facing identity disclosure; authorized managers always know the submitter. |
| MOD-OVR-004 | 5 | Management controls whether aggregate collections are shown overall, by tower, both ways, or hidden. Hidden sections show a management-disabled message and an optional reason. |
| MOD-OVR-005 | 7 | Authorized security personnel can see the relevant owner and tenant phone numbers. Visitor QR passes use server verification and auditable entry and exit. |
| MOD-OVR-006 | 8 | Listed sports facilities are open access during unrestricted normal hours. Booking applies only under configured restrictions, including fee-based off-hours access. Booking identity visibility follows manager policy and the booker's permitted choice. |

## 21. Next requirements work

The `docs/requirements/` set now provides the initial prototype-level role, functional, non-functional, business-rule, use-case and acceptance specifications. Before database or interface design, resolve the blocking open decisions and validate the permission matrix with the product owner and relevant domain reviewers. Detailed requirements for non-MVP modules remain progressive and shall be elaborated before those modules are selected for a release. Further work includes:

- Actors and permissions.
- Preconditions and state transitions.
- Field-level data requirements.
- Business rules and exceptions.
- Notifications and automation.
- Audit and retention requirements.
- Error and recovery behavior.
- Acceptance criteria and test scenarios.
- MVP, later-release, and excluded scope.

