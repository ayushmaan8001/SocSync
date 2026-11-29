# SocSync UI/UX Specification

**Version:** 0.1 interaction design baseline  
**Status:** Structure and workflow specification; wireframes/usability review remain to be completed.  
**Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS, accessible Radix primitives, TanStack Query, React Hook Form and Zod as confirmed in `docs/TECH_STACK.md`.

## 1. Product experience principles

- Show work and information relevant to the signed-in person's active society, role and resource scope.
- Keep resident, manager and security workspaces distinct while using shared components and navigation patterns.
- Make audience, identity visibility, financial visibility, open-use versus reservable amenity policy, and simulated/prototype status clear before action.
- Keep primary actions short on mobile; provide summaries and history without hiding failure or authorization states.
- Never present client-side route hiding as security. Backend authorization determines data and actions.
- Use English (`en-IN`) for the prototype; externalize text so languages can be added later. No language coverage beyond this assumption is committed.

## 2. Application information architecture

```text
SocSync
├── Society switcher (only active memberships)
├── Resident space
│   ├── Home
│   ├── Notices
│   ├── Complaints
│   ├── Household
│   ├── Maintenance summary / own ledger
│   ├── Visitors
│   ├── Amenities
│   └── Profile and session
├── Manager space
│   ├── Overview
│   ├── Society structure and settings
│   ├── Notices and audience preview
│   ├── Complaints and assignment
│   ├── Work orders
│   ├── Finance summary and visibility settings
│   ├── Visitor operations and pass list
│   ├── Amenity policies and bookings
│   ├── Members and roles (prototype limited)
│   └── Audit activity
└── Security space
    ├── Gate overview
    ├── Simulated QR scan / manual token entry
    ├── Validation result and contacts
    ├── Entry / denial / exit actions
    └── Recent gate events
```

Navigation items are permission-filtered, but direct routes still rely on API authorization. A role-switcher used for demonstration must use fixed synthetic identities and show a persistent “Prototype demo identity” banner.

## 3. Dashboards

### Resident dashboard

**Purpose:** Answer “What needs my attention?” for the member's authorized society and household.

**Information hierarchy:**

1. Society identity and active resident role/unit context.
2. Urgent/targeted notices for the resident's tower/floor.
3. Complaint status cards and action-needed feedback.
4. Maintenance summary visibility status, with period and source label; own ledger shortcut if fixture supports it.
5. Visitor pass quick action and next scheduled visit.
6. Amenity open-access status and reservation cards, separated so open sports are never implied to require a booking.

**Primary actions:** Submit complaint, add household member, create visitor pass, view notice, view own maintenance statement, open amenity detail.

### Manager dashboard

**Purpose:** Surface operational follow-up and society configuration without exposing platform-level operations.

**Information hierarchy:**

1. Society context, manager identity, and pending operational tasks.
2. New/assigned complaints and status aging (no SLA claim until defined).
3. Active work orders and affected area.
4. Notice publication action with audience preview.
5. Aggregate collection/fund visibility status and last reported period.
6. Visitor/gate events and expiring passes.
7. Amenity policy issues and reservations.
8. Recent audit-sensitive changes.

**Primary actions:** Publish notice, assign/transition complaint, create work order, update financial visibility, issue/revoke a pass if delegated, configure amenity policy.

### Security dashboard

**Purpose:** Support a quick, low-error visitor decision at an assigned gate.

**Information hierarchy:**

1. Society and assigned gate confirmation.
2. Large scan/simulated token action.
3. High-contrast validation state: Valid, Not yet valid, Expired, Revoked, Used, Invalid, or Service unavailable.
4. For valid pass only: visitor label, destination unit, pass window, owner contact and tenant contact with labels.
5. Explicit “Confirm entry” action; scan alone does not admit.
6. Exit recording and recent events.

**Safety behavior:** No green/valid state is shown until backend validation completes. On unavailable service, provide no offline validity claim; use the society's externally approved manual procedure (not defined by this prototype) and mark the app result unresolved.

## 4. Navigation and responsive behavior

- **Desktop:** Persistent left navigation with role workspace, society context, readable content column, and contextual action panel for managers.
- **Tablet:** Collapsible side navigation; security scan remains primary and does not require horizontal scrolling.
- **Mobile:** Bottom navigation for the four/five most common role tasks plus a labeled “More” menu; top bar shows society and role. Long forms are split into short steps only when it reduces errors.
- **All sizes:** Tables become stacked cards or explicitly scrollable data regions; controls have usable touch targets; no required action depends on hover.
- Record actual supported viewport dimensions and browser matrix in Playwright config before implementation; currently open.

## 5. Shared design system

Use the confirmed Tailwind token system and wrap Radix primitives as SocSync components. Avoid introducing a second component framework.

| Component | Expected states / behavior |
|---|---|
| App shell | Resident/manager/security variants, society context, mobile menu, prototype banner, session expiry notice. |
| Status badge | Accessible text plus icon/color; color is never sole state cue. |
| Scope selector | Society, building(s), floor(s) with explicit parent tower; no unit selector. Searchable within the manager's society. |
| Audience preview | Selected scope, count, privacy-safe preview, loading/error/empty states, final review. |
| Complaint card | Ticket, category, status, location, visibility; identity projection differs by actor. |
| Financial summary card | Period, assessed/collected/outstanding/fund distinction, visible/disabled state, reason only if configured. |
| Visitor pass status panel | Validation status, timestamp, minimal details and role-authorized contacts; explicit entry/exit buttons. |
| Amenity card | Policy badge (“Open access” or “Booking required”), hours, restrictions and booking action only when policy allows. |
| Form field | Label, hint, required/optional marker, inline validation, server error association. |
| Confirmation dialog | Destructive or privacy-impacting actions state the effect and require deliberate confirmation. |
| Timeline | Ordered status/audit/progress events with actor and timestamp; internal notes omitted for unauthorized users. |
| Pagination | Keyboard-operable next/previous with announced loading and no automatic duplicate fetch. |

Token categories: color (brand, neutral, success, warning, danger, info), typography scale, spacing, border/radius, elevation, breakpoints, focus ring and reduced-motion treatment. Exact values and visual design are for wireframe/design review; avoid choosing high-contrast semantics solely by color.

## 6. Forms and interaction contracts

- React Hook Form manages client form state; Zod provides immediate client validation; NestJS request validation remains authoritative.
- Preserve input after safe recoverable errors; never display a success toast until server confirms durable commit.
- Mutations use a pending state, disable duplicate submit, and use idempotency keys for repeatable create operations.
- Audience scope and public complaint identity choice are reviewed immediately before submit.
- Optional financial visibility reason is clearly labeled optional and may be left blank.
- QR token entry is treated as sensitive: do not echo raw token into history or general logs.
- On optimistic updates: avoid for finance, authorization, visitor admission, complaint identity, and booking confirmation. Refetch authoritative response.

## 7. Shared interface states

Every primary data view must define:

- **Loading:** skeleton or progress indication; maintain layout; disable unsafe duplicate action.
- **Empty:** explain why there is no data and show an authorized next action where available.
- **Success:** server-confirmed result with reference/state and a clear next step.
- **Validation error:** associate errors with fields, announce them to assistive technology, preserve safe inputs.
- **Permission denied:** explain lack of access without exposing whether another society's resource exists.
- **Not found/expired:** user-safe result with an appropriate return or refresh action.
- **Service error/offline:** no false success; allow safe retry; visitor pass is not declared valid without server response.
- **Session expired:** preserve no sensitive unsent content unless secure recovery is designed; guide user to sign in again.
- **Disabled future feature:** label as unavailable in prototype/future integration; do not present an active external action.

## 8. Accessibility, feedback and content

Target keyboard operation, visible focus, semantic landmarks/headings, accessible names, screen-reader announcements for async changes, error summary plus field associations, non-color status labels, zoom/reflow support, and reduced-motion support per stack direction. Accessibility conformance target and test process are recorded in NFRs and must be validated; this document is not certification.

Use plain, direct labels. State financial period and provisional/demo status. For hidden finance, say management disabled the section and show the optional reason only if provided. For complaint anonymity, say residents may not see identity but authorized managers always can. For QR simulation, name it simulated scan. Avoid legal, security certification, or payment success claims.

## 9. UI design assets and open assumptions

This specification is an information architecture and interaction baseline, not approved visual wireframes. Low-fidelity screen diagrams/wireframes, usability sessions, responsive breakpoint decisions, exact supported browsers, local language needs, authentication recovery UX, and prototype role selector behavior remain to be designed or confirmed before implementation.
