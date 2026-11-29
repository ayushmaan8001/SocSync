# Phase 1 - Product Planning and Discovery

## 1. Summary

Phase 1 defines the product direction and makes the next requirements and prototype decisions reviewable. This record establishes a planning baseline for SocSync: a multi-tenant SaaS product that helps Indian residential societies coordinate recurring operations through role-based workflows and society-controlled settings. It preserves confirmed module requirements and identifies commercial, operational, and pilot choices that still need validation.

## 2. Current status

**In progress.** A product planning baseline has been documented, but it has not been validated with target societies or approved as a complete business plan. Pricing, pilot selection, budget, team, schedule, operating targets, and some MVP priorities remain unresolved. No application implementation exists. The project-specific Git boundary remains an implementation blocker as recorded in `docs/PROJECT_STATE.md`.

## 3. Work completed

### Product vision and mission

**Vision:** Residential communities can manage everyday operations through a dependable, understandable shared service that gives each role the information and actions it needs.

**Mission:** Provide Indian residential societies with one secure, society-configurable platform for communicating updates, coordinating residents and staff, handling issues and maintenance, and presenting operational information with appropriate accountability.

### Problem statement

Residential societies commonly coordinate notices, household records, complaints, maintenance work, visitor access, amenities, and financial updates across disconnected channels and informal processes. This can make information hard to target or find, ownership of follow-up unclear, and operational status difficult to review. SocSync proposes to bring selected workflows into one auditable service while keeping each society's records separate and respecting role-specific access. The scale of these problems and which workflows matter most must be validated with actual societies before MVP commitment.

### Target customers and stakeholders

- **Primary customer and tenant:** An Indian residential society, apartment complex, housing association, or RWA that chooses to use and configure its own SocSync tenant.
- **Economic and governance stakeholders:** Society committee or elected office holders, treasurer/finance personnel, and the authorized decision-makers who approve adoption and operational rules.
- **Daily operational stakeholders:** Society manager/administrator, security team, maintenance/operations staff, approved vendors or contractors, and residents.
- **Resident stakeholders:** Owners, tenants, and household/family members who are authorized for the relevant unit and workflows.
- **Platform stakeholders:** SocSync platform operations, support, and platform administrators who run the SaaS service and assist customer tenants under controlled access.
- **External parties:** Visitors and delivery/service workers may participate in a visitor workflow without necessarily receiving a SocSync account. Payment, messaging, identity, and utility providers are possible future integration stakeholders, not confirmed partners.

### Proposed user categories

These are product categories for planning, not a finalized permission matrix. A person may hold more than one society role where policy permits.

| Scope | Proposed category | Planning responsibility |
|---|---|---|
| Platform | Platform administrator | Tenant provisioning, platform configuration, plan administration, and operational controls; not routine society operations. |
| Platform | Support/operations agent | Troubleshoot service issues using appropriately scoped, time-limited, auditable access where needed. |
| Society | Society manager/administrator | Configure society operations and settings; manage notices, workflows, and authorized records. |
| Society | Committee/governance member | Review or approve society matters according to delegated authority. |
| Society | Treasurer/finance user | Maintain or review financial records and summaries according to society policy. |
| Society | Security supervisor/guard | Perform authorized gate and visitor tasks; relevant owner and tenant contacts are visible to authorized security staff per the confirmed requirement. |
| Society | Maintenance/operations staff | Receive and update assigned work and operational status. |
| Society | Owner/resident | Use resident-facing workflows for the unit and society. |
| Society | Tenant/resident | Use resident-facing workflows for the authorized unit and occupancy. |
| Household | Family/household member | Use permitted household workflows; confirmed direction allows an authorized person to add family members without per-member privacy controls. |
| External workflow | Visitor/delivery/service worker | Be represented in a visitor process; account, identity capture, and retention rules are not yet decided. |
| Society/external | Approved vendor/contractor | Participate in assigned work only if a later workflow grants access; account lifecycle and scope remain open. |

### Business objectives

The proposed business objectives are to:

1. Provide a repeatable SaaS service that can onboard multiple societies while isolating each society's configuration and records.
2. Reduce the effort and uncertainty involved in targeted communications and issue/work follow-up.
3. Make operational histories and aggregate information easier for authorized society stakeholders to review.
4. Establish a modular product foundation that can add society workflows without premature microservices or unneeded automation.
5. Validate customer adoption, operational value, support burden, and a viable subscription model before setting prices or scaling sales.

These are planning objectives, not evidence of achieved customer outcomes or revenue.

### Prototype and MVP boundaries

- **Current implementation:** None. Existing artifacts are documentation only.
- **Functional prototype proposal:** A bounded synthetic-data demonstration of society setup, role-aware notice targeting, complaint handling, basic work orders, and manager-configured aggregate maintenance visibility. It is a workflow-learning artifact, not a release or production system. See `docs/PROTOTYPE_SCOPE.md`.
- **MVP working hypothesis:** A pilotable service focused on the highest-value operational workflows: society and unit setup; controlled manager/resident/security access; household member addition; targeted notices; complaints with resident identity visibility choice and manager identity access; basic maintenance/work follow-up; configured aggregate maintenance transparency; and an initial visitor verification path only if its safe operational requirements are defined. Authentication, auditability, backup/recovery, support and tenant-isolation requirements are release foundations, not optional demo polish.
- **MVP remains unapproved:** Payment collection, utility integrations, full accounting, all 15 modules, complete workflow breadth, and production delivery expectations are not assumed to fit the first release. The MVP boundary must be decided after user validation, permission design, risk review, and pilot constraints.

### Long-term roadmap (proposed sequencing)

1. **Planning and discovery:** Validate user problems, target society profile, MVP hypotheses, pilot measures, responsibilities, delivery constraints, and business assumptions.
2. **Requirements and experience design:** Define permission matrix, core user journeys, data lifecycle, acceptance criteria, and architecture/security details for selected release workflows.
3. **Functional prototype:** Demonstrate a small end-to-end workflow using synthetic data and local infrastructure; test assumptions with representative users where feasible.
4. **Pilot-ready MVP:** Implement the approved priority workflows, tenant isolation, production-grade identity/access controls, operational monitoring, support procedures, recovery approach, and a limited society pilot plan.
5. **Operational expansion:** Use pilot findings to improve reliability and usability, then add selected modules such as parking, events, documents, broader amenity operations, and vendor coordination according to evidence and capacity.
6. **Future integrations and scale:** Consider payment and utility services, message delivery providers, advanced analytics, and larger-scale operations after partner, cost, security, and customer needs are validated. AI remains optional and requires a concrete operational problem and explicit review.

This is a sequence hypothesis, not a dated commitment. Dependencies and order may change after discovery.

### Operational and technical constraints

- The confirmed stack and modular-monolith direction in `docs/TECH_STACK.md` are controlling; backend is NestJS, never Django.
- PostgreSQL remains the authoritative durable business-data store; Valkey supports cache/job infrastructure and is not the source of truth.
- Every society's records and operations require server-enforced tenant isolation and permission checks.
- Managers configure society-specific operating settings; their authority does not extend to other tenants or platform-level controls.
- User roles, financial visibility, visitor workflows, and household access have security and privacy implications that need explicit requirements and verification.
- Payments and utility services are future integrations; the first prototype excludes real money movement and live utility calls.
- No production hosting region, budget, team, timeline, support window, scale target, recovery objective, or service-level commitment is confirmed.
- The current folder is not an independent Git repository; do not begin source implementation until its safe project Git boundary is resolved.
- Use synthetic data in demonstrations. Avoid claiming legal compliance, security certification, or external capability without evidence.

### Major project risks

| Risk | Current response |
|---|---|
| User needs and module priorities are based mainly on transferred material, not validated discovery | Treat MVP and roadmap as hypotheses; validate with managers, committee, residents and operational staff. |
| Broad feature set makes MVP unbounded | Select only validated, dependency-ready workflows; defer remaining modules. |
| Role mistakes or tenant leakage expose household or society data | Define action/scope permissions and test backend enforcement and cross-tenant denial. |
| Financial definitions and authority differ between societies | Specify accounting terms, permitted changes, visibility, approvals, and audit history before finance implementation. |
| Visitor/contact workflows create sensitive data and operational risk | Define minimum collection, authorized access, verification fallback, retention, and incident handling before pilot. |
| SaaS operation and support cost are unknown | Measure support effort and infrastructure cost during prototype/pilot planning before pricing or scale claims. |
| Repository boundary prevents reliable change history | Resolve the project-specific Git boundary before implementation. |
| Integrations or automation add cost without validated value | Add only after an evidenced workflow need and feasibility review; AI is not an initial dependency. |

Detailed assumptions and prototype risks remain in `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md`.

### Measurable product success criteria (proposed pilot hypotheses)

No baseline or pilot data exists. The following are candidate measures and initial thresholds to ratify before a real pilot; they are not promises or achieved results.

| Outcome | Measure and proposed initial threshold | Evidence source |
|---|---|---|
| Core workflow usability | At least 80% of representative participants complete each selected core task without facilitator intervention. | Observed task sessions with role-specific participants. |
| Notice targeting correctness | 100% of intended demo/pilot audience can access the notice and zero out-of-scope users can access it in verification cases. | Targeted workflow checks and backend authorization tests. |
| Complaint accountability | Managers can identify the submitter in every complaint mode; resident identity disclosure follows the complainant's choice in all acceptance cases. | Role-based acceptance tests. |
| Tenant separation | Zero cross-tenant reads or writes in the defined negative test suite. | Automated API/database tests and security review. |
| Workflow completion | At least 80% of invited pilot participants who begin a selected workflow complete it, measured per workflow and role. | Anonymized event counts or moderated pilot records, with denominator and exclusions stated. |
| Operational usefulness | Participating manager and operations users report that the selected workflow reduced a named coordination step or made its status easier to find; collect baseline and follow-up examples before claiming reduction. | Structured pilot feedback and process comparison. |
| Service burden | Track support requests, time to resolution, failed tasks, and operational incidents per society; set a numeric service threshold only after pilot volume and staffing are known. | Support and operations log. |

Thresholds are proposed starting points, not validated targets. Pilot design must define sample size, collection method, privacy, and baseline before interpreting results.

### Proposed SaaS business model (unpriced hypothesis)

The working business-model hypothesis is a recurring subscription paid by a society, with plan differentiation based on a transparent unit-count band and/or included capabilities. Optional paid service tiers or integrations can be evaluated later. Do not publish prices until willingness-to-pay, onboarding/support cost, infrastructure cost, tax/accounting treatment, and customer procurement expectations are researched.

Alternatives for future validation include a flat per-society subscription, per-unit pricing, feature tiers, or a combination. Per-transaction charges are not selected and should not be assumed for future payment integrations. Advertising or sale of resident personal data is outside the product direction. No pricing, revenue, or unit economics are verified.

### Society management versus platform management

| Responsibility | Society-level manager / delegated society roles | SocSync platform-level operations |
|---|---|---|
| Tenant structure and settings | Manage that society's towers, floors, units, local operational rules, publication scope and feature settings within the service. | Provision and operate tenant containers/service configuration; define platform-wide capabilities and safeguards. |
| People and access | Administer society users and roles within that society's approved authority. | Operate platform accounts and access infrastructure; do not grant society permissions on behalf of a tenant without an approved support process. |
| Daily workflows | Manage that society's notices, complaints, maintenance, facilities, and permitted financial visibility. | Do not make routine society decisions or alter society records as the society's manager. |
| Cross-society data | No access to another society's records through manager privileges. | May process tenant data to operate the service; any support access to tenant content must be narrowly scoped, justified, time-limited, and auditable. Detailed support-access policy remains open. |
| Plans and service operation | Select/configure service options available to the society; payment terms remain to be determined. | Manage platform availability, plan catalogue, technical operations, platform security, incident response, and support processes. |

The table establishes a boundary, not a complete permission model. Legal roles, emergency access, support approval, and account suspension rules require later specification.

## 4. Work remaining

- Validate the problem statement and priority workflows with representative Indian societies and users.
- Decide the target initial customer profile, pilot society, and MVP feature set.
- Ratify or revise proposed success thresholds and define pilot measurement method/sample.
- Research willingness-to-pay, onboarding/support costs, and subscription structure before pricing.
- Confirm business owner, team capacity, budget, schedule, deployment/region, support expectations, scale, availability and recovery needs.
- Complete role/action/scope permissions, user lifecycle, data retention and support-access rules.
- Resolve the safe project Git boundary before implementation.
- Carry selected MVP workflows into Phase 2 requirements and acceptance criteria.

## 5. Why the work is required

SocSync covers resident and household records, finance, complaints, security, communications, and shared facilities. Product scope and role boundaries affect both architecture and user trust. A documented, evidence-seeking baseline keeps implementation focused while identifying decisions that require customers, domain specialists, or operating data rather than guesswork.

## 6. Alternatives considered

### Start building the entire 15-module product

This would create broad visible coverage but would multiply unvalidated workflows, permissions, and operational dependencies before the team knows what customers need first.

### Build only a static showcase

A static presentation would be quick to produce but would not test tenant isolation, role behavior, or the end-to-end operating workflows that create product risk.

### Commit to pricing and dated roadmap now

This can make plans appear decisive, but there is no validated cost, demand, team, or customer evidence on which to base a price or schedule.

## 7. Why the selected approach was chosen

Use a focused synthetic-data functional prototype to learn about a small group of cross-role workflows, then ratify an MVP from discovery and pilot evidence. Keep business model and success thresholds explicit as hypotheses until they can be tested. Preserve all previously confirmed technology and module decisions without pretending the broader product is already specified.

## 8. Trade-offs

- Discovery and safety foundations delay broad feature development, but reduce expensive rework in permissions and data boundaries.
- A narrow prototype cannot prove production-scale reliability, customer demand, compliance, or sustainable unit economics.
- Proposed metrics add structure, but thresholds can mislead if sample size and measurement method are not validated.
- Unit-band subscription is easy to explain as a hypothesis, but pricing basis and willingness-to-pay remain unknown.
- Society-configurable operations support local variation, while increasing configuration, testing, and support complexity.
- Platform support access can help resolve service issues, while requiring strict governance and audit design.

## 9. Deliverables

- This Phase 1 planning baseline, with vision, mission, problem statement, stakeholders, user categories, objectives, boundaries, roadmap, constraints, risks, candidate measures, business-model hypothesis, and responsibility split.
- `docs/PROJECT_STATE.md` updated with current planning status, decisions, and remaining work.
- `docs/PROTOTYPE_SCOPE.md` updated to distinguish current implementation, functional prototype, MVP hypothesis, future roadmap, and exclusions.
- `PROJECT_CONTINUITY_LOG.md` updated with the new decision/change IDs and resumption point.

## 10. Exit criteria

Phase 1 can be completed when:

- Representative users or reliable domain evidence validate the target problem and initial customer profile.
- Product owner approves the MVP scope and pilot boundaries.
- Success measures have defined methods, owners, and realistic thresholds.
- Business model assumptions have an evidence plan and no unsupported price commitment.
- Team, budget, schedule, hosting, support, availability, backup and recovery constraints are documented at a level sufficient for subsequent planning.
- Major permissions, data lifecycle, and platform-versus-society boundaries are sufficiently clear to enter requirements and design.
- Project Git boundary is safe for implementation and review.
- Remaining high-impact questions have an owner and planned resolution point.

These criteria are not all met; Phase 1 remains **in progress**.

## 11. Chronological activity record

### 2026-11-28 - Initial planning artifacts

Created continuity, technology-stack, module-requirements and phase-structure documentation. NestJS was confirmed as the backend. No application implementation began.

### 2026-11-28 - Repository and prototype-readiness audit

Audited the existing files, project documents, Git boundary, configuration and absence of source/manifests/tests. Created `docs/PROJECT_STATE.md`, `docs/PROTOTYPE_SCOPE.md`, and `docs/PROTOTYPE_RISKS_AND_ASSUMPTIONS.md`. Corrected the TypeScript heading in the stack specification. Application implementation remains unstarted.

### 2026-11-28 - Product planning baseline

Documented the vision, mission, problem statement, customer and user categories, business objectives, prototype/MVP distinction, proposed roadmap, operating constraints, risks, candidate pilot measures, unpriced SaaS model hypothesis, and platform-versus-society responsibility boundary. Preserved confirmed module requirements. Marked unvalidated business and pilot choices as open; Phase 1 remains in progress.
