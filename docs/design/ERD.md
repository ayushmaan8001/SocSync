# SocSync Entity Relationship Diagram

**Version:** 0.1 logical design  
**Status:** Proposed; validate against Phase 2 decisions before schema implementation.  
**Notation:** `PK` primary key, `FK` foreign key, `UK` unique key. Every table below described as tenant-owned has a `society_id` and tenant-consistent composite foreign keys.

## 1. Logical ERD

```mermaid
erDiagram
  SOCIETIES ||--o{ MEMBERSHIPS : contains
  USERS ||--o| PROFILES : has
  USERS ||--o{ MEMBERSHIPS : joins
  SOCIETIES ||--o{ BUILDINGS : contains
  BUILDINGS ||--o{ FLOORS : contains
  FLOORS ||--o{ UNITS : contains
  SOCIETIES ||--o{ SOCIETY_ROLES : defines
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : grants
  SOCIETY_ROLES ||--o{ ROLE_PERMISSIONS : includes
  MEMBERSHIPS ||--o{ MEMBERSHIP_ROLE_ASSIGNMENTS : receives
  SOCIETY_ROLES ||--o{ MEMBERSHIP_ROLE_ASSIGNMENTS : assigned
  BUILDINGS ||--o{ MEMBERSHIP_ROLE_ASSIGNMENTS : scope
  FLOORS ||--o{ MEMBERSHIP_ROLE_ASSIGNMENTS : scope
  UNITS ||--o{ MEMBERSHIP_ROLE_ASSIGNMENTS : scope
  UNITS ||--o{ HOUSEHOLDS : hosts
  HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERS : includes
  MEMBERSHIPS ||--o{ HOUSEHOLD_MEMBERS : linked
  MEMBERSHIPS ||--o{ OWNERSHIP_RECORDS : owns
  UNITS ||--o{ OWNERSHIP_RECORDS : owned
  MEMBERSHIPS ||--o{ OCCUPANCY_PERIODS : occupies
  UNITS ||--o{ OCCUPANCY_PERIODS : occupied
  SOCIETIES ||--o{ ANNOUNCEMENTS : publishes
  MEMBERSHIPS ||--o{ ANNOUNCEMENTS : publisher
  ANNOUNCEMENTS ||--o{ ANNOUNCEMENT_AUDIENCES : targets
  ANNOUNCEMENTS ||--o{ ANNOUNCEMENT_RECIPIENTS : snapshots
  MEMBERSHIPS ||--o{ ANNOUNCEMENT_RECIPIENTS : receives
  SOCIETIES ||--o{ COMPLAINTS : owns
  MEMBERSHIPS ||--o{ COMPLAINTS : submits
  COMPLAINTS ||--o{ COMPLAINT_COMMENTS : has
  MEMBERSHIPS ||--o{ COMPLAINT_COMMENTS : writes
  COMPLAINTS ||--o{ COMPLAINT_STATUS_HISTORY : transitions
  COMPLAINTS ||--o| COMPLAINT_FEEDBACK : receives
  SOCIETIES ||--o{ WORK_ORDERS : owns
  COMPLAINTS o|--o{ WORK_ORDERS : linked
  WORK_ORDERS ||--o{ WORK_ORDER_UPDATES : records
  MEMBERSHIPS ||--o{ WORK_ORDER_ASSIGNEES : assigned
  WORK_ORDERS ||--o{ WORK_ORDER_ASSIGNEES : has
  SOCIETIES ||--o{ MAINTENANCE_PERIODS : defines
  MAINTENANCE_PERIODS ||--o{ MAINTENANCE_CHARGES : assesses
  UNITS ||--o{ MAINTENANCE_CHARGES : charged
  MAINTENANCE_CHARGES ||--o{ MAINTENANCE_PAYMENTS : settled_by
  SOCIETIES ||--o{ MAINTENANCE_EXPENSES : records
  SOCIETIES ||--|| FINANCIAL_VISIBILITY_SETTINGS : configures
  SOCIETIES ||--o{ SOCIETY_FUND_ENTRIES : tracks
  SOCIETIES ||--o{ VISITOR_PASSES : issues
  MEMBERSHIPS ||--o{ VISITOR_PASSES : creates
  UNITS ||--o{ VISITOR_PASSES : destination
  VISITOR_PASSES ||--o{ VISITOR_VISITS : logs
  MEMBERSHIPS ||--o{ VISITOR_VISITS : guard_action
  SOCIETIES ||--o{ VEHICLES : registers
  MEMBERSHIPS ||--o{ VEHICLES : responsible
  SOCIETIES ||--o{ PARKING_SLOTS : defines
  PARKING_SLOTS ||--o{ PARKING_ALLOCATIONS : allocated
  VEHICLES ||--o{ PARKING_ALLOCATIONS : assigned
  SOCIETIES ||--o{ AMENITIES : defines
  AMENITIES ||--o{ BOOKING_POLICIES : governs
  AMENITIES ||--o{ BOOKINGS : reserves
  MEMBERSHIPS ||--o{ BOOKINGS : books
  SOCIETIES ||--o{ NOTIFICATIONS : contains
  MEMBERSHIPS ||--o{ NOTIFICATIONS : recipient
  SOCIETIES ||--o{ AUDIT_RECORDS : owns
  USERS ||--o{ AUDIT_RECORDS : actor
  SOCIETIES ||--o{ OUTBOX_EVENTS : scopes
```

`USERS`, `PROFILES`, and the global `PERMISSIONS` catalogue are platform identity/reference records. All other entities in the diagram are tenant-owned or tenant-scoped and must contain `society_id`, including join, audience, history, assignment, settings, event, notification, and outbox tables. Global users/permissions must never be exposed by global ID alone.

## 2. Tenant boundary and key strategy

- Tenant tables use UUID primary keys and `society_id NOT NULL`.
- Tenant-owned records expose `UNIQUE (society_id, id)` so child tables can use composite references.
- Child relationships use composite FKs such as `(society_id, unit_id) -> units(society_id, id)`. This prevents a row in Society A from referencing a unit in Society B even if application code is wrong.
- Membership relationships use `(society_id, membership_id)` composite references; role assignments additionally use `(society_id, role_id)`.
- `users.id` is global. A tenant row references the corresponding `membership_id`, which binds the person and user to a society.
- Audience rows store `scope_type` plus exactly one relevant building/floor reference and enforce same-tenant composite FKs; a floor audience stores both `building_id` and `floor_id` and verifies parent match.
- RLS is a second enforcement layer; it does not replace composite FKs or service authorization.

## 3. Tenant-scoped entity inventory

| Area | Tenant-owned entities |
|---|---|
| Society structure | societies (tenant root), buildings, floors, units, common_areas |
| People and access | memberships, society_roles, role_permissions, membership_role_assignments, households, household_members, ownership_records, occupancy_periods |
| Announcements | announcements, announcement_audiences, announcement_recipients |
| Complaints | complaints, complaint_comments, complaint_status_history, complaint_feedback |
| Work | work_orders, work_order_updates, work_order_assignees |
| Finance | maintenance_periods, maintenance_charges, maintenance_payments, maintenance_expenses, financial_visibility_settings, society_fund_entries |
| Security | visitor_passes, visitor_visits |
| Parking (later) | vehicles, parking_slots, parking_allocations |
| Amenities | amenities, booking_policies, bookings |
| Delivery/trace | notifications, notification_deliveries, audit_records, outbox_events, private_file_metadata |

The `societies` row is the tenant root and carries its own primary key. Platform-level users and permission catalogues are not tenant-owned; permissions are assigned only through tenant-bound role-permission records.

## 4. Relationship notes

- A society has many buildings; a floor belongs to one building; a unit belongs to one floor. Building represents tower/building.
- A unit may have a household record and separate ownership and occupancy history rows. Household membership does not imply property ownership or tenancy.
- A user can have memberships in multiple societies. Authorization is always evaluated through the active membership in the requested society.
- Role assignment has an optional resource scope: society, building, floor or unit. Scope columns are constrained so only valid scope identifiers are populated.
- Announcement audience and audience-recipient snapshot are separate: the first records intended geographic rule; the second records membership resolution at publication time.
- Complaint comments distinguish resident-visible from management-only visibility. Complaint submitter ID stays on the complaint; hidden identity is projected out of resident responses.
- Work order assignment and work update records are separate to preserve responsible personnel and history.
- Maintenance charges, payments, expenses and fund entries are separate tables, preventing an ambiguous generic amount from mixing unlike financial concepts.
- Financial visibility settings are one row per society, with independent collection visibility mode and fund visibility, plus optional reasons and update audit.
- Visitor pass validity/revocation is separate from visit events. A pass can have multiple attempts/events; a one-time successful admission is guarded by a unique/transactional consumption rule.
- Amenity configuration is separate from policy and bookings so open-access sports and reservation-only resources do not share an implicit booking rule.
- Audit rows refer to tenant resource type and ID without polymorphic FK guarantees; they store resource identifiers and safe metadata, not raw secrets.

## 5. ERD decisions still open

- Whether one unit may have multiple active households, and whether a household is per unit or per occupancy period.
- Exact identity model for people who are owners, tenants, and family members across multiple units/societies.
- Whether memberships are one per user/society or multiple role-bearing profiles per unit.
- User/profile PII ownership and data export/deletion behavior across multiple societies.
- Complaint status history and feedback cardinality (prototype assumes one current feedback record per complaint; revisions may require feedback history).
- Monetary precision/currency/period rules and reconciliation source for society fund.
- Attachment entity and retention requirements before any upload capability is built.
- Visitor pass reusable-entry model and whether a guest pass needs a visit record before gate scan.
- Booking collision constraints for variable capacity versus exclusive slots.

These decisions are also tracked in `BUSINESS_RULES.md` and `DATABASE_DESIGN.md`; they must be resolved before migrations are authored.
