# SocSync Prototype Risks and Assumptions

**Status:** Initial audit register with a current verification update below  
**Audit date:** 2026-11-28

## Summary

The main immediate risk is repository management: `D:\SocSync` is not an independent Git repository and is currently an untracked directory under `D:\`, alongside unrelated data. Source implementation should wait until there is a safe project-specific Git boundary.

Other material risks concern unresolved MVP requirements, incomplete permission rules, demo authentication shortcuts, financial meaning, visitor security, exact package lock compatibility, and unverified production or legal claims. Prototype assumptions below are provisional and do not certify production suitability.

## Current verification update (2026-11-29)

Backend P1-P10 source and role-aware Next.js dashboards/forms are present. Lint, typecheck, production build, 31 Vitest tests and one Edge sign-in smoke test pass. Local web root and API liveness returned HTTP 200; readiness returned HTTP 503. The Playwright base URL now matches the API CORS origin. A Valkey listener logs safe error codes if that dependency is unavailable. PostgreSQL/Valkey integration, migration application, seed and full isolation testing remain unverified. See `docs/testing/PROTOTYPE_TEST_REPORT.md` and `docs/testing/KNOWN_LIMITATIONS.md`.

## Risks

| ID | Risk | Impact | Current evidence | Mitigation or next action | Status |
|---|---|---|---|---|---|
| RISK-001 | SocSync has no independent Git repository. | Changes can be mixed with unrelated files under `D:\`; review/staging can affect unrelated work. | Git root is `D:/`; SocSync is untracked and has no project `.git`. Source changes now exist in the workspace. | Establish a safe repository boundary before staging or committing. Do not use the broad `D:\` root. | Open change-tracking risk |
| RISK-002 | PostgreSQL/Valkey integration is unverified. | Source routes may fail at runtime, migrations may not apply, and tenant isolation may be ineffective if DB assumptions differ. | P1-P10 source exists; Docker/Valkey unavailable and no migration/seed or business API integration test has run. | Start isolated services, apply migrations, seed both societies and run DB-backed integration tests. | Open verification blocker |
| RISK-003 | MVP scope and product success measures are unconfirmed. | Prototype effort may spread across modules without a clear demonstration goal. | Phase 1 remains in progress; no approved product vision or metrics found. | Use the bounded proposal in `docs/PROTOTYPE_SCOPE.md`; revise and record before implementation if the goal differs. | Open |
| RISK-004 | Permission matrix and scope lifecycle are not fully proven. | Unauthorized access or legitimate operations can be incorrectly allowed/denied. | Draft role matrix and source-level grants exist; database-backed permission checks are untested and role scopes are not exhaustively implemented. | Approve role/scope rules and test all relevant actions, resources and tenants against PostgreSQL. | Open |
| RISK-005 | Development identity is not production identity management. | A synthetic seeded login could be mistaken for a supported production onboarding/authentication system. | Argon2id, Valkey sessions and a seeded-account login UI are source implemented; no account lifecycle, MFA or recovery exists. | Keep demo labeling; design production identity lifecycle separately and test the live session pipeline. | Partially mitigated |
| RISK-006 | Financial terms and calculations are undefined. | Aggregate numbers may be misleading even when arithmetic is correct. | Period, assessment basis, settlement and reconciliation rules are unresolved. | Use prominently labeled synthetic values and a simple documented formula; do not represent as accounting or reconciled balances. | Open |
| RISK-007 | QR visitor workflow is not gate-grade. | A source demo could be mistaken for physical access-control safety. | Server-side pass validation, expiry/revocation and entry/exit source exist; no database verification, hardware, offline mode or operational procedure exists. | Test backend workflow, then separately define fallback, retention and gate procedures before any real deployment. | Open |
| RISK-008 | Laws and regulations in the transferred blueprint may be stale or incomplete. | Incorrect compliance assumptions could lead to design gaps. | The source contains legal assertions, but no current legal review is recorded. | Verify against current official sources during requirements work and seek qualified review where needed. Make no certification claims. | Open |
| RISK-009 | Production infrastructure and hosting remain unconfirmed. | Premature provider choices can affect cost, region, backups and portability. | AWS Mumbai is proposed, not confirmed. Budget and recovery objectives are open. | Use local containers for prototype. Keep production infrastructure out of prototype scope. | Open |
| RISK-010 | Exact dependency versions/peers can drift. | Toolchain incompatibility can prevent installation or builds. | Lockfile exists, peer check passes and production build passes. | Preserve lockfile and rerun peer/type/build checks after dependency changes. | Mitigated for current lock |
| RISK-011 | Tailwind 4 browser floor may conflict with stated browser support. | Older required browsers may render incorrectly. | Tech specification targets current browsers generally while Tailwind 4 has a modern browser floor. | Confirm product browser policy before choosing Tailwind version and adding browser tests. | Open |
| RISK-012 | Valkey and BullMQ are documented as compatible, but configuration and workload behavior are untested. | Job retries, scripts or queue semantics may differ in the selected deployment. | BullMQ docs list Valkey compatibility, but there is no integration test or configuration. | Verify queue connection, scripts, retries, persistence settings and failover in local integration tests. | Open |
| RISK-013 | User-facing scope changes can affect historical LLM recommendations. | An old suggestion may accidentally be treated as a confirmed requirement. | The transferred document mixes original user intent and another model's blueprint. | Follow the precedence rules in `docs/MODULE_REQUIREMENTS.md` and confirmed decisions. | Managed by documentation |
| RISK-014 | One local continuity file can be lost with the project storage. | Chat recovery record may not survive device or folder loss. | No project-specific remote backup or repository exists. | Establish version control and an approved backup location during project setup. | Open |

## Assumptions for the proposed functional prototype

| ID | Assumption | Reason | Validation point |
|---|---|---|---|
| ASM-001 | Backend source prototype covers current P1-P10 priorities, but no integrated workflow or product UI is verified. | User explicitly requested all ten backend priorities; MVP and pilot scope remain unapproved. | Phase 1 and Phase 5
| ASM-002 | Seed at least two synthetic societies even if only one is shown in the normal demo. | Cross-tenant isolation cannot be meaningfully tested with a single tenant. | Prototype architecture and tests |
| ASM-003 | Seeded demo accounts authenticate with fixed seeded roles; no role selector is used. | Production onboarding and identity lifecycle remain unresolved. | Before pilot or account lifecycle work
| ASM-004 | Backend role and society scope checks are implemented in source, but their database behavior has not been proven. | Runtime depends on unavailable PostgreSQL/Valkey services. | Database-backed authorization tests
| ASM-005 | Finance summary is a simple synthetic demonstration: amounts in paise, assessed/collected/expense sums and collected less expenses for fund display. | Accounting and reconciliation definitions remain unresolved. | Before a finance demo is interpreted as accounting
| ASM-006 | Local development uses Docker Compose for PostgreSQL and Valkey, with a local S3-compatible service only if file upload is included. | The confirmed stack requires local service parity without production credentials. | Bootstrap |
| ASM-007 | Prototype language is English with India-specific currency/date presentation. | Initial locale in the stack specification is `en-IN`; more languages are unconfirmed. | Phase 1 and UI review |
| ASM-008 | Real SMS, email delivery, payment, utility, gate hardware and identity-verification providers are out of scope. | Providers and operational responsibilities are unselected. | Prototype acceptance |
| ASM-009 | Current package lock and peers/build checks pass; exact dependencies are pinned through the lockfile. | A new install and runtime integration should be verified in the target environment. | Dependency changes and clean setup

## Open decisions for the product owner or later project phases

Not every item blocks a synthetic prototype, but each must be resolved before the corresponding production behavior is claimed:

- Whether the prototype's proposed notice, complaint, work-order and aggregate finance workflow is the desired demonstration.
- Whether the first prototype should include household member creation.
- The exact role and permission matrix.
- Whether an approved tenant-level admin can configure roles or only fixed demo roles are needed.
- Financial formula, reporting period and reconciliation terms.
- Family-member lifecycle and tenant authority.
- Visitor QR pass fallback and operational gate procedure.
- Required browser versions and languages.
- Hosting provider, data location, availability, backup location, RPO and RTO.
- Legal allocation of society and SaaS provider responsibilities.

## Assumptions that must never be presented as fact

- A demo login is not production authentication.
- A prototype database is not production accounting.
- A synthetic QR validation screen is not a secure gate deployment.
- A technology design is not a security certification.
- A technical control checklist is not a legal compliance certification.
- A listed provider or adapter pattern does not mean an external integration exists.
- A successful local test does not establish production availability, scale or recovery.





