# SocSync Development Rules

## Summary

These rules apply to every SocSync planning, documentation, design, implementation, verification, deployment, and operations task. They preserve the confirmed architecture, protect existing project work, and keep project state recoverable.

## Project boundary and inspection

- Work only inside `D:\SocSync` and its existing repository.
- Inspect the current files, relevant documentation, repository state, and latest change and decision IDs before making changes.
- Preserve existing documentation and source files. Remove or replace a file only when the requested outcome requires it and the reason is documented.
- Do not initialize, restructure, or write outside the project repository as an incidental implementation step.

## Confirmed technology direction

Use `docs/TECH_STACK.md` as the primary stack specification and check package compatibility before adding dependencies.

- Architecture is a modular monolith.
- Frontend uses Next.js, React, and TypeScript.
- Backend uses NestJS and TypeScript with Fastify.
- PostgreSQL is the authoritative source of durable business data.
- Drizzle ORM manages database access and migrations.
- Valkey and BullMQ support cache and job infrastructure. Valkey is not the permanent source of truth.
- NestJS WebSocket gateways support approved real-time workflows.
- Files use private S3-compatible object storage.
- Frontend data management uses TanStack Query.
- Forms use React Hook Form and Zod.
- Styling uses Tailwind CSS and accessible Radix UI primitives.
- Testing uses Vitest, Supertest, Playwright, and Testcontainers where applicable.
- Local services use Docker Compose.
- CI/CD uses GitHub Actions.
- Never introduce Django.
- Do not replace a confirmed technology without recording the reason, alternatives, compatibility implications, and a new decision.
- Do not invent package versions. Verify current versions and compatibility from authoritative package documentation before installation.

## Architecture and data rules

- Keep frontend presentation and interaction responsibilities separate from backend business rules and authorization.
- Preserve the modular monolith. Do not introduce microservices without a documented need and approved architecture decision.
- Enforce society-level tenant isolation in the backend and database access patterns.
- Check authorization at every backend entry point, including APIs, jobs, WebSockets, exports, file access, and administrative operations.
- Hiding a frontend control is not an authorization check.
- Use database migrations for schema changes. Do not manually alter production-style schemas.
- Keep PostgreSQL as the durable source of truth.
- Treat Valkey as transient infrastructure. Durable state must be recoverable from PostgreSQL or approved object storage.
- Keep secrets and credentials out of source code and documentation.

## Data and privacy rules

- Use synthetic demonstration data only.
- Never use real residents' personal information in examples, development fixtures, screenshots, tests, or demonstrations.
- Minimize personal data in logs, error messages, analytics and test artifacts.
- Do not claim legal compliance, security certification, or external integration capabilities without completed evidence and appropriate review.
- Document data access, retention, audit and deletion implications when changing a workflow that handles personal, financial, household or visitor data.

## Dependency and implementation rules

- Inspect existing dependencies and package files before adding a dependency.
- Verify compatibility with the confirmed runtime, framework, deployment target and other selected packages.
- Avoid unnecessary dependencies and premature infrastructure.
- Implement small, reviewable changes consistent with existing patterns.
- Preserve backwards compatibility where existing callers or stored data rely on it, unless the requirement explicitly changes behavior.
- Use migrations and explicit data-transition plans for persisted changes.
- Make retries, repeated callbacks, concurrent actions and partial failures safe for durable operations.

## Verification rules

- Run relevant tests after implementation changes.
- Run the checks that match the changed behavior, including tenant and permission tests for authorization-sensitive work.
- Report the actual command and outcome. Never claim a test passed unless it ran successfully.
- Distinguish tests that were not run from tests that failed.
- Do not mark an SDLC phase complete because a prototype or partial implementation exists.
- Do not add tests without reason. Add or update tests when required by the behavior, repository conventions, user instructions, or a specific regression risk.

## Documentation and continuity rules

- Every major change must be documented.
- Update `PROJECT_CONTINUITY_LOG.md` and the relevant phase file during the same session as the change.
- Inspect the latest change and decision IDs before adding a new entry. Continue the existing sequence without reusing IDs.
- Record what changed, why, alternatives considered, selection rationale, trade-offs, affected files, verification, unresolved matters and the next resumption point.
- Keep completed work separate from planned work.
- Preserve historical decisions. Record reversals and corrections as new entries rather than silently rewriting history.

## Working with product requirements

- Use confirmed product-owner decisions and `docs/MODULE_REQUIREMENTS.md` as requirements sources.
- Treat suggestions in transferred LLM conversations as context until the product owner confirms them.
- For a prototype, make reasonable documented assumptions for non-critical details and continue useful work.
- Record material assumptions and keep legal, financial, security and provider-dependent matters within the evidence available.
- Keep every phase's deliverables and exit criteria current in `project_phases/`.

## Required completion report

For a project-changing task, report:

1. What changed and why.
2. Which files or systems were affected.
3. Which tests or checks were run and their actual results.
4. Important assumptions, risks or unresolved work.
5. The next resumption point when work remains.

