# SocSync Backend Prototype Demo Guide

**Status:** Local services are running, migrations are applied and synthetic accounts are seeded. The manager login was verified in the API and Edge browser. Other business workflows remain unverified.

## What the demo can show

The app signs in seeded users through backend CSRF/session flows and renders navigation for the authenticated role. It includes dashboards, structure, households, targeted announcements, complaints, work orders, financial summaries/settings, visitor pass create/manual verification/revoke/exit, amenity policies/bookings, notifications and profile view. All business records come from the API; the UI does not switch roles or seed browser-side arrays.

## Local setup

Prerequisites: Node.js 26, pnpm 12, and Docker Desktop with Docker Compose.

1. In `D:\SocSync`, copy `.env.example` to `.env`.
2. Replace the PostgreSQL placeholder password. Keep `DATABASE_URL` in sync with it. Set a private `DEMO_ACCOUNT_PASSWORD` with at least 12 characters. The seed rejects the example placeholder. Keep `.env` local and do not share its password.
3. Install dependencies if needed:

   ```powershell
   pnpm install --ignore-scripts
   ```

4. Start the local PostgreSQL and Valkey services:

   ```powershell
   docker compose up -d
   docker compose ps
   ```

5. Generate/review and apply migrations, then seed synthetic accounts:

   ```powershell
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```

   Seed creates two synthetic societies, six demo role accounts per society, one tower, floors, units, and synthetic owner/tenant occupancy. Never use real residents’ information.

6. Start the API and web portal:

   ```powershell
   pnpm dev
   ```

   The web portal is at `http://localhost:3000`; API Swagger is at `http://localhost:4000/api/docs`.

## Demo account names

All accounts use the local `DEMO_ACCOUNT_PASSWORD` configured in ignored `.env`. The password is intentionally not written into this guide. The current seeded manager login was browser-verified.

| Role | Email pattern |
|---|---|
| Manager | `manager@{society-slug}.demo.socsync.local` |
| Owner | `owner@{society-slug}.demo.socsync.local` |
| Tenant | `tenant@{society-slug}.demo.socsync.local` |
| Security Guard | `security.guard@{society-slug}.demo.socsync.local` |
| Treasurer | `treasurer@{society-slug}.demo.socsync.local` |
| Maintenance Manager | `maintenance.manager@{society-slug}.demo.socsync.local` |

Use either `lakeview-residency` or `cedar-gardens` as `{society-slug}`. Sign in at `http://localhost:3000` using one of the email patterns above and the private demo password. The portal performs the CSRF bootstrap and preserves the HttpOnly session cookie. Do not select or switch roles in the client; roles come from the seeded membership.

## Demonstration safety

- Use only the synthetic accounts and data created by the seed.
- Visitor pass codes can be validated manually in the security portal; camera QR rendering/scanning, active-pass listing and historical visitor-feed endpoints are not implemented.
- Fee values are not payments. No bank, UPI, payment-gateway or utility integration is active.
- This demo is not a production release, an accounting system, a security certification or a DPDP compliance demonstration.
- See [the verification report](testing/PROTOTYPE_TEST_REPORT.md) and [known limitations](testing/KNOWN_LIMITATIONS.md) before interpreting any behavior.

## Restarting from Windows Command Prompt

Open Docker Desktop, then run:

```bat
cd /d D:\SocSync
docker compose up -d
npm run dev
```

Wait for the initial API build and frontend startup, then open http://localhost:3000. Keep that terminal open. Use Ctrl+C to stop the app before starting it again. If startup reports EADDRINUSE on port 4000 or 3000, another development instance is already running; stop it in its original terminal. Do not start several copies of npm run dev. A backend startup failure also stops the frontend in the combined workspace runner.

People & Access is available to the manager account from the People & access navigation item. Newly created people choose their own password using the one-time setup link the manager copies and privately shares. No email or SMS is sent. The endpoint protection, session revocation and token handling were exercised against the seeded local services; see the requirements and test report for coverage limits.
