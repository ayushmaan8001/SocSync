# SocSync Automation Design

**Version:** 0.1 architecture proposal  
**Status:** Prototype/pilot design baseline; timelines, escalation policy and notification providers remain open.  
**Queue:** BullMQ using Valkey; PostgreSQL remains the durable business-data source.

## 1. Design principles

- Automate only a defined operational need. No AI or autonomous decision-making is included.
- Record durable intent and business state in PostgreSQL. Valkey/BullMQ are transient delivery infrastructure.
- Use a transactional outbox: business change and outbox event commit together; a dispatcher enqueues event references after commit.
- Assume at-least-once delivery. Every processor is idempotent and reloads current authorized tenant state from PostgreSQL.
- A scheduled job is a prompt to re-evaluate a rule, not authority to perform a stale action.
- Jobs never bypass domain services, permission checks or audit events.
- Failures are visible and actionable; do not silently drop high-impact notifications or state transitions.

## 2. Logical topology

```mermaid
flowchart LR
  UseCase[NestJS application service]
  PG[(PostgreSQL transaction)]
  Outbox[(Outbox events)]
  Dispatcher[Outbox dispatcher]
  Valkey[(Valkey / BullMQ)]
  Worker[NestJS worker]
  Domain[Domain application service]
  Delivery[Notification adapter]
  WS[WebSocket gateway]
  UseCase -->|business row + outbox + audit| PG
  PG --> Outbox
  Dispatcher -->|enqueue event ID| Valkey
  Valkey --> Worker
  Worker --> Domain
  Domain --> PG
  Worker --> Delivery
  Delivery --> PG
  Worker --> WS
```

Outbox dispatcher and workers run as process roles from the same NestJS modular-monolith codebase. They are not microservices. Worker payloads carry event ID and a minimal tenant hint only; worker verifies the outbox record and resource tenant in PostgreSQL.

## 3. Job envelope and operational controls

Minimal envelope:

```json
{
  "eventId": "uuid",
  "eventType": "complaint.escalation.evaluate",
  "schemaVersion": 1,
  "societyId": "uuid",
  "aggregateType": "complaint",
  "aggregateId": "uuid",
  "occurredAt": "ISO-8601 UTC"
}
```

- Do not include password/session/token data, full resident profiles, hidden complaint identities for public delivery, or financial ledgers in queue payloads.
- Use deterministic BullMQ job IDs derived from event ID and handler/version to suppress enqueue duplicates where appropriate.
- Store business scheduling intent or next due time in PostgreSQL; BullMQ delayed jobs can be recreated from durable state after Valkey loss.
- Retries use bounded attempts and backoff; exact values are environment settings to be measured, not fixed product policy.
- Exhausted jobs are moved to an operational review state/dead-letter queue with event ID, error class and retry history. Manual replay reuses the same idempotency key and must be audited.
- Monitor queue age, attempts, failures, stalled jobs, throughput, and outbox backlog. Alert ownership and thresholds remain TBD.
- Apply per-society fairness and concurrency caps to prevent a single tenant's activity from starving others.

## 4. Automation flows

### 4.1 Complaint escalation

**Trigger:** Complaint submitted, assigned, status changed, or a due-time sweep runs.

**Flow:**

1. Complaint application service writes state/history and an outbox event in the same transaction.
2. A scheduler periodically queries due complaints using indexed `society_id/status/updated_at` and the approved future SLA policy.
3. Worker loads complaint and current tenant/assignment state, evaluates current status, priority, due time and whether an escalation was already issued.
4. If eligible, it creates an idempotent escalation record/notification and audit event; it does not silently change complaint status or assign staff unless a separate approved rule says so.
5. If complaint is resolved, closed, reassigned, or no longer overdue, the worker no-ops with a recorded outcome.

**Idempotency key:** `(society_id, complaint_id, escalation_rule_version, escalation_level, due_window)` unique.

**Unresolved:** SLA clock, business hours, pause conditions, escalation recipients, levels, notification channels, and manager override. The prototype may show manual status aging only; no real SLA escalation is implied until rules are approved.

### 4.2 Work reminders

**Trigger:** Work order is scheduled, nearing expected completion, becomes overdue, or assignment changes.

**Flow:** Worker reloads the current work order, current assignees and notification preferences (once defined), verifies same tenant, checks state and due window, then creates in-app notification and optional internal reminder. It does not mark work complete or change assignment automatically.

**Idempotency key:** `(society_id, work_order_id, reminder_type, due_window, recipient_membership_id)`.

**Unresolved:** Reminder cadence, timezone/business hours, who receives overdue alerts, quiet hours and reminder suppression. Prototype reminders may be omitted or manually triggered and labeled as demonstration.

### 4.3 Targeted notifications

**Trigger:** Announcement published/corrected/cancelled, complaint update, work update, visitor arrival/pass event, or booking state change.

**Flow:**

1. Domain transaction records state and outbox event.
2. Worker resolves recipients from a stored audience snapshot/reference or current authorized audience according to that event's approved policy.
3. It writes per-recipient in-app notification/delivery state idempotently.
4. Optional WebSocket event contains minimal resource reference/version and is emitted only to server-validated audience channels.
5. Client refetches through REST, which rechecks current permissions.
6. External email/SMS/push/WhatsApp adapters remain disabled until approved and configured.

**Privacy rule:** Complaint submitter identity choice is enforced before notification payload creation. Publicly anonymous complaint events never contain the hidden identity for resident delivery.

**Unresolved:** Whether notice recipients are frozen at publication or recalculated on occupant changes, correction/cancellation semantics, notification preferences, channels, retry and deduplication across providers.

### 4.4 Visitor pass expiry

**Trigger:** Scheduled expiry time and periodic due-pass sweep.

**Flow:** Worker finds active passes with `valid_until <= now`, conditionally changes status to expired, appends audit/history and optionally queues a minimal notification. Repeated execution is safe. Pass validation checks timestamp and status synchronously, so a delayed expiry job never makes an expired pass valid.

**Idempotency key:** `(society_id, pass_id, expiry_event)`; conditional transition only from Active to Expired.

**Security:** Revocation wins over expiry transition; consumed one-time passes remain consumed; a scan/entry race uses the same DB transaction rules as validation.

### 4.5 Amenity booking validation

**Trigger:** Synchronous booking request/confirmation; optional scheduled upcoming-booking reminder.

**Flow:**

1. Application service loads the active amenity policy version, society timezone, eligibility, hours, booking window, capacity/exclusivity and current booking status.
2. If an ordinary sports facility is unrestricted and requested time is normal opening hours, return `OPEN_ACCESS` and create no booking.
3. If requested period is restricted, check allowed off-hours policy, booking requirement, fee state and approval rule.
4. For reservation-based facilities, create request/booking transactionally and enforce concurrency using a validated database constraint/locking strategy.
5. Capture policy version and allowed identity-visibility choice. Manager can always identify the booker; resident projection follows policy/booker setting.
6. A fee-required booking cannot become confirmed until an authorized payment-state event is recorded. Prototype has no real provider; do not claim payment.

**Idempotency key:** Request key plus membership and normalized requested interval. Conflicting concurrent requests return a conflict response.

**Unresolved:** Calendar rules, timezone/DST behavior, capacity versus exclusivity, fee and refund, manual payment confirmation, policy change on existing bookings, eligibility and cancellation.

## 5. Transaction and consistency boundaries

- Commit business state, append-only audit, and outbox event in one PostgreSQL transaction.
- Queue insertion is not part of the DB transaction; the dispatcher retries unpublished outbox records.
- Job completion is idempotent; record processed event/handler version or unique delivery key in PostgreSQL.
- Use PostgreSQL `timestamptz` for durable times and society timezone for policy evaluation/presentation. Use UTC internally for queue scheduling.
- Any operation that must be immediate for authorization (pass valid, booking slot free, complaint identity visibility) is checked synchronously; background jobs provide cleanup/reminder only.

## 6. Failure and recovery behavior

| Failure | Required behavior |
|---|---|
| Valkey unavailable | API can continue only for operations whose security/session requirements do not depend on Valkey; authenticated session verification failure fails closed. Persist outbox in PostgreSQL; dispatcher catches up later. |
| Worker crashes after side effect | Unique idempotency record prevents duplicate durable action on retry. |
| Duplicate event/job | Worker loads state and sees already processed key; returns success/no-op. |
| Stale job | Reload current state; if action no longer applies, record a no-op outcome. |
| Provider unavailable | Keep notification delivery pending/retry or mark terminal failure for review; do not roll back a committed complaint/notice. |
| Poison payload/schema version | Quarantine/dead-letter with safe diagnostics; operator can repair/replay under audit. |
| Scheduler downtime | Run bounded due-item sweep on restart; durable due times allow catch-up. |
| Cross-tenant or invalid reference | Reject job; do not execute under payload-provided tenant context. |

## 7. Automation boundaries

No AI, generative classification, automatic complaint resolution, autonomous spending, or automatic admission is designed. Automation may notify, validate policy, expire records and surface operational work; human roles retain defined decisions such as complaint assignment, visitor admission and financial approval.

## 8. Open decisions before implementation

- Approve which automation is in prototype versus pilot; prototype can use synchronous validation and no scheduled jobs beyond visitor expiry demonstration.
- Define complaint SLA/escalation and work reminder rules with society operating users.
- Define notification audience snapshot/recalculation, preference, quiet-hours and external provider rules.
- Decide BullMQ queue names, retry/backoff/concurrency and operational alert thresholds from runtime testing.
- Prove atomic booking and visitor-use constraints against the selected PostgreSQL/Drizzle design.
- Set retention for outbox, notification delivery and audit/event records.
- Define manual recovery and replay permissions.
