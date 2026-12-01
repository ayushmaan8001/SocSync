# People & Access

## Summary

Managers can create and manage society accounts from People & access. Family members remain part of household management. People set their own passwords using one-time links; managers cannot view passwords. The product owner approved this extension on 2026-11-30 (DEC-021).

## Requirements and boundaries

| ID | Requirement |
| --- | --- |
| FR-PA-001 | Managers list and paginate accounts within their current society. Other roles and unauthenticated users cannot use the management API. |
| FR-PA-002 | Create an account with name, email login, optional contact number, role and a same-society unit for owners/tenants. |
| FR-PA-003 | Support owner, tenant, guard, security supervisor, treasurer, maintenance manager, committee member and vendor/contractor roles. No family, manager or platform-admin creation or promotion in this workflow. |
| FR-PA-004 | Issue a cryptographically random, hashed, expiring one-time password setup/reset token. Reissue invalidates the prior link. Only the account holder supplies their password. |
| FR-PA-005 | Suspend, reactivate or end society access, with confirmation and a recorded audit event. Re-enabling access never restores previously revoked sessions. |
| FR-PA-006 | Change eligible roles and unit assignments transactionally, with permission grants checked by the server and an audit event. |
| FR-PA-007 | Preserve complaints, financial entries, visitors and ownership records when access ends. No hard-delete action is provided. |
| FR-PA-008 | Show recent account administration activity to managers without password hashes or setup tokens. |
| FR-PA-009 | Reject setup token expiry, replay and concurrent double consumption. Inactive accounts cannot complete setup. |
| FR-PA-010 | Protect every manager account, including the acting manager. Manager appointment/transfer requires a future separately approved process. |

## Business rules and prototype assumptions

- BR-PA-001: Email is the login identifier. Phone login, SMS and email delivery are not implemented. The manager copies and privately shares a setup link manually.
- BR-PA-002: Links expire after 24 hours. The link token lives in the browser URL fragment, is submitted in the request body and is stored only as a digest in PostgreSQL. Treat the copied link as a temporary credential.
- BR-PA-003: Existing email accounts are not adopted or reset across societies. New account creation reports a generic conflict. Resetting accounts with other-society memberships is blocked. Cross-society invitation acceptance remains future work.
- BR-PA-004: An owner relationship is distinct from account access. Existing owner role/unit edits are blocked here to prevent accidental property transfer. Initial owner creation associates an account with a selected unit; it is not legal ownership verification.
- BR-PA-005: Membership session versions change on sensitive lifecycle operations. The backend checks current status and version on each authenticated request; older sessions remain invalid after reactivation.
- BR-PA-006: Reset issuance invalidates current sessions and blocks password login until setup is completed. No current password is displayed to management.
- BR-PA-007: New worker access is represented by the vendor/contractor role. Creating that account does not implement a full worker scheduling or contracting module.
- BR-PA-008: No identity verification, invitation delivery, manager succession, bulk import or production support recovery process is claimed.

## API contract

All management routes are below `/api/v1/societies/:societyId/people`. Authentication, `people.manage`, explicit manager role, society scope and CSRF checks protect mutations. Validation rejects unknown fields and unsupported roles.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/` | Paginated people list |
| GET | `/roles` | Assignable role catalogue |
| GET | `/activity` | Recent account audit events |
| POST | `/` | Create account and return a one-time setup token |
| PATCH | `/:membershipId` | Edit eligible role/unit assignment |
| POST | `/:membershipId/access` | Suspend, reactivate or end access |
| POST | `/:membershipId/setup-link` | Issue a replacement setup/reset token |
| POST | `/api/v1/auth/password-setup` | Consume a setup token and set a password using bootstrap CSRF |

## Alternatives and trade-offs

Manager-chosen permanent passwords were rejected because managers would know reusable credentials. Hard deletion was rejected because operational records need stable references. Automatic email delivery is deferred until a provider and delivery/recovery policy are selected. Manual setup links enable a functional local demonstration, but require the manager to share them privately with the intended person.

The prototype does not allow editing existing owner associations or managing managers. Those restrictions keep routine account administration separate from property transfer and control of society management, at the cost of requiring later dedicated workflows.

## Acceptance criteria

| ID | Expected outcome |
| --- | --- |
| AC-PA-001 | Manager creates a guard in the UI, shares the setup link, and the guard sets a password and signs in with the assigned role. |
| AC-PA-002 | Missing session, non-manager access and cross-society management requests are denied by the API. |
| AC-PA-003 | Forbidden role assignment and manager-account removal fail without modifying records. |
| AC-PA-004 | Only one concurrent request can consume a setup token; replacing a link invalidates the original. |
| AC-PA-005 | Suspension denies current sessions; reactivation requires a new login. |
| AC-PA-006 | Password reset invalidates active sessions; completing the new link restores login only with the new password. |
| AC-PA-007 | Removing society access denies login and retains past records and audit activity. |
| AC-PA-008 | API lists and audit responses contain no raw setup tokens or password hashes. |

Verification evidence is recorded in `docs/testing/PROTOTYPE_TEST_REPORT.md`; implementation alone does not mark these criteria as passed.
