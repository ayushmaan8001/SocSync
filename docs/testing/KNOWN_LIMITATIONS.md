# SocSync Prototype Known Limitations

**Date:** 2026-11-29  
**Status:** Local authentication has been verified; other business workflows remain unverified. Not production-ready.

## Runtime and verification

- Project PostgreSQL and Valkey are currently running in isolated Compose containers on loopback ports 5433 and 6380. Migrations are applied and both synthetic societies are seeded. The separate PostgreSQL service on 5432 was not used or modified. If the computer restarts, bring the Compose services back up before using the login.
- Database integration tests, authenticated business-route tests, cross-society row tests, concurrency tests and product E2E tests remain outstanding.
- The latest Drizzle CLI retry fails before database access with Node `uv_os_get_passwd returned ENOMEM`. A prior run generated migration 0006.
- The Next.js frontend has seeded-account login, role-specific navigation and views/forms for available backend workflows. A seeded manager completed CSRF-protected login in the API and Edge browser, reaching the dashboard; the two-test browser suite passes.
- API readiness reports PostgreSQL and Valkey as up. Local servers are currently running at `http://localhost:3000` (web) and `http://localhost:4000` (API).
- Performance/load, accessibility, browser compatibility, low-bandwidth, backup/restore and recovery testing have not been performed.

## Security and data

- Demo accounts and society data are synthetic. The backend is not configured for production account creation, MFA, recovery or account lifecycle management.
- Sessions and login throttling require Valkey. The local sign-in was verified with the demo manager only. Production proxy, secure cookie domain, secret management, rate-limit tuning, session revocation and threat-model review remain incomplete.
- Role and society permission checks are source implemented, and tenant-bound foreign keys/queries exist. PostgreSQL row-level security is not enabled or verified. Resource/scope policy coverage is not exhaustive.
- A session authenticates to one society membership selected at login; multi-society account switching is not implemented.
- The seed currently provides manager, owner, tenant, security guard, treasurer and maintenance manager accounts. Committee member, family member, vendor and SaaS super-admin experiences are not connected to demo identities/permissions yet.
- No independent penetration test, dependency/container scan, security certification or legal compliance review has been performed. No DPDP compliance claim is made.
- Visitor QR tokens are bearer secrets represented by random UUIDs, stored as SHA-256 digests and checked server-side. A leaked unexpired token could be presented until revoked or expired; hardware scanning, offline validation, gate connectivity and a real gate admission policy are absent.
- The UI can display a pass token and supports manual validation; it does not render a QR image or activate a camera scanner. The backend exposes no visitor-pass directory or historical visit-list endpoint, so active-pass and daily-entry panels are explicitly marked coming soon.
- Authorized visitor validation can return contact fields for active owners/tenants in the host unit. This access path has not been integration-tested or privacy-reviewed.
- Audit coverage exists for selected changes, but not every sensitive action has proven audit atomicity, retention, restricted export or tamper resistance.

## Product behavior

- Finance is a simple append-only demonstration ledger in paise, not accounting software. It does not implement opening balances, refunds, reversals, reconciliation, approvals or independently verified fund balances. The displayed “fund balance” formula is collected amounts less expenses.
- Residents’ statement query is scoped to active occupied units in source, but cross-resident and cross-society denial has not been proven against PostgreSQL.
- Amenity opening-hour evaluation currently uses `Asia/Kolkata`; it does not read each society’s configured timezone. Cross-midnight schedules, capacity, recurring reservations, cancellation/refunds and payment collection are not implemented.
- Staff assignment forms currently require a same-society membership UUID because no staff directory/search endpoint exists. Profile editing and communication preferences are marked coming soon.
- Off-hours fees are recorded as a proposed amount only. No real or simulated payment status is processed.
- Announcement publishing creates in-app rows synchronously for active occupied units. There are no email/SMS/WhatsApp/push providers, retries, notification workers or escalation reminders.
- Complaint, work-order, finance, visitor and amenity source slices have partial policy tests, not end-to-end acceptance evidence.
- Other approved modules such as parking, rental/occupancy lifecycle, events, documents, utilities and governance are not implemented in this prototype backend.

## Operations and compatibility

- Docker Desktop is not available in the current environment. Compose ports 5433 and 6380 were not listening during verification.
- Deployment, production hosting, object storage, backups, restore procedures, observability targets and operational support are not configured.
- The root Git boundary remains broad (`D:\`); no files were staged or committed during this work.
