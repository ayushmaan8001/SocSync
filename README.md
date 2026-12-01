<p align="center"><img src="apps/web/public/socsync-logo.png" alt="SocSync — Society Management Platform" width="560"></p>
<p align="center">A shared workspace for the everyday work of residential communities.</p>
<p align="center"><a href="#getting-started">Get started</a> · <a href="docs/PROTOTYPE_DEMO_GUIDE.md">Demo guide</a> · <a href="docs/design/SYSTEM_ARCHITECTURE.md">Architecture</a></p>

---

SocSync brings society management, resident services and security operations into one application. Each society has independent records, settings and permissions. Built for residential communities in India, it uses a modular monolith with separate web and API applications.

**Development prototype.** Manager login and dashboard access have been verified against local PostgreSQL and Valkey. Other business workflows still require integration and acceptance testing. This is not a production release.

## Workspaces

| Workspace | Interface and backend capabilities |
| --- | --- |
| Management | Society structure, targeted announcements, complaints, maintenance work and financial visibility |
| Residents | Household members, relevant announcements, complaints, maintenance statements, visitor passes and amenities |
| Security | Manual visitor pass verification, relevant owner/tenant contacts and entry/exit operations |

Backend permissions enforce role and society scope. Announcements support society, tower and floor audiences. Personal statements are separate from configurable financial summaries. Visitor passes are validated on the server. Fees are demonstration amounts; no real payments are processed.

Camera QR scanning, visitor history feeds, profile editing, external payments and notification workers remain incomplete. See the [prototype scope](docs/PROTOTYPE_SCOPE.md) and [known limitations](docs/testing/KNOWN_LIMITATIONS.md).

## Stack

| Layer | Technology |
| --- | --- |
| Web | Next.js, React, TypeScript, Tailwind CSS |
| Forms and data | React Hook Form, Zod, TanStack Query |
| API | NestJS with Fastify |
| Database | PostgreSQL and Drizzle ORM |
| Sessions and job infrastructure | Valkey and BullMQ |
| Verification | Vitest, Supertest, Playwright |
| Local infrastructure | Docker Compose |

The [technology specification](docs/TECH_STACK.md) records the wider architectural direction. Installed infrastructure libraries do not imply every integration is implemented.

## Getting started

Requires Node.js 26, pnpm 12.23.0 and Docker with Compose. Resolved dependencies are recorded in `pnpm-lock.yaml`.

```sh
git clone https://github.com/ayushmaan8001/SocSync.git
cd SocSync
pnpm install --ignore-scripts
```

Copy `.env.example` to `.env`. Replace `POSTGRES_PASSWORD`, update the password in `DATABASE_URL` to match, and set your own `DEMO_ACCOUNT_PASSWORD` of at least 12 characters.

```sh
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Service | Address |
| --- | --- |
| Web | http://localhost:3000 |
| API documentation | http://localhost:4000/api/docs |
| Readiness | http://localhost:4000/api/v1/health/ready |

Use `localhost` consistently for the web and API so session cookies work correctly. Compose exposes PostgreSQL on loopback port **5433** and Valkey on **6380**. Named volumes retain database data when containers stop.

### Demo accounts

All demo accounts use the password you configured locally. The seed creates two synthetic societies: `lakeview-residency` and `cedar-gardens`.

| Role | Lakeview email |
| --- | --- |
| Manager | `manager@lakeview-residency.demo.socsync.local` |
| Owner | `owner@lakeview-residency.demo.socsync.local` |
| Tenant | `tenant@lakeview-residency.demo.socsync.local` |
| Security guard | `security.guard@lakeview-residency.demo.socsync.local` |
| Treasurer | `treasurer@lakeview-residency.demo.socsync.local` |
| Maintenance manager | `maintenance.manager@lakeview-residency.demo.socsync.local` |

Replace `lakeview-residency` with `cedar-gardens` for the second society. Roles are assigned by the backend. All identities are synthetic.

## Development

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e --workers=1
```

Browser tests use Microsoft Edge. Authenticated tests require the running API, migrated database and seeded accounts; login coverage is skipped when no demo password is configured. Keep development servers running before browser tests on Windows.

After schema changes, run `pnpm db:generate`, review the SQL, then run `pnpm db:migrate`. Existing migrations are sufficient for initial setup.

The latest local checkpoint passed lint, type checking, production builds, **31 Vitest tests** and **2 browser tests**. Browser coverage checks responsive sign-in rendering and manager login/dashboard access. This does not establish full tenant isolation or coverage of every module. See the [verification report](docs/testing/PROTOTYPE_TEST_REPORT.md).

## Repository map

```text
apps/api/          NestJS modules, schema, migrations and seed
apps/web/          Next.js application
packages/          Shared contracts and validation
scripts/           Workspace tooling
tests/             Browser scenarios
docs/              Requirements, design and verification
project_phases/    Planning and phase activity records
```

## Project records

- [Project state](docs/PROJECT_STATE.md) — current checkpoint and historical audit
- [Module requirements](docs/MODULE_REQUIREMENTS.md) — approved behavior
- [Phase records](project_phases/README.md) — completed work, alternatives and trade-offs
- [Continuity log](PROJECT_CONTINUITY_LOG.md) — chronological development record
- [Known limitations](docs/testing/KNOWN_LIMITATIONS.md) — remaining work and verification gaps

Local environment files, credentials, original chat documents, database dumps, test traces and generated output are excluded from version control. Only placeholder configuration and synthetic seed data belong in this repository. Do not submit resident information or credentials in issues or pull requests.

Manager account lifecycle has been implemented as documented in `docs/requirements/PEOPLE_ACCESS.md`. Test report: 11 unit-test files / 38 tests and 4 Edge E2E tests passed, including local account setup and session revocation checks.
