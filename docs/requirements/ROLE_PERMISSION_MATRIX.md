# Role and Permission Matrix

**Version:** 0.1  
**Status:** Prototype authorization baseline; production role assignment and support policies require decisions.  
**Authorization model:** RBAC + resource-level + scope-level authorization, deny by default.

## 1. Authorization decision model

Every protected request must pass all checks:

1. **Identity:** principal is authenticated (or is an explicitly labeled synthetic prototype identity).
2. **Role:** an active role in the required platform or society context grants the action.
3. **Resource:** principal may act on this resource type and, where relevant, this specific record/state.
4. **Scope:** resource belongs to the principal's tenant and its permitted society/tower/floor/unit/assignment scope.
5. **Policy:** business rules, visibility, lifecycle state, and relationship conditions allow the action.

Frontend hiding is not authorization. The API must enforce the same checks for reads, writes, exports, notifications, search, websocket subscriptions, files, and background jobs. A client-provided `societyId`, role name, resource ID, target location, or identity visibility choice is input to validate, not proof of authority.

## 2. Scope definitions

| Scope | Meaning |
|---|---|
| Platform | SaaS-wide control plane, plans and service operations. Does not automatically grant tenant-content access. |
| Society | One society tenant and its settings/records. |
| Assigned | Specific work order, complaint, gate, event, booking, or task assigned to the user. |
| Tower | One or more explicitly authorized towers within one society. |
| Floor | A floor explicitly associated with a tower and society. |
| Unit/household | A unit, ownership/occupancy relation, or household relationship the principal is authorized to represent. |
| Own | The principal's own account, submissions, bookings, passes, or feedback. |
| Public-to-audience | Data intentionally published to a society/tower/floor audience, still tenant-scoped and visibility-policy filtered. |

## 3. Role grants

Legend: `C/R/U/D` = create/read/update/delete where delete is permitted by lifecycle policy; `M` = manage/configure; `A` = approve/assign; `R*` = filtered read; `—` = no grant. Grant notation is subordinate to the business rules below. No grant means deny. Hard deletion of financial, complaint, visitor, publication, audit, or occupancy history is not granted by this table.

| Resource/action group | SaaS Super Administrator | Society Manager | Committee Member | Treasurer / Accountant | Maintenance Manager | Security Supervisor | Security Guard | Owner | Tenant | Family Member | Vendor / Contractor |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Platform tenants, platform configuration, service plans | M | — | — | — | — | — | — | — | — | — | — |
| Tenant-content support access | No standing grant; audited break-glass only if separately approved | — | — | — | — | — | — | — | — | — | — |
| Society structure and operational settings | Platform metadata only | M/R | R* | R* | R* | R* | R* operational | R* published | R* published | R* household/public | assigned only |
| Society-local users and role assignment | Platform account lifecycle only | M/R | R* | R* finance | R* assigned | M security staff, if delegated | — | own household invites only if approved | own household actions only if approved | — | own scoped access only if approved |
| Announcements: create/publish/schedule | — | M | create or approve only if delegated | — | operational updates if delegated | security notices if delegated | — | — | — | — | — |
| Announcements: read | — | Society | Society | Society | Society | Society | Society | target audience | target audience | target audience | explicit assigned audience only |
| Household/ownership/occupancy | Platform no routine content access | M/R within society | R* only if governance need delegated | R* only for authorized finance relation | — | R* contact/occupancy fields only | R* relevant contact for visitor verification | R* own unit/ownership | R* own occupancy | R* own household only | — |
| Family member addition | — | operational review only if policy approved | — | — | — | — | — | add to authorized own household | add only if separately authorized (TBD) | no grant unless separately authorized | — |
| Complaints: submit/comment/feedback | — | submit as manager where needed | submit as resident if resident | same as resident | submit as resident | submit as resident | submit as resident | own | own | own if account eligible | assigned work comments only |
| Complaints: read/assign/status/internal notes | — | M within society | R* / approve only if delegated | — | assigned operational complaints only | security-related assigned only | no default access | own + public audience | own + public audience | own + public audience | linked work reference only, no private complaint by default |
| Work orders | — | M/A society | R* / approve only if delegated | cost fields only if delegated | M/A assigned society operations | R* security-impacting only | assigned task status only if delegated | R* public affected updates | R* public affected updates | R* public affected updates | assigned work only; update own assignment |
| Individual financial ledger | — | R* only if manager explicitly authorized for this task | — | M/R within society finance duties | — | — | — | own authorized unit only | own authorized unit only if linked | — | — |
| Aggregate collection/fund visibility settings | — | M | R* / approve only if delegated | read; change only if explicitly delegated (TBD) | — | — | — | read according to setting | read according to setting | read according to setting | — |
| Finance entries, expenses, reconciliation | — | M only if delegated finance authority | approve only if policy delegated | M/R within society finance scope | submit work cost evidence only | — | — | own receipts/summary | own receipts/summary | — | submit assigned invoice/evidence only |
| Parking | — | M | R* / approve if delegated | fee view if delegated | — | M/R operational if delegated | R* gate operation only | own allocation/vehicle | own allocation/vehicle | — | — |
| Visitor passes and gate events | — | M/R society | R* if delegated | — | — | M/R all assigned gates | scan/validate, confirm entry/exit and operational contacts | create/read/revoke own household passes | same only if authorized occupant | create/read own household pass only if enabled | — |
| Owner/tenant contact for visitor verification | — | M/R within society | — | — | — | R* operational | R* only for validated relevant visit | own contacts | own contacts | own contacts | — |
| Amenities and bookings | — | M | R* / policy approval if delegated | fee records if delegated | — | R* operational restrictions if assigned | R* access status only if assigned | own booking/use | own booking/use | own booking/use if eligible | — |
| Messaging/notifications | — | M society | R* or compose if delegated | finance notices if delegated | work notices if assigned | security notices if assigned | operational receive/acknowledge | own/authorized audience | own/authorized audience | own/authorized audience | assigned work messages only |
| Rental/occupancy | — | M/R within society | R* if delegated | — | — | active contact/occupancy fields for operational duty | relevant current contact only | manage own property | own tenancy/occupancy | — | — |
| Events, documents, feedback/governance | — | M society | M/R governance per delegated authority | finance documents per duty | work documents assigned | emergency procedures only | emergency/operational instructions | participate; own submissions | participate; own submissions | participate if eligible | assigned documents only |
| Audit history | Platform service audit; tenant data only if approved support flow | society operational audit | scoped read if delegated | finance audit scope | assigned work scope | security audit scope | own gate-event actions | own activity where exposed | own activity where exposed | own activity where exposed | own assigned actions |

## 4. Role definitions and boundaries

### SaaS Super Administrator

Manages tenant provisioning, platform-wide configuration, plans and technical operations. No routine access to society resident content. Any emergency/support content access is denied unless a separate break-glass policy is approved; that policy must require justification, narrow scope, expiry, audit, and review. Cannot become society manager by implication.

### Society Manager

Manages one society's structure, local operational configuration, targeted announcements, complaint assignment/status, work orders, visitor policy, amenity rules, and the confirmed aggregate financial visibility controls. May access household, personal, or individual financial information only when required by a separately granted operational permission. Cannot access another tenant or platform-wide controls.

### Committee Member

Read access to society summaries and published records needed for governance. Approval, publication, finance visibility control, role assignment, or individual resident data access requires explicit delegation and should be separately auditable. Committee membership does not imply unrestricted access.

### Treasurer / Accountant

Manages authorized finance records and reconciliations within one society. Individual ledger access is job-scoped. The confirmed maintenance visibility toggle is assigned to the Society Manager; Treasurer changes it only if the product owner later delegates it. Treasurer does not automatically gain tenant administration or household access.

### Maintenance Manager

Creates/assigns/updates work within the authorized society or assigned projects. Sees only complaint details needed for assigned work; resident identity and private management notes remain restricted unless explicitly required and granted. May provide cost evidence but cannot approve/reconcile expenses by default.

### Security Supervisor

Manages security staff and assigned gates and reviews security events within a society. Can access relevant visitor verification context and owner/tenant contacts only for operational use. Does not access financial or unrelated household records.

### Security Guard

Validates visitor passes, sees minimum destination and relevant owner/tenant contact information, and records entry/denial/exit for assigned gate. Cannot create or revoke passes on behalf of a resident, browse household lists, or inspect unrelated visit history absent explicit policy.

### Owner, Tenant, Family Member

Resident-facing accounts are limited to own account, authorized household/unit relationships, targeted/published society content, own complaints, own bookings/passes, and permitted aggregate financial summaries. Owner status and tenant occupancy are separate; neither grants access to unrelated units. Family-member authority to invite others or manage membership is unresolved beyond the confirmed ability of authorized household users to add family members.

### Vendor / Contractor

Non-MVP default. If enabled later, access is limited to assigned work orders, explicit instructions, approved attachments, and progress/evidence submission. A vendor sees no resident identity or complaint content beyond what is explicitly necessary, and no tenant-wide search or resident directory.

## 5. Resource-level and scope-level checks

- **Society structure:** manager's tenant; tower/floor mutations must preserve parent relationships.
- **Announcement:** publisher permission plus selected audience relation; floor always resolves through its parent tower; residents receive only eligible audience records.
- **Household:** require a current authorized household relationship; adding a member does not grant ownership/tenancy or access before account policy permits it.
- **Complaint:** submitter, audience, role and visibility intersect. Manager sees identity within society; resident visibility follows mode and identity choice; vendor access is denied by default.
- **Work order:** manager or assigned maintenance role; updates limited to relevant assignment and explicit audience.
- **Finance:** own unit ledger or explicit finance duty; aggregate resident view is controlled by independent visibility settings.
- **Visitor:** guard must be assigned to society/gate; token must validate for same society and current visit; reveal only destination contact details.
- **Amenity:** reservation action follows facility policy, normal-hours rule, eligibility, booking conflict and visibility policy.
- **Platform:** platform role does not satisfy society permission checks. Super Administrator cannot pass tenant-content checks without a separate approved support grant.

## 6. Permission lifecycle and unresolved decisions

Roles must be tenant-bound and revocable. Role grant/revocation is auditable. No current policy defines invite proof, role expiry, delegation duration, approval chain, break-glass support process, emergency suspension, or reactivation; these are tracked as decisions in `BUSINESS_RULES.md`. The prototype may use seeded identities only, clearly marked as non-production authentication.

## Account lifecycle update (2026-11-30)

Only Society Manager receives `people.manage`. Resource checks additionally protect manager targets and reject other-society memberships. Family Member and SaaS Super Administrator are not assignable here. See [PEOPLE_ACCESS.md](PEOPLE_ACCESS.md) for the approved role catalogue and lifecycle limits; this updates the earlier prototype seeded-only restriction.
