# Phase 2 - Requirements Engineering

## 1. Summary

Phase 2 translates SocSync's product and module direction into uniquely identified, testable specifications that say who may do what, to which resources, within which scope, and how the system handles exceptions. This checkpoint creates a prototype-focused specification set for all 15 modules, with detailed P0 behavior for the proposed synthetic prototype and clear non-MVP boundaries for later modules.

## 2. Current status

**In progress.** Initial requirements, role and permission, business-rule, use-case, NFR and acceptance documents have been created. They are planning specifications, not code or verified behavior. Several policy choices, role assignments and non-functional production targets remain open. Phase 1 is also still in progress; starting requirements work does not mark Phase 1 complete. Source implementation remains blocked until the project Git boundary is resolved and prototype assumptions are approved.

## 3. Work completed

- Reviewed all 15 modules in `docs/MODULE_REQUIREMENTS.md` and retained its confirmed product-owner amendments.
- Established stable `FR-*`, `NFR-*`, `BR-*`, `AC-*`, and `UC-*` identifiers.
- Defined the requested 11 role categories using RBAC combined with resource and scope checks in `docs/requirements/ROLE_PERMISSION_MATRIX.md`.
- Specified functional requirements for every module, distinguishing prototype, pilot/MVP candidate, later capability and unresolved policy in `docs/requirements/FUNCTIONAL_REQUIREMENTS.md`.
- Recorded cross-cutting security, isolation, reliability, accessibility, performance, data and operational requirements in `docs/requirements/NON_FUNCTIONAL_REQUIREMENTS.md`.
- Consolidated confirmed rules, prototype defaults, exceptions, conflicts and open decisions in `docs/requirements/BUSINESS_RULES.md`.
- Linked testable scenarios to requirements in `docs/requirements/ACCEPTANCE_CRITERIA.md`.
- Defined synthetic prototype workflows, actors, preconditions, flows and exceptions in `docs/requirements/PROTOTYPE_USE_CASES.md`.
- Updated `docs/MODULE_REQUIREMENTS.md` to reference the specifications.

## 4. Work remaining

- Review and confirm the proposed scope, role grants, demo defaults and open decisions with the product owner; validate finance definitions with a suitable finance/domain reviewer.
- Decide any blocking requirements before design, especially member addition authority, complaint reopening/closure policy, finance accounting basis, Manager/Treasurer delegation, visitor fallback and retention, and amenity capacity/fee/cancellation behavior.
- Confirm prototype use-case scope and thresholds while preserving synthetic-only operation.
- Define a data dictionary, field classification, retention/deletion/export rules, audit event catalogue and API-level error conventions before design/implementation.
- Set pilot targets for capacity, availability, performance, backup/recovery, support and browser/device coverage based on actual operating assumptions.
- Resolve Phase 1 validation and the project-specific Git boundary before application source work.
- Add design, implementation and test trace links as those later artifacts are created; no code or tests are claimed by this documentation checkpoint.
- Elaborate later module requirements before any of those modules are selected for an MVP/release.

## 5. Why this work is required

Module names alone are too broad to build safely. SocSync's multi-tenant records, financial summaries, complaint identity choices, visitor contacts, security events and amenity rules require precise, testable authorization and state behavior. Traceable IDs and explicit exceptions prevent engineers or tests from silently inventing policy.

## 6. Alternatives considered

### Treat the module baseline as sufficient

This would preserve flexibility but leave data visibility, state transitions, role boundaries and error handling ambiguous.

### Specify every future module to production detail now

This could create a large document set, but distant requirements would be speculative and likely stale before implementation.

### Use only user stories

Stories are approachable for planning but do not fully capture permission intersections, tenant isolation, financial definitions, idempotency, audit, exceptions and acceptance evidence.

## 7. Why the selected approach was used

Use progressive detail: implementation-oriented requirements for a bounded synthetic prototype and cross-cutting safeguards, and capability-level IDs plus explicit TBDs for non-MVP modules. Combine RBAC with resource and scope authorization, then trace requirements to acceptance criteria and use cases. This preserves coverage of all 15 modules without claiming that all belong in the prototype.

## 8. Trade-offs

- A large stable ID catalogue improves traceability but adds documentation upkeep.
- Prototype defaults make selected workflows implementable, while remaining explicitly non-production policies.
- A role matrix is safer than informal role names but still requires validation and may be revised before a real pilot.
- Measurable prototype targets enable test planning but do not establish production SLOs or compliance.
- Non-MVP requirements remain less detailed and cannot be implemented directly without future elaboration.
- Some controls (support break-glass, account lifecycle, retention, offline visitor procedure) intentionally remain open because the user has not approved a policy.

## 9. Deliverables

| Deliverable | Owner | Status | Verification evidence |
|---|---|---|---|
| `docs/requirements/ROLE_PERMISSION_MATRIX.md` | Product owner/architecture | Draft baseline | Includes all 11 roles, RBAC/resource/scope model and boundaries. |
| `docs/requirements/FUNCTIONAL_REQUIREMENTS.md` | Product owner/requirements | Draft baseline | All 15 modules have stable FR identifiers and release status. |
| `docs/requirements/NON_FUNCTIONAL_REQUIREMENTS.md` | Architecture/security/operations | Draft baseline | Covers security, data, reliability, performance, accessibility, maintainability and operations; targets marked provisional/TBD. |
| `docs/requirements/BUSINESS_RULES.md` | Product owner/domain reviewers | Draft baseline | Confirmed, prototype-only and unresolved rules are distinguished; exceptions/conflicts recorded. |
| `docs/requirements/ACCEPTANCE_CRITERIA.md` | Requirements/QA | Draft baseline | Acceptance IDs link to functional requirements; execution not claimed. |
| `docs/requirements/PROTOTYPE_USE_CASES.md` | Product/UX/engineering | Draft baseline | Primary use cases include actors, preconditions, flows, exceptions and outcomes. |
| `docs/MODULE_REQUIREMENTS.md` | Requirements | Updated | Cross-reference to the detailed specification set. |
| `PROJECT_CONTINUITY_LOG.md` | Project owner | To update in this checkpoint | New decision/change IDs and next resumption point. |

## 10. Exit criteria

Phase 2 is complete when:

- Product owner reviews and approves the MVP/prototype scope and priority assignments.
- Every MVP action has an actor, resource, scope, permission, state rule and negative case.
- Blocking business rules have an owner and are resolved or formally deferred with an explicit prototype policy.
- Data fields, sensitivity, retention, correction, deletion and export behavior are sufficiently specified for design.
- Critical workflows have stable transitions, errors, retries, concurrency behavior and acceptance evidence.
- Non-functional targets are approved for the intended environment and are not confused with prototype hypotheses.
- Requirements are traceable into design, implementation work and executed tests.

These criteria are not yet met. Requirements are draft baseline; Phase 2 remains **in progress**.

## 11. Chronological activity record

### 2026-11-28 - Prototype requirements baseline created

**Summary**

Created a first requirements specification set for all 15 modules and the 11 requested role categories.

**What was done**

Added the role/permission matrix, functional requirements, non-functional requirements, business rules, acceptance criteria and prototype use cases. Updated the module baseline to point to these artifacts. Confirmed module overrides remain intact and non-MVP scope is labeled.

**Why it was done**

The product owner requested implementation-ready prototype specifications, unique requirement IDs, role permissions and a record of contradictions and unresolved decisions before implementation.

**Alternatives**

Using module names only, writing only stories, or fully specifying all later product features.

**Selection rationale**

Progressive detail supports the synthetic prototype while preventing the 15-module catalog from being misread as a commitment to ship every module in the MVP.

**Trade-offs**

Prototype behavior is specific where needed, but some business decisions remain TBD; all later capabilities will need deeper requirements work before implementation.

**Verification**

Read the source module baseline, prior phase record, continuity decision register and project state before editing. Checked document structure and identifier assignment. No application code was modified and no tests were run.

**Next resumption point**

Review and resolve the open decisions in `docs/requirements/BUSINESS_RULES.md`; validate role grants and prototype boundaries, then carry approved requirements into Phase 3 design after resolving Phase 1 and Git-boundary prerequisites.
