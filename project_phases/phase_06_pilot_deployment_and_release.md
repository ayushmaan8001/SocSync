# Phase 6 — Pilot, Deployment and Release

## Summary

This phase introduces SocSync to a controlled real society, validates operational assumptions, and then releases the approved build through a monitored and recoverable production process.

## Current status

**Not started.** No pilot society, production account, environment or deployment exists.

## Work completed so far

No pilot or deployment activity has been completed.

## Work to be completed

### Pilot preparation

- Select a representative pilot society.
- Define pilot scope, users, duration, support contacts and success criteria.
- Configure society structure, roles and policies.
- Clean, validate and import approved initial data.
- Train managers, security personnel and resident representatives.
- Prepare support, incident and feedback channels.

### Production preparation

- Provision infrastructure through reviewed Terraform.
- Configure domains, TLS, WAF, networking, IAM, secrets and encryption.
- Provision database, Valkey, object storage and monitoring.
- Configure backups, retention, alerts and restoration procedures.
- Complete production security and readiness checks.

### Controlled rollout

- Deploy the approved release.
- Run migrations and smoke tests.
- Enable users or modules in controlled groups.
- Monitor errors, latency, jobs, database, cache and notification delivery.
- Collect pilot feedback and operational metrics.
- Correct pilot blockers through the normal change and verification process.

### Release decision

- Compare pilot evidence against success and failure thresholds.
- Decide to expand, extend the pilot, pause or roll back.
- Record the decision and evidence.
- Publish approved release notes and operational documentation.

## Why this work is required

Real society operations reveal policy, training, data-quality, connectivity and support issues that test environments cannot fully reproduce. A controlled pilot limits impact while producing evidence for broader release.

## Alternatives considered

### Launch to multiple societies immediately

This gathers more feedback quickly, but multiplies support load and the consequences of an incorrect assumption.

### Internal demonstration without a live pilot

This is easier to control, but does not validate actual residents, guards, managers, society data or day-to-day operations.

### Selected approach

Use one controlled pilot society, gated feature activation, close monitoring and explicit expansion criteria.

## Why this approach was selected

It provides realistic evidence while preserving a manageable support and risk boundary. Problems can be corrected before they affect many societies.

## Trade-offs

- A single pilot may not represent every society type.
- Pilot support can require significant hands-on work.
- Gated rollout takes longer than immediate general availability.
- Pilot-specific requests must be evaluated carefully to avoid hardcoding one society's rules.

## Deliverables

- Pilot agreement and scope.
- Configured production environment.
- Approved data migration and validation report.
- Training and support materials.
- Deployment and rollback record.
- Monitoring dashboards and alert routing.
- Pilot findings and fixes.
- Go, extend, pause or rollback decision.
- Release notes and production runbooks.

## Exit criteria

- Production deployment and rollback are proven.
- Pilot users can complete agreed workflows.
- No unresolved critical security, data-integrity or operational issue remains.
- Monitoring and support ownership are active.
- Backups and restoration are operational.
- Pilot success thresholds are met or an explicit alternative decision is recorded.
- Broader release is approved with evidence.

## Detailed activity record

No pilot, deployment or release activity has been completed yet.

