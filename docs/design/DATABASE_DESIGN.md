# SocSync Database Design

**Version:** 0.1 logical relational design  
**Status:** Drizzle source and generated migrations cover identity, tenant roles/permissions, society structure, household, announcements, complaints, work orders, maintenance finance, visitor passes, amenities, notifications and audit records. Migrations are generated but have not been applied; remaining entities below are design proposals.
**Database/ORM:** PostgreSQL + Drizzle ORM; PostgreSQL is the durable source of truth.

## 1. Design principles

1. Normalize people, memberships, properties, ownership, occupancy, household membership, financial events, policy and histories into separate relations.
2. Every tenant-owned table has `society_id NOT NULL`; `societies.id` is the root tenant key. Global `users`, `profiles` and permission definitions are platform identity/catalogue records, not tenant-owned. Access to them in a tenant context is only through an authorized membership relation.
3. Add `UNIQUE (society_id, id)` and composite foreign keys on tenant rows so records cannot reference another society's records.
4. Use explicit FK constraints, checks, unique constraints and transactions. Avoid polymorphic references except for append-only audit metadata where enforcing a resource FK across domains is impractical.
5. Store money as integer minor units plus ISO currency (prototype currency INR); do not use floating point. Exact currency/rounding policy must be confirmed before real finance data.
6. Store timestamps as `timestamptz` in UTC. Render in society/user timezone; society timezone defaults remain configured data, not a DB server timezone.
7. Store state transitions and financial corrections as new history/ledger events. Do not silently overwrite or delete audit-relevant facts.
8. Generate migrations with Drizzle Kit from reviewed schema definitions and commit versioned SQL migrations. Never manually mutate a production database schema.

## 2. Shared column conventions

Tenant root `societies`: `id uuid primary key`, `name`, `status`, `timezone`, `currency_code`, operational contact/settings JSON only for non-relational low-risk configuration, `created_at`, `updated_at`.

Tenant-owned tables generally include:

```text
id uuid primary key
society_id uuid not null references societies(id)
created_at timestamptz not null
created_by_membership_id uuid null
updated_at timestamptz not null (mutable records only)
UNIQUE (society_id, id)
```

Use `(society_id, related_id)` composite foreign keys, even if a direct FK also exists. Append-only event/history tables omit `updated_at` and reject UPDATE/DELETE through DB privileges/triggers. `created_by` is nullable only for system-generated events and those carry a typed system actor in audit context.

## 3. Entity and field design

The following is the logical prototype schema. Field names/types are design targets; nullable and retention details require review.

### 3.1 Identity, tenant and authorization

| Table | Key fields and constraints |
|---|---|
| `users` (global) | `id`, unique normalized `login_identifier`, `password_hash` nullable only if external identity is selected, `status`, `created_at`, `last_login_at`. Never return hash. Account uniqueness policy TBD. |
| `profiles` (global) | `user_id` PK/FK, `display_name`, `legal_name` optional, contact fields protected at rest, locale, created/updated timestamps. PII visibility is always membership/permission checked. Cross-society profile sharing/export policy TBD. |
| `societies` | Tenant root described above; unique `slug` for routing within platform; no society ID column on root itself. |
| `memberships` | `id`, `society_id`, `user_id`, `status`, `member_type`, `joined_at`, optional `ended_at`; unique `(society_id,user_id)` for the proposed single membership; composite unique `(society_id,id)`, FK to users. Multiple profile/unit relations are separate. |
| `permissions` (global catalogue) | `id`, unique `code`, `resource`, `action`, `description`; seeded system catalogue, not directly granted to users. |
| `society_roles` | `id`, `society_id`, `code`, `name`, `is_system_role`, `status`; unique `(society_id,code)` and `(society_id,id)`. Default role templates may be copied into a tenant, not shared mutable role records. |
| `role_permissions` | `society_id`, `role_id`, `permission_id`; composite PK/FKs; optional `effect` only if explicit deny semantics are later approved. Prototype uses grants plus deny-by-default, no arbitrary deny override. |
| `membership_role_assignments` | `id`, `society_id`, `membership_id`, `role_id`, `scope_type` (`society/building/floor/unit`), nullable `building_id/floor_id/unit_id`, `valid_from`, `valid_until`, `assigned_by_membership_id`, `status`; checks enforce exactly one valid scope path and same-society composite FKs. Assignment history is append-only or versioned. |
| `platform_role_assignments` | Global `user_id`, platform role code, status, grant/revocation timestamps and actor; no tenant content grant. A separate support-access table is required if break-glass is approved. |

### 3.2 Society structure, household and occupancy

| Table | Key fields and constraints |
|---|---|
| `buildings` | `id`, `society_id`, `name`, `code`, `status`; unique `(society_id,code)`, `(society_id,id)`. A building represents a tower/building. |
| `floors` | `id`, `society_id`, `building_id`, `label`, `sort_order`, `status`; composite FK `(society_id,building_id)`; unique `(society_id,building_id,id)` and `(society_id,building_id,label)`. |
| `units` | `id`, `society_id`, `building_id`, `floor_id`, `unit_number`, `status`; composite FK `(society_id,building_id,floor_id) -> floors(society_id,building_id,id)` guarantees floor/tower association; unique `(society_id,building_id,unit_number)`. |
| `common_areas` | `id`, `society_id`, optional `building_id/floor_id`, `name`, `area_type`, `status`; location must belong to same society. |
| `households` | `id`, `society_id`, `unit_id`, optional `occupancy_period_id` (decision pending), `status`; composite unit FK. Cardinality of active household per unit is unresolved. |
| `household_members` | `id`, `society_id`, `household_id`, `membership_id`, `relationship`, `status`, `start_at`, optional `end_at`, `created_by_membership_id`; unique active relationship policy TBD. No privacy preference field. |
| `ownership_records` | `id`, `society_id`, `unit_id`, `owner_membership_id`, `ownership_share` optional, `valid_from`, `valid_until`, `status`, source/reference; independent from occupancy. Ownership-share rules TBD. |
| `occupancy_periods` | `id`, `society_id`, `unit_id`, `primary_membership_id`, `occupancy_type` (`owner_resident/tenant/other-approved`), `valid_from`, `valid_until`, `status`; unique/overlap prevention policy TBD. Does not mutate ownership. |

### 3.3 Announcements

| Table | Key fields and constraints |
|---|---|
| `announcements` | `id`, `society_id`, `publisher_membership_id`, `category`, `title`, `body`, `status` (`draft/published/cancelled`), `published_at`, optional `scheduled_at/expires_at`, `archive_visibility`, `created_at`; published changes have history. |
| `announcement_audiences` | `id`, `society_id`, `announcement_id`, `scope_type` (`society/building/floor`), nullable `building_id`, nullable `floor_id`; checks enforce one scope; for floor, `(society_id,building_id,floor_id)` references the matching triple in `floors`. No unit scope. |
| `announcement_recipients` | `society_id`, `announcement_id`, `membership_id`, `resolved_at`, `delivery_state`; PK on society/announcement/membership; publication snapshot may store eligible recipient IDs. Retention and re-target policy TBD. |
| `announcement_revisions` | `id`, `society_id`, `announcement_id`, `revision_number`, changed fields or content snapshot, actor, timestamp, correction/cancellation reason optional; append-only. |

### 3.4 Complaints and work

| Table | Key fields and constraints |
|---|---|
| `complaints` | `id`, `society_id`, unique `ticket_number`, `submitter_membership_id`, `unit_id`, `category_id`/category code, `title`, `description`, `location_type`, optional building/floor/common-area IDs, `visibility` (`private/area/society`), `identity_visibility` (`show/hide` for resident-visible complaints), `status`, `priority` TBD, `assigned_to_membership_id`, `submitted_at`, `resolved_at`, `closed_at`. Ensure submitter/unit/location all tenant-consistent. |
| `complaint_comments` | `id`, `society_id`, `complaint_id`, `author_membership_id`, `body`, `visibility` (`resident/internal`), `created_at`, optional attachment reference. Immutable after posting except approved correction appended separately. |
| `complaint_status_history` | `id`, `society_id`, `complaint_id`, `from_status`, `to_status`, `actor_membership_id`, `reason`, `changed_at`; append-only. |
| `complaint_feedback` | `id`, `society_id`, `complaint_id`, `submitter_membership_id`, rating/comment, created_at; one current response or feedback history is open. |
| `work_orders` | `id`, `society_id`, `work_order_number`, `title`, `description`, `origin_type`, optional `complaint_id`, location refs, `status`, `priority`, `created_by_membership_id`, `scheduled_at`, `expected_completion_at`, `completed_at`, audience configuration. Composite links preserve complaint scope. |
| `work_order_assignees` | `society_id`, `work_order_id`, `membership_id`, `assignment_role`, `assigned_at`, `ended_at`; composite key/FKs. |
| `work_order_updates` | `id`, `society_id`, `work_order_id`, `author_membership_id`, `status`, `message`, `audience`, `completion_details`, created_at; append-only timeline. |

### 3.5 Maintenance finance

| Table | Key fields and constraints |
|---|---|
| `maintenance_periods` | `id`, `society_id`, `label`, `starts_on`, `ends_on`, `currency_code`, `status`; unique tenant period key and non-overlap policy TBD. |
| `maintenance_charges` | `id`, `society_id`, `period_id`, `unit_id`, `charge_type`, `amount_minor`, currency, `assessed_at`, `status`, source; this is assessed amount, not collected cash. |
| `maintenance_payments` | `id`, `society_id`, `charge_id`, `amount_minor`, currency, `payment_state`, `received_at`, `reference`, `recorded_by_membership_id`, `source_type`; prototype synthetic/manual only, no gateway. |
| `maintenance_expenses` | `id`, `society_id`, optional `work_order_id`, payee/vendor reference, category, amount_minor/currency, `incurred_on`, `approval_state`, `recorded_by`, optional private document ref; publication not inferred. |
| `society_fund_entries` | `id`, `society_id`, `entry_type` (credit/debit/adjustment), amount_minor/currency, effective_at, source/reference, reconciliation state, recorded_by; actual balance is derived from reconciled entries, not a free-form summary field. |
| `financial_visibility_settings` | `society_id` PK/FK, `collection_visibility` (`overall/tower/both/hidden`), `fund_visible` bool, optional `collection_disabled_reason`, optional `fund_disabled_reason`, `updated_by_membership_id`, `updated_at`, `version`; changes also write audit event. |

Tower aggregates are derived by joining charges/payments to unit/building and grouped on the reporting period. Society fund aggregate is separate from assessed/collected/outstanding. Do not persist a denormalized total unless it is a cache with source version and reproducible computation.

### 3.6 Visitor and security

| Table | Key fields and constraints |
|---|---|
| `visitor_passes` | `id`, `society_id`, `destination_unit_id`, `created_by_membership_id`, visitor display label (minimal), `token_hash`, `valid_from`, `valid_until`, `usage_limit`, `usage_count`, `status`, `revoked_at`, `created_at`; unique token hash, composite tenant FKs. Store token hash, not raw bearer token. |
| `visitor_visits` | `id`, `society_id`, `pass_id`, `guard_membership_id`, `gate_id`/gate label, `event_type` (`scan_valid/scan_denied/entry/exit/manual_check`), event result/reason, `occurred_at`, idempotency/scan reference; append-only. Entry uniqueness for one-time pass is transactionally enforced. |

Pass validation and consumption must use a DB transaction/row lock or equivalent atomic update with a conditional status/usage check. An expired pass is invalid even if background expiry has not run.

### 3.7 Vehicles and parking (later/non-MVP)

| Table | Key fields and constraints |
|---|---|
| `vehicles` | `id`, `society_id`, `responsible_membership_id`, vehicle type, registration identifier (encrypted/masked as needed), status, created_at; unique registration policy per tenant TBD. |
| `parking_slots` | `id`, `society_id`, optional building/common-area reference, `slot_code`, `slot_type` (`owned/common/guest`), status; unique tenant slot code. |
| `parking_allocations` | `id`, `society_id`, `slot_id`, `unit_id`, optional `vehicle_id`, valid period, allocation status, created_by; overlap/exclusivity constraint according to approved policy. |

### 3.8 Amenities and bookings

| Table | Key fields and constraints |
|---|---|
| `amenities` | `id`, `society_id`, optional building/common area, `name`, `amenity_type`, `policy_type` (`open_access/restricted/off_hours_booking/standard_booking/approval_booking`), `status`. |
| `booking_policies` | `id`, `society_id`, `amenity_id`, version, normal opening schedule/timezone, restricted windows, off-hours windows, duration/advance limits, capacity/exclusivity, fee_minor/currency if any, approval_required, identity_visibility_policy, effective_from/until, status. |
| `bookings` | `id`, `society_id`, `amenity_id`, `policy_id`, `booker_membership_id`, start/end, `status` (`requested/pending_payment/confirmed/cancelled/rejected/completed`), fee_state, resident_identity_choice, created_at; overlap exclusion/transaction rule based on exclusive/capacity policy. |
| `booking_status_history` | `id`, `society_id`, `booking_id`, from/to status, actor, reason, timestamp; append-only. |

Open-access sports usage during unrestricted hours creates no booking row. The booking policy version is captured to explain decisions for existing bookings.

### 3.9 Notifications, files, audit and outbox

| Table | Key fields and constraints |
|---|---|
| `notifications` | `id`, `society_id`, `recipient_membership_id`, `event_type`, minimal resource reference, display state, created_at/read_at; no hidden identity fields in resident payload. |
| `notification_deliveries` | `id`, `society_id`, `notification_id`, channel, state, attempt_count, next_attempt_at, delivered_at, safe error code; provider payload secrets excluded. |
| `private_file_metadata` | `id`, `society_id`, object key, owner resource reference, classification, content type/size/checksum, scan state, uploader, created_at; object key is never public. Upload policy is TBD. |
| `audit_records` | `id`, `society_id`, actor user/membership reference, action, resource_type/id, correlation_id, timestamp, safe before/after delta JSON, reason; append-only, access limited. |
| `outbox_events` | `id`, `society_id`, event_type, aggregate_type/id, safe versioned payload/reference, occurred_at, published_at, attempts, state; committed with business transaction and deduplicated by event ID. |

## 4. Referential integrity constraints

1. Every tenant table has `society_id NOT NULL` and `UNIQUE (society_id,id)`.
2. Every tenant-to-tenant FK includes `society_id`, e.g. `FOREIGN KEY (society_id, floor_id) REFERENCES floors(society_id,id)`.
3. Tenant-owned row's actor, role, membership, unit, announcement, complaint, work order, visit, and booking references use composite society keys.
4. Tower/floor audience requires `floor.building_id = audience.building_id` in same tenant; model this through a matching composite unique/FK where practical and a DB check/trigger only if necessary.
5. Role scope consistency: society scope has no location keys; building scope has only building; floor scope has building+floor; unit scope has unit (and any parent consistency validated by FK).
6. `amount_minor >= 0` for amount fields where negative values are disallowed; refunds/adjustments use explicit types rather than negative ambiguity.
7. `valid_until > valid_from`; booking end > start; period end >= start; statuses are constrained to enumerated values.
8. One-time pass admission and exclusive booking overlap constraints must be transaction-safe under concurrency.
9. Audit and history rows are append-only at application and database permission levels.

## 5. Indexing plan

Initial indexes (validate with actual queries):

- All tenant tables: B-tree `(society_id,id)` unique; common listing `(society_id,status,created_at DESC)`.
- Memberships: unique `(society_id,user_id)`; lookup `(user_id,status)`.
- Buildings/floors/units: `(society_id,building_id)`, `(society_id,floor_id)`, unique codes/numbers by parent.
- Audience: `(society_id,announcement_id)`, `(society_id,building_id,floor_id)`; recipients `(society_id,membership_id,announcement_id)`.
- Complaints/work: `(society_id,status,created_at DESC)`, `(society_id,assigned_to_membership_id,status)`, `(society_id,unit_id,created_at DESC)`.
- Finance: `(society_id,period_id,unit_id)`, `(society_id,received_at)`, `(society_id,incurred_on)`; prevent resident-wide ledger query from omitting tenant/unit predicates in repository APIs.
- Passes: unique `token_hash`; `(society_id,status,valid_until)`; visits `(society_id,pass_id,occurred_at)`.
- Bookings: `(society_id,amenity_id,start_at,end_at,status)` with database-specific range/exclusion mechanism to be validated.
- Notifications: `(society_id,recipient_membership_id,created_at DESC,read_at)`.
- Audit: `(society_id,resource_type,resource_id,occurred_at DESC)` and `(society_id,actor_membership_id,occurred_at DESC)`.
- Outbox: partial index on ready/unpublished rows and unique event ID.

Avoid indexing raw sensitive values or high-cardinality fields without a justified query and privacy review.

## 6. PostgreSQL Row-Level Security design

RLS is defense in depth alongside composite keys and service authorization:

- Enable and `FORCE ROW LEVEL SECURITY` on tenant-owned tables.
- Application DB role is neither table owner nor superuser and has no `BYPASSRLS` privilege.
- Every transaction that touches tenant data sets verified `app.society_id` using transaction-local state (`SET LOCAL`); pooled connections must not retain tenant context after commit/rollback.
- Policies fail closed if tenant context is absent and compare row `society_id` to the transaction context.
- Global `users`, `profiles` and `permissions` need separate access policy; profile reads are joined through authorized membership and application policy, not unrestricted global search.
- Platform workers use explicit narrowly privileged roles; no worker bypasses RLS merely because it runs in background.
- Migration role is separate from runtime role. Migration and admin paths are audited and unavailable to society-facing requests.
- Test direct SQL paths, transactions, pool reuse, rollback, worker contexts, and attempts to change session context before trusting the policy.

Exact RLS policy syntax and test approach are a Phase 3 implementation proof-of-concept and must be reviewed before schema freeze.

## 7. Deletion, retention and change history

No retention duration is approved. Until specified, design records for configurable retention where appropriate and preserve finance, audit, complaint and visit histories from cascade deletion. Use status/deactivation for memberships and units rather than deleting referenced history. Account deletion/anonymization across shared profiles and multiple societies requires a data-lifecycle decision. Object storage deletion must follow metadata authorization and retention rules.

## 8. Drizzle implementation conventions (design only)

- Define UUID, timestamp, money, enums/check constraints and composite FKs in Drizzle schema files with matching generated SQL migration assertions.
- Keep one `db` transaction context in each application use case; include tenant context setup and audit/outbox operations.
- Do not expose generic repositories that allow callers to omit tenant predicates.
- Use parameterized query builders; reviewed SQL is allowed for RLS, constraints, aggregates or PostgreSQL-specific concurrency mechanisms where Drizzle abstractions do not cover them.
- Generate and review migrations; check for tenant-key omissions and destructive operations before apply.

No migration, database schema, or application code has been created by this design document.

