# GOODPUT — Technical Architecture

**Version:** 1.0
**Date:** 2026-12-02
**Audience:** engineers, reviewers, and anyone who needs the system in one sitting.
**Companion:** [`technical_design.md`](technical_design.md) has the algorithm-level detail; this file is the architecture map.

---

## 1. System in one paragraph

GOODPUT is a Next.js 16 application with a deterministic, browser-resident simulation of a 2,240-GPU fleet. The server owns identity, entitlement, billing, health, and (in the next phase) durable progress. The browser owns the fleet: a pure TypeScript engine ticks once per second, feeds React through a store, and renders 13 console routes with hand-built SVG. Postgres is optional in development and is the system of record for accounts, entitlements, and learning outcomes in production.

---

## 2. Context and constraints

| Constraint | Consequence |
|---|---|
| Must run with `npm run dev` and no external services | Demo mode, no-op analytics, local progress, JSON/local fallback |
| 2,240 GPUs, ~20 metrics, 60 fps | Client-side simulation, typed ring buffers, selector-based rendering |
| Deterministic grading | Seeded RNG with named streams; no `Math.random()` outside the engine |
| Server-side paywall | Entitlement resolved on the server; locked content never serialized |
| One container on AlmaLinux/Podman | Stateless Next app, external Postgres, `/api/health` |
| Audience is expert | Real DCGM fields, XID semantics, Slurm behaviors, no fake metrics |

---

## 3. System context

```
┌──────────────┐        OAuth          ┌──────────────────┐
│   Browser    │ ────────────────────▶ │  Google Identity  │
│              │                       └──────────────────┘
│  Next.js UI  │        redirects      ┌──────────────────┐
│  Sim engine  │ ◀──────────────────── │  Stripe Checkout  │
│  localStorage│                       └──────────────────┘
└──────┬───────┘
       │ HTTPS (auth, entitlement, progress, health)
┌──────▼──────────────────────────────────────────────────────┐
│ Next.js server (Node runtime, one container)                 │
│  route handlers · server components · HMAC session cookies   │
│  entitlement resolution · Stripe webhook · PostHog server    │
└──────┬──────────────────────────────────────────────────────┘
       │ pg (optional)
┌──────▼───────┐        ┌─────────────┐        ┌──────────────┐
│  PostgreSQL  │        │   Stripe    │        │   PostHog    │
│  db: goodput │        │  billing    │        │  analytics   │
└──────────────┘        └─────────────┘        └──────────────┘
```

**Trust boundaries**

- Browser is untrusted for entitlement. It may render locked UI states, but the server decides access.
- The simulation is client-authoritative for learning; the outcome is low-stakes and replayable. Server-side verification is a future option.
- Stripe webhooks are signature-verified; session cookies are HMAC-signed and `httpOnly`.

---

## 4. Components

| Component | Path | Responsibility |
|---|---|---|
| App shell | `components/shell.tsx` | Sidebar, shift bar, shift strip, palette, mobile nav, keyboard chords, page header |
| Providers | `components/providers.tsx` | Sim engine lifecycle, toast system, analytics init |
| Design primitives | `components/ui.tsx` | Button, panel, table, chip, stat, empty state, skeleton |
| Charts | `components/charts.tsx` | Sparkline, area, stacked area, multi-line, bars, ring, heat grid |
| Simulation engine | `lib/sim/engine.ts` | World state, tick pipeline, scheduler, faults, metrics, incidents, actions |
| RNG | `lib/sim/rng.ts` | Seeded PRNG, independent named streams, deterministic noise |
| Objectives | `lib/sim/objectives.ts` | Pure predicates used by shift grading |
| World seed | `lib/data/world.ts` | Sites, clusters, 280 nodes, 2,240 GPUs, 7 teams, seed jobs |
| Content | `lib/data/shifts.ts`, `runbooks.ts`, `metrics.ts`, `xids.ts` | Curriculum, procedures, DCGM catalog, XID semantics |
| Auth | `lib/auth/session.ts` | Google OAuth session cookie, demo cookie, plan cookie, HMAC |
| Progress | `lib/progress.ts` | Local shift records and handoffs |
| Persistence | `db/migrations/001_init.sql`, `scripts/migrate.ts` | Postgres schema and migration runner |
| Billing | `app/api/stripe/*` | Checkout, sync, webhook |
| Analytics | `lib/analytics.ts` | PostHog loader with no-op fallback |
| Marketing | `app/page.tsx`, `app/(app)/*` | Landing, pricing, sign-in, console |

---

## 5. Simulation architecture

### 5.1 State

`SimState` is a serializable object: clock, speed, clusters, nodes, GPUs, jobs, alerts, incidents, links, events, action log, history, KPIs, shift run. Lookup maps (`nodeById`, `gpuById`, etc.) are derived and rebuilt on reset.

### 5.2 Tick pipeline

```
advance clock → script events → ambient jobs → job lifecycle → scheduler
→ link restore → metrics (thermal/power) → ambient faults → alerts
→ KPIs → history → shift objective evaluation → notify subscribers
```

Order is part of the contract. All randomness goes through named streams so adding a draw in one subsystem does not perturb another.

### 5.3 Determinism

- `mulberry32` seeded from the shift/seed.
- Streams: `jobs`, `faults`, `metrics`, `ambient`, `world`.
- No wall-clock or locale-dependent values in the engine.
- Tests hash identical runs after N ticks; same seed + actions = same state.

### 5.4 Scheduling

- Priority = QoS priority + fairshare deficit + age.
- Gang allocation on whole nodes, topology-aware where possible.
- Preemption only after 120 simulated minutes; victim is the lowest-priority eligible job.
- Requeue on node failure keeps the job id and increments the restart count.
- Reason codes (`Resources`, `Priority`, etc.) are computed from state, not stored labels.

### 5.5 Physics and failures

- GPU power from utilization; node power from GPUs + overhead.
- Temperature integrates toward a target set by inlet and power; fan lag causes overshoot.
- Throttle at 87°C/92°C with hysteresis.
- Faults: XID 79/48/74/63, ECC, PCIe replay, IB flap, thermal excursion, PSU, BMC. Correlations are explicit (e.g., XID 79 + replay).
- Health-check style alerts dedupe by group key and cooldown.

### 5.6 Shift runtime

A shift is content: a seed, a start state, a script, objectives, hints, debrief. Objectives are predicates over state/action log (`checkId` + params), evaluated each tick. Completion computes a 100-point score across objectives, time, blast radius, sequence, and handoff. The provider persists the result and generated handoff locally.

---

## 6. Rendering and performance

- A single `SimProvider` owns the engine; components subscribe to a version counter and read the latest state.
- Heavy tables and the 280-node wall are the cost centers. Node GPUs are cached in a `Map<nodeId, Gpu[]>` per version. The tick benchmark is ~1.1 ms average / ~1.3 ms p95 for 600 ticks.
- Charts are pure SVG and memoizable by data version.
- No chart library, no state library, no ORM.
- Performance budgets live in `technical_design.md` §10.

---

## 7. Identity, entitlement, billing

```
Google OAuth ──▶ signed session cookie (HMAC-SHA256, httpOnly)
Demo button  ──▶ httpOnly demo cookie (free tier)
Plan cookie  ──▶ signed `pro|team` entitlement (dev unlock or Stripe sync)
```

- `getIdentity()` returns session or demo; `getPlanFromCookie()` overrides with an active plan cookie.
- Server components gate shift content: locked shifts render the paywall, never the brief/script.
- Stripe Checkout creates a subscription; `/api/stripe/sync` verifies the session and sets the plan cookie; `/api/stripe/webhook` verifies signatures and is idempotent-ready.
- Production should replace the cookie plan with a database entitlement lookup. The schema is already designed for it.

---

## 8. Persistence

| Data | Current | Production target |
|---|---|---|
| Identity | Signed cookie | `users`, `orgs`, `memberships` |
| Entitlement | Signed plan cookie | `entitlements` + Stripe webhook |
| Progress | `localStorage` | `shift_progress`, `shift_runs`, `action_log` |
| Handoffs | `localStorage` | `shift_runs.result` |
| Telemetry | Generated in browser | Never persisted (simulation only) |
| Billing events | In-memory/log | `billing_events` (idempotent) |

The Postgres schema uses one database (`goodput`) on the shared server, with app-specific tables. Migrations are forward-only and must stay backward-compatible for one release.

---

## 9. Deployment (target)

```
AlmaLinux host
  ├── Podman: goodput container (Next.js, non-root, port 3025)
  ├── Caddy/nginx: TLS + reverse proxy → 127.0.0.1:3025
  └── PostgreSQL (shared server, db goodput)
```

- `Containerfile`: multi-stage Node 22 Alpine, non-root user, healthcheck on `/api/health`.
- Environment: `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`, `DATABASE_URL`, `STRIPE_*`, `NEXT_PUBLIC_POSTHOG_*`, `NEXT_PUBLIC_APP_URL`.
- Deploy: migrate → build/tag → replace container → healthcheck → smoke.
- Rollback: previous image tag; migrations additive.
- The local Podman build could not be exercised in this environment because the Podman VM is not running; the Containerfile is provided and reviewed, not claimed as verified.

---

## 10. Observability

- `/api/health` reports version, DB/Stripe/PostHog configuration, and uptime.
- Server logs are structured and contain no PII.
- PostHog events cover funnel, shifts, actions, paywall, and checkout. Missing key = no-op.
- Dev-only `window.__GOODPUT__` is reserved for snapshot/tick inspection (not yet exposed).

---

## 11. Security boundary

See [`security.md`](security.md). The short version: server-side entitlement, signed cookies, Stripe signature verification, no secrets in client bundles, no telemetry data leaving the browser, and a container that runs non-root behind a TLS proxy.

---

## 12. Architecture decisions

| # | Decision | Why | Cost |
|---|---|---|---|
| A1 | Client-side deterministic sim | Latency, cost, offline demo | Grading trust; replay verification later |
| A2 | No state/chart/ORM libraries | Control, small bundle, exact design | More first-party code |
| A3 | Real terminology | Audience credibility | Content research burden |
| A4 | Local progress in v1 | No DB requirement | Sync work later |
| A5 | Single container | Simple ops | Vertical scaling only; fine for 100s of users |
| A6 | Demo cookie | Instant activation | Not an auth boundary; free content only |

---

## 13. Known gaps

- 28 of 40 shifts; certifications/exams.
- Postgres progress sync and team analytics.
- Real Google/Stripe live verification.
- Podman/AlmaLinux deploy verification.
- Focus traps, full axe audit, chart table fallbacks.
- Certificate verification page.
- Expert content review of XIDs/runbooks.

These are tracked in `todolist.md` and `features_backlogs.md`.
