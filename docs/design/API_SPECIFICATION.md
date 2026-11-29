# SocSync REST API Specification

**Version:** 0.1 contract design  
**Status:** Contract baseline with backend priorities P1-P10 implemented in source; database-backed behavior and wider design endpoints remain unverified or proposed.
**Base path:** `/api/v1`  
**Transport:** JSON REST over HTTPS; optional authenticated WebSocket invalidation events.  
**Detailed permissions:** `docs/requirements/ROLE_PERMISSION_MATRIX.md`; functional behavior: `docs/requirements/FUNCTIONAL_REQUIREMENTS.md`.

## 1. Contract conventions

- NestJS controllers on Fastify expose versioned resource routes. OpenAPI is generated and published from explicit request/response schemas using the confirmed Nest Swagger integration.
- Success uses `{ "data": ..., "meta": ... }`; list endpoints use cursor pagination and `meta.nextCursor`.
- Errors use `application/problem+json` with stable `type`, `title`, `status`, `code`, optional safe `detail`, `requestId`, and optional field `errors`.
- Timestamps are ISO 8601 UTC. Money uses integer minor units plus currency code; no floats.
- Mutating requests require CSRF token when authenticated by cookie and `Idempotency-Key` for eligible creates/transitions.
- Every business route except login/CSRF bootstrap and health checks requires a valid session cookie; every cookie-authenticated unsafe method also requires the CSRF header.
- Society path identifiers are selectors, not authorization. Server resolves membership/role and compares all records to verified tenant scope.
- Client receives only role-filtered response projections; never serialize ORM entities directly.
- No endpoint returns hidden complaint identity to residents or another household's individual ledger.

## 2. Authentication and shared endpoint behavior

The proposed first-party design uses an opaque server-side session cookie. See `SECURITY_ARCHITECTURE.md`; identity provider choice remains open.

| Method and path | Auth | Permission / behavior |
|---|---|---|
| `GET /auth/csrf` | Anonymous or session | Set/return CSRF token bound to the session; no sensitive data. |
| `POST /auth/login` | Anonymous + CSRF | Validate identifier/password; rate limited; rotate session ID on success. |
| `POST /auth/logout` | Session + CSRF | Revoke server-side session and clear cookie. |
| `GET /auth/session` | Session | Return current safe user projection and memberships/roles available to the user. |
| `POST /auth/societies/{societyId}/activate` | Session + CSRF | Select an active membership; server validates membership. Demo-only role selector must map to fixed test identities. |

The current browser prototype's `GET /auth/session` response also returns the session-bound CSRF token alongside the safe user projection so a reload can resume cookie-authenticated form submissions. The token is a CSRF defense, not an authorization credential; role and society permissions remain server-resolved.

**OpenAPI security schemes:** `cookieSession` for browser operations and `csrfHeader` for unsafe cookie-authenticated methods. Prototype demo authentication is marked as non-production in the docs and UI.

## 3. Endpoint catalogue - prototype routes

Every endpoint below also requires same-tenant checks for referenced IDs. `Manager` abbreviates Society Manager; `Resident` includes an eligible Owner/Tenant/Family Member; `Security` includes Security Supervisor/Guard as scoped.

| Method + path | Actor / permission | Request / validation highlights | Success |
|---|---|---|---|
| `GET /societies/{societyId}` | Society member: `society.read` | `societyId` UUID; verifies active membership. | 200 society summary, own role/scope projection. |
| `GET /societies/{societyId}/structure` | Manager or resident with structure read | Optional `buildingId`; resident projection omits restricted unit records. | 200 nested buildings/floors/units or permitted projection. |
| `POST /societies/{societyId}/buildings` | Manager: `building.create` | Name/code non-empty, max lengths, unique code in tenant. | 201 building. |
| `POST /societies/{societyId}/buildings/{buildingId}/floors` | Manager: `floor.create` | Label, sort order; parent building verified tenant-side. | 201 floor. |
| `POST /societies/{societyId}/floors/{floorId}/units` | Manager: `unit.create` | Unit number; parent chain verified. | 201 unit. |
| `POST /societies/{societyId}/households/{householdId}/members` | Authorized household user: `household_member.add` | Name/relationship fields per prototype schema; no privacy preference; idempotency key. | 201 member relation. |
| `GET /societies/{societyId}/households/{householdId}` | Household member or authorized staff | Response fields filtered by relationship and job permission. | 200 household projection. |
| `POST /societies/{societyId}/announcements/audience-preview` | Manager: `announcement.preview` | Audience union exactly one mode: society, non-empty building IDs, or floor IDs with parent building IDs. No unit target. | 200 normalized scope, counts, safe target labels; no unrelated identities. |
| `POST /societies/{societyId}/announcements` | Manager: `announcement.publish` | Title/content limits, category, validated audience; optional idempotency. | 201 published announcement. |
| `GET /societies/{societyId}/announcements` | Society member | Cursor, page size capped; service filters active membership audience and archive policy. | 200 audience-filtered list. |
| `GET /societies/{societyId}/announcements/{id}` | Targeted reader or Manager | Same tenant and audience; management access audited if needed. | 200 safe detail. |
| `POST /societies/{societyId}/complaints` | Resident: `complaint.create` | Title, description, category, location, visibility private/society, identity choice only for society-visible; attachments IDs checked. | 201 complaint projection; idempotent. |
| `GET /societies/{societyId}/complaints` | Resident or Manager | Server applies ownership, visibility and management scope; cursor. | 200 filtered list. |
| `GET /societies/{societyId}/complaints/{id}` | Submitter, eligible audience member, Manager | Identity projection is role/visibility-specific; no IDOR. | 200 filtered complaint detail. |
| `POST /societies/{societyId}/complaints/{id}/assign` | Manager: `complaint.assign` | `assigneeMembershipId`; must be active in same tenant and eligible role. | 200 updated status/history. |
| `POST /societies/{societyId}/complaints/{id}/transitions` | Manager or submitter for explicit reopen policy | `toStatus`, optional reason; domain service validates transition and actor. | 200 updated complaint, appended history. |
| `POST /societies/{societyId}/complaints/{id}/comments` | Submitter/audience member/Manager per complaint scope | Body and `visibility` resident/internal; non-manager cannot choose internal. | 201 safe comment projection. |
| `POST /societies/{societyId}/complaints/{id}/feedback` | Eligible submitter: `complaint.feedback` | Rating range and optional comment; only eligible state; idempotency. | 201 feedback. |
| `POST /societies/{societyId}/work-orders` | Manager: `work_order.create` | Title, description, location, assignees; optional complaint link verified same tenant. | 201 work order. |
| `GET /societies/{societyId}/work-orders` | Manager, assigned maintenance, affected resident | Filter by status/location; returns role-specific projection. | 200 cursor list. |
| `POST /societies/{societyId}/work-orders/{id}/updates` | Manager or assigned Maintenance Manager | Message, status/progress, explicit audience; internal fields excluded from resident projection. | 201 update and refreshed summary. |
| `POST /societies/{societyId}/work-orders/{id}/transitions` | Manager or assigned Maintenance Manager per state | Allowed transition, completion info, optional reason. | 200 updated work order. |
| `GET /societies/{societyId}/maintenance/summary` | Society resident or finance/manager | Period query; response applies two independent visibility settings. | 200 visible aggregates or disabled section state, period, demo/reconciliation label. |
| `GET /societies/{societyId}/finance/visibility` | Manager; authorized finance read | No sensitive individual ledger values. | 200 settings projection. |
| `PUT /societies/{societyId}/finance/visibility` | Manager: `finance.visibility.manage` | `collectionVisibility` enum, `fundVisible`, optional bounded reasons; optimistic version/If-Match. | 200 new version + audit reference. |
| `GET /societies/{societyId}/maintenance/ledger` | Own ledger or finance-authorized staff | Unit resolved from membership; any explicit requested unit must pass relation/role check. | 200 permitted ledger; 404/403 for other residents per non-enumeration policy. |
| `POST /societies/{societyId}/visitor-passes` | Authorized resident or Manager | Destination unit, visitor label, validFrom/validUntil, one-time default; bounded duration; token returned once. | 201 pass safe projection and one-time QR token material. |
| `GET /societies/{societyId}/visitor-passes` | Creator/Manager; guard limited lookup only | Cursor/date/status. Guard cannot enumerate all passes. | 200 filtered list. |
| `POST /societies/{societyId}/visitor-passes/{id}/revoke` | Creator or Manager: `visitor_pass.revoke` | Active same-tenant pass; idempotency. | 200 revoked state. |
| `POST /societies/{societyId}/visitors/validate` | Assigned Security Guard: `visitor_pass.validate` | QR token, assigned gate; rate limited. | 200 operational outcome enum; valid response contains minimum visitor/destination and relevant owner/tenant contacts. |
| `POST /societies/{societyId}/visitor-passes/{id}/entry` | Guard: `visitor.entry.confirm` | Validation result/version, idempotency key; atomic usage consume. | 201 entry event or 409 already consumed. |
| `POST /societies/{societyId}/visitor-passes/{id}/exit` | Guard: `visitor.exit.record` | Existing active entry and idempotency key. | 201 exit event. |
| `GET /societies/{societyId}/amenities` | Society member | No hidden booking identity leakage. | 200 policies, hours and open-access status. |
| `POST /societies/{societyId}/amenities/{id}/availability` | Resident | Requested time window; validate facility policy; open-use normal-hours returns open access, not reservable. | 200 available/open-use state. |
| `POST /societies/{societyId}/bookings` | Eligible Resident: `booking.create` | Amenity, start/end, permitted visibility choice; policy version; idempotency. | 201 requested/pending/confirmed based on rule; never reports fee paid without evidence. |
| `GET /societies/{societyId}/bookings` | Manager or own/allowed resident view | Response identity masked according to manager policy + booker choice. | 200 filtered bookings. |
| `POST /societies/{societyId}/bookings/{id}/cancel` | Booker or Manager per policy | Current state and cancellation rule. | 200 new state. |
| `GET /societies/{societyId}/notifications` | Own membership | Cursor, read filter; no other recipients. | 200 own notification list. |
| `POST /societies/{societyId}/notifications/{id}/read` | Own membership | Notification belongs to principal. | 200 read state. |
| `GET /health/live` | Internal/publicly minimal | No dependency details. | 200 process alive. |
| `GET /health/ready` | Internal/operator | Dependency checks, detail restricted. | 200/503 readiness. |

## 4. Later-module route families (not prototype implementation)

The OpenAPI design may reserve tags and paths for `/parking`, `/rental`, `/events`, `/documents`, `/utilities`, `/payments`, `/surveys` and `/governance`, but routes remain absent or return a clearly disabled capability response until their requirements are approved. Do not expose stub endpoints that claim successful business actions.

## 5. Common validation rules

- UUID route and body IDs are syntactically validated, then tenant/resource membership verified server-side.
- Strings are trimmed where appropriate, bounded by explicit schema max length, and reject unexpected control characters. Rich HTML is not accepted in prototype text fields.
- Enumerations are allow-listed. Unknown fields are rejected rather than silently persisted.
- Dates require ISO timestamps with offset; reject `validUntil <= validFrom`, invalid booking windows, and unsupported past/future ranges.
- Pagination cursor is opaque and tenant-bound; `limit` defaults and maximum are implementation settings to document.
- Body schemas and response schemas are separately declared. Zod may support frontend form validation; backend remains authoritative and may use a Nest-compatible schema adapter selected after package review.
- Upload endpoints require content-type/size checks, private object key creation and authorization; no public direct object endpoint.

### Key request schemas (illustrative contract shapes)

```json
{
  "title": "Water shutdown",
  "category": "operational",
  "body": "Water service will be interrupted...",
  "audience": {
    "type": "floors",
    "floors": [
      { "buildingId": "uuid", "floorId": "uuid" }
    ]
  }
}
```

Announcement `audience.type` is one of `society`, `buildings`, or `floors`. For `buildings`, a non-empty unique `buildingIds` list is required. For `floors`, a non-empty list of `{buildingId,floorId}` pairs is required and parentage is verified from the database. `unit` is not a valid audience type. Preview and publication use the same schema and scope validator.

```json
{
  "title": "Lift outage",
  "description": "Lift stopped between floors...",
  "category": "maintenance",
  "location": { "type": "floor", "buildingId": "uuid", "floorId": "uuid" },
  "visibility": "society",
  "identityVisibility": "hide"
}
```

`identityVisibility` is required for society-visible complaints and omitted/ignored only for private complaints according to the finalized schema; the backend always records the authenticated submitter. No resident may submit a management-only comment.

```json
{
  "collectionVisibility": "both",
  "fundVisible": false,
  "collectionDisabledReason": null,
  "fundDisabledReason": "Summary temporarily unavailable",
  "version": 3
}
```

Collection values are `overall`, `tower`, `both`, `hidden`. Reasons are optional, bounded plain text. Version or `If-Match` prevents silent lost updates. This endpoint does not mutate accounting records.

```json
{
  "destinationUnitId": "uuid",
  "visitorLabel": "Delivery visitor",
  "validFrom": "2026-11-28T10:00:00Z",
  "validUntil": "2026-11-28T11:00:00Z",
  "usageLimit": 1
}
```

The backend enforces valid range and policy maximums; `usageLimit` defaults to one for the prototype. Raw token is returned only on creation and is not included in subsequent pass detail responses.

```json
{
  "amenityId": "uuid",
  "bookingPolicyVersion": 2,
  "startsAt": "2026-11-28T17:00:00Z",
  "endsAt": "2026-11-28T18:00:00Z",
  "identityVisibilityChoice": "hide"
}
```

The backend reloads policy and membership and ignores client claims that a fee is paid, a slot is free, or a role is eligible. For an open-access sports period, respond with an `OPEN_ACCESS` outcome and create no booking.

## 6. Standard response shapes

```json
{
  "data": { "id": "...", "status": "..." },
  "meta": { "requestId": "..." }
}
```

```json
{
  "type": "about:blank",
  "title": "Request could not be completed",
  "status": 409,
  "code": "VISITOR_PASS_ALREADY_USED",
  "detail": "This pass has already been used.",
  "requestId": "..."
}
```

Problem details must not include SQL, stack traces, secrets, raw tokens or whether another tenant's resource exists.

## 7. Error catalogue and status mapping

| HTTP | Stable code examples | Use |
|---:|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_AUDIENCE_SCOPE`, `INVALID_STATE_TRANSITION` | Malformed or business-invalid request. Field errors contain safe path and message. |
| 401 | `AUTHENTICATION_REQUIRED`, `SESSION_EXPIRED`, `INVALID_CREDENTIALS` | No valid session or invalid login. Login response does not identify which credential was wrong. |
| 403 | `PERMISSION_DENIED`, `CSRF_INVALID`, `SCOPE_DENIED` | Authenticated user lacks a grant or CSRF proof. |
| 404 | `RESOURCE_NOT_FOUND` | Missing or deliberately non-enumerated out-of-scope resource. |
| 409 | `STATE_CONFLICT`, `IDEMPOTENCY_CONFLICT`, `VISITOR_PASS_ALREADY_USED`, `BOOKING_CONFLICT`, `VERSION_CONFLICT` | Concurrent mutation or current state prevents operation. |
| 410 | `VISITOR_PASS_EXPIRED`, `RESOURCE_EXPIRED` | Resource exists in scope but is no longer usable, where disclosure is safe. |
| 422 | `BUSINESS_RULE_FAILED`, `PAYMENT_REQUIRED` | Request is valid in shape but violates a configured rule or fee gate. |
| 429 | `RATE_LIMITED` | Throttle; include bounded `Retry-After` where appropriate. |
| 500 | `INTERNAL_ERROR` | Generic safe message with request ID; details only in protected logs. |
| 503 | `DEPENDENCY_UNAVAILABLE` | Required dependency unavailable; do not claim transaction/pass success. |

Error disclosure is resource-sensitive: a wrong-tenant pass/complaint may map to generic invalid/not-found, while a valid same-tenant expired pass can show expired status to an assigned guard.

## 8. OpenAPI and contract lifecycle

- Publish the generated OpenAPI JSON and human-readable Swagger UI only in controlled development/test environments by default.
- Tag operations by domain module and mark authentication, scopes, required permissions, idempotency and error responses in operation descriptions/extensions.
- Keep request/response schemas explicit and DTO examples synthetic.
- Add breaking-change review to CI after repository setup; generated frontend types are derived from the contract, never hand-edited.
- Contract tests later compare documented routes/schemas to runtime. This document defines a design only; no OpenAPI artifact or endpoints have been implemented.

## 9. WebSocket design (optional prototype enhancement)

Authenticated clients subscribe only to channels derived from server-validated membership and permitted audience; clients cannot choose arbitrary tenant or resource channel IDs. Events contain `eventId`, type, resource reference and version/timestamp, not full complaint/finance/contact payloads. On reconnect the client refetches REST. If delivery cannot be proven, event notification may be missed without corrupting state.

## 10. Design questions before implementation

- Confirm login identifier and account invitation/recovery design.
- Confirm request schema tooling compatible with NestJS/Fastify and OpenAPI generation.
- Confirm exact pagination max, body size, timeout, rate limits and error-code policy.
- Confirm which endpoints are P0 prototype after product owner approves the scope.
- Confirm gate/session relationship and visitor validation response fields.
- Confirm booking payment-pending workflow and permitted manual payment-state handling (real payments remain excluded).
- Confirm public-vs-private announcement archive semantics and area-visible complaint support.


