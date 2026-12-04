# GOODPUT — Technical Design

**Version:** 1.0
**Date:** 2026-12-02
**Status:** Approved for build
**Related:** `prompts.md`, `prd.md`, `data_schema.md`, `test.md`, `instructions.md`

---

## 1. Context

GOODPUT is a single Next.js application that serves a marketing site, an authenticated learning product, and a browser-resident simulation of a 2,240-GPU fleet. There is no real infrastructure behind it and no real customer data beyond identity, entitlement, and learning progress.

The design constraints that shape everything:

1. **The simulation must be live and causal.** 2,240 GPUs, ~20 metrics each, 60fps target.
2. **The simulation must be deterministic.** Same seed + same actions = same result, or grading and tests are impossible.
3. **The app must run with `npm run dev` and no external services.** Auth, Stripe, Postgres, and PostHog must all degrade gracefully.
4. **The server must own money and access.** Entitlement is enforced server-side; the client only hides UI.
5. **Deployment is one container on AlmaLinux under Podman.** No Kubernetes, no sidecars, no Redis.

---

## 2. Architecture

### 2.1 Runtime topology

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser                                                              │
│                                                                      │
│  React 19 (App Router)                                               │
│    ├── UI shell, routes, forms, a11y                                 │
│    ├── SimProvider ── useSyncExternalStore ── selectors              │
│    │      └── SimulationEngine (pure TS, ~1 tick/sec)                │
│    │            ├── World seed (clusters, nodes, gpus, teams)        │
│    │            ├── Scheduler model                                  │
│    │            ├── Failure/thermal/power models                     │
│    │            ├── Metrics ring buffers (Float32Array)              │
│    │            └── Event bus → alerts → incidents                   │
│    ├── Shift runtime (script, objectives, scoring, handoff)          │
│    └── localStorage (progress, preferences, last snapshot)           │
│                                                                      │
└───────────────┬──────────────────────────────────────────────────────┘
                │ fetch (JSON)
┌───────────────▼──────────────────────────────────────────────────────┐
│ Next.js server (Node runtime)                                        │
│  ├── Auth.js (Google OAuth) + demo cookie                            │
│  ├── Entitlement API + server-side shift gating                      │
│  ├── Stripe Checkout / webhook / portal                              │
│  ├── Progress API → repository → Postgres (or JSON fallback)         │
│  ├── PostHog server events (optional)                                │
│  └── /api/health                                                     │
└───────────────┬──────────────────────────────────────────────────────┘
                │ pg
         ┌──────▼───────┐        ┌─────────────┐
         │  PostgreSQL  │        │   Stripe    │
         │  db: goodput │        └─────────────┘
         └──────────────┘
```

### 2.2 Why the sim runs on the client

- **Latency:** a tick every second over a WebSocket is fragile and unnecessary. The engine is deterministic and self-contained.
- **Cost:** 100+ concurrent learners ticking a server-side sim is real CPU; the browser is free.
- **Offline-ish:** demo mode works with no backend at all.
- **Grading:** the server receives the *result* (score, actions, duration), not every tick. Cheating is not a meaningful threat for a learning product; replay integrity is handled by deterministic verification when authenticated (optional).

The server remains authoritative for **who may access which shift** and **what is persisted**. The client cannot fabricate entitlement.

### 2.3 Rendering model

- Server Components render the static shell (nav labels, metadata, marketing).
- The sim is a client island mounted once in the authenticated layout (`app/(app)/layout.tsx`).
- `SimProvider` owns the engine and calls `store.subscribe`. Components use `useSim(selector)` built on `useSyncExternalStore` with a cached snapshot per selector.
- Never put the whole `SimState` in React state. Never re-render the tree on each tick. Each component subscribes to the smallest slice it needs (e.g., `s => s.fleet.kpis`), and we memoize selectors by reference.
- Charts are `React.memo` components that receive a versioned array reference; the ring buffer exposes a snapshot only when the chart's window changes (1 Hz).

---

## 3. Simulation engine

### 3.1 Time

| Parameter | Value |
|---|---|
| Tick interval | 1000 ms (wall) |
| Sim seconds per tick | 30 at 1×, 120 at 4×, 360 at 12× |
| Max catch-up per frame | 3 ticks (tab wake) |
| Chart sample | 1 per tick |
| Health check cadence | every 5 sim minutes per node |
| Fleet horizon | 7-day rolling |

The engine is driven by `setInterval` in `SimProvider`, paused when `document.hidden` (with a "sim paused while away" toast on return; no silent time travel).

### 3.2 Determinism and RNG

- `mulberry32` seeded from a 32-bit hash of `shift.seed` (or a random seed in freeplay, persisted).
- **Named streams** derived from the master seed: `jobs`, `failures`, `thermal`, `metrics`, `scheduler`, `narrative`. Each has its own counter. Adding a draw to one stream cannot shift another — critical for stable tests when features are added.
- No `Math.random()`, `Date.now()`, or locale-dependent formatting inside the engine. The engine receives `now` as a parameter.
- `snapshot()` serializes: clock, speed, seed, rng counters, node/GPU state, jobs, allocations, alerts, incidents, action log, reservations, chaos dial, and script cursor. Metrics buffers are *not* serialized (regenerated), except the last 120 samples for charts.
- `restore()` validates a schema version and rejects stale snapshots (re-seed instead of crashing).

### 3.3 Tick pipeline (order is part of the contract)

```
1. advanceClock(dt)
2. script.tick(clock)            → inject scripted events
3. ambient.generate(dt)          → Poisson job submissions, failures
4. scheduler.tick()              → complete/fail/preempt, admit pending
5. jobs.tick()                   → phase transitions, checkpoints, progress
6. nodes.tick()                  → thermal, power, ECC, health checks
7. fabric.tick()                 → link flaps, BER drift
8. metrics.sample()              → push ring buffers
9. alerts.evaluate()             → dedupe, group, open/resolve incidents
10. shift.evaluate()             → objective predicates, penalties
11. store.publish()              → notify subscribers (throttled per slice)
```

Steps are pure functions over state + rng. Each step returns a diff/event list; the store applies once. This makes the pipeline testable headlessly and replayable.

### 3.4 Scheduler model

Simplified Slurm semantics, deterministic and explainable.

**Priority score**
```
score = qosPriority            // 300–900 from team
      + fairshareDeficit * 250 // normalized −1..1, positive = owed
      + min(ageMinutes, 1440) * 0.05
```
Ties broken by `(jobId)` for determinism.

**Admission**
- Jobs request `gpus`, `gpusPerNode` (default 8), `partition`, `walltime`.
- Gang allocation: find `n` nodes with enough free GPUs in the same cluster, preferring nodes in the same pod/rack (topology-aware), then same cluster.
- If no fit: try preemption.
- **Preemption:** eligible victims are running jobs with lower `qosPriority`, `preemptible` or priority ≤ 500, runtime ≥ 120 sim minutes. Choose by lowest priority, then smallest GPU count that still makes the allocation fit, then youngest. Preempted jobs requeue with restart count +1 and keep their ID.
- **Backfill:** compute the head job's expected start from the earliest reservation/likely free; admit smaller pending jobs whose walltime fits before that start without delaying the head (classic conservative backfill). This is what makes the queue feel real.
- **Reservations:** a reservation holds GPUs on a cluster for a window; it blocks admissions that would overlap and cannot be preempted.

**Reason codes:** `Resources`, `Priority`, `QOSMaxGRES`, `ReqNodeNotAvail`, `Dependency`, `Reservation`, `AssocGrpGRES`. Each is computed, not stored as a label.

**Estimates:** `estimateStart(job)` runs a lightweight forward simulation over known completions, checkpoints, reservations, and preemptions. Used by submit form, queue tooltips, and capacity planner. Bounded to 200 ms.

### 3.5 Jobs

State machine:

```
pending → running → completed
                 ├→ failed (app error)
                 ├→ failed (node failure) → requeued → pending
                 ├→ preempted → requeued → pending
                 └→ cancelled
```

Each job has: id, name, team, partition, gpus, nodes, priority, preemptible, submittedAt, startedAt, walltime, checkpointIntervalMin, lastCheckpointAt, phase (`warmup|compute|checkpoint|comm|idle`), restartCount, goodput, mfu, allocation[].

Progress advances `phase` on sim time: warmup 2–6 min, compute 20–60 min, checkpoint 1–3 min, comm 1–2 min. Goodput = productive compute time / scheduled time; MFU is a function of job size, interconnect locality, and straggler presence.

Checkpoints at `:00` and `:30` for large jobs create the storage storm. A checkpoint writes `modelSizeGB` at SlateFS throughput; concurrent writes queue.

### 3.6 Thermal and power

```
gpu.load     = f(job.phase, parallelism, noise)
gpu.powerW   = idle + (tdp − idle) * load^1.3
gpu.targetC  = inletC + k * powerW^0.9
gpu.tempC   += (target − temp) * 0.08 + noise(±0.3)
```
- Fan curve is delayed by 2–4 ticks → overshoot after a job starts.
- Throttle: ≥ 87°C soft (clock drop 5%), ≥ 92°C hard (clock drop 20%, throttle reason recorded).
- Node power = ΣGPU + CPU + NIC + 6% overhead. Cluster power = Σnodes. Site IT = Σclusters; facility = IT × PUE (1.18 air, 1.06 liquid).
- Inlet temperature is per-rack and can drift with cooling faults; a coolant leak raises supply temp on liquid clusters.

### 3.7 Failures

Per-component hazard rates (baseline, per node-day):

| Component | Rate | Symptom |
|---|---|---|
| GPU XID 79 | 0.0009 | PCIe replay + XID; node unhealthy |
| GPU XID 48 (DBE) | 0.0006 | ECC DBE; requires reset; repeat → RMA |
| GPU XID 74 (NVLink) | 0.0004 | NVLink CRC; degraded collective |
| Row remap | 0.0007 | XID 63; tracked, not always fatal |
| PCIe replay | 0.0012 | correlated with 79 |
| IB link flap | 0.0015 | rail-level; multiple nodes affected |
| Thermal excursion | 0.0004 | inlet spike, fan fault, coolant issue |
| PSU | 0.0002 | node power drop |
| BMC unreachable | 0.0002 | out-of-band loss |

Rates scale with `utilizationFactor` (1 + 0.5·(util−0.8)) and `thermalFactor` (1 + max(0, inlet−24)/20). Correlations are explicit: when XID 79 fires, 55% chance a PCIe error is also recorded; when a leaf flaps, all nodes on that rail show BER/CRC within 2 ticks. Health checks run every 5 sim minutes and can produce false positives (1.2%) and false negatives (2%) — both teachable.

Chaos dial multipliers: Calm 0.4×, Normal 1.0×, Bad Week 3×, Hell Week 7×.

### 3.8 Fabric

- One topology per cluster: `spineCount × leafCount × rails(8)`.
- Each node's GPU `i` connects to rail `i`; a leaf failure affects GPU `i` on every node under it.
- Metrics: BER per link, CRC delta, flap count, utilization.
- NCCL expected busbw is a function of cluster size and locality; observed degrades with CRC/flap and stragglers.

### 3.9 Metrics and buffers

Metric catalog (see `data_schema.md` for the full table). Per-GPU series stored in `Float32Array` ring buffers of 120 samples; per-node 120; per-cluster 240. Each sample carries `simTime`.

Access pattern: `store.metrics.gpu(gpuId, 'tempC', lastN)` returns a typed subarray view (no copy) plus a version number. Charts subscribe to the version, not the array identity.

### 3.10 Events, alerts, incidents

- Event: `{ id, t, type, entity, severity, payload }`.
- Alert grouping key: `type + cluster + (rail|node|job)`. A rail flap produces one alert with 32 affected nodes, not 32 alerts.
- Incident opens when an alert is SEV1/SEV2 or when the shift script says so. Incident stores alert ids, blast radius, timeline.
- Blast radius is computed: affected nodes → running jobs → teams → GPUs at risk → estimated lost GPU-hours (checkpoint age × GPUs).

### 3.11 Shift runtime

```
ShiftRuntime {
  load(shift, seed)
  applyStartState()
  tick(simTime)     // script events, objective predicates, penalties
  actions[]         // user action log
  score()           // deterministic from objectives + actions + time
  handoff()         // generated markdown
}
```
Objectives are declarative predicates evaluated against a read-only view: `{ id, label, check: (ctx) => boolean, weight }`. Checks must be pure and cheap (run at 1 Hz).

Scoring: objectives 60, sequence 15, time 10, blast radius 10, handoff 5. Penalties are explicit in the action log (e.g., draining a node with a running job without checkpoint wait: −8).

### 3.12 Save/resume

- Autosave every 10 s to `localStorage` under `goodput.sim.v1` (snapshot, compressed JSON). Cap 1.5 MB; if exceeded, drop metric history first.
- On load: if a snapshot exists and schema version matches and < 24 h old, offer "Resume shift" and "Start fresh."
- Progress (completed shifts, scores, hours) persists separately under `goodput.progress.v1` and syncs to the server when authenticated.

---

## 4. Routes and data flow

| Route | Rendering | Data source |
|---|---|---|
| `/` | Server + client island | Static + seeded mini-sim |
| `/pricing` | Server | Static |
| `/signin` | Server action | Auth.js |
| `/control` … `/settings` | Client island in server shell | Sim store, session |
| `/academy/[shift]` | Server (metadata) + client | Shift registry, entitlement |
| `/log/[id]` | Client | Progress store / DB |
| `/api/*` | Node runtime | Auth, DB, Stripe |

Server Components fetch entitlement once per request and pass it into the client provider. No client-side fetch waterfall for access control.

**Route groups**
```
app/(marketing)/page.tsx, pricing, legal
app/(app)/layout.tsx  ← auth check, SimProvider
app/(app)/control/page.tsx …
app/api/health/route.ts
```

---

## 5. Auth and entitlement

**Provider:** Auth.js v5 with Google. Session strategy: JWT for demo/free, database sessions when Postgres is configured (recommended for revocation).

**Demo:** `goodput_demo=1` httpOnly cookie set by a server action; creates an ephemeral identity `demo:<random>`; entitlement `demo` (same as free). Clearly labeled in the UI. Expires in 7 days.

**Entitlement resolution (server):**
```
if (!session && !demo) → anonymous
plan = entitlement.status === 'active' ? plan : 'free'
canAccessShift(shift) = shift.free || plan in ('pro','team','enterprise')
```

**API contract**
- `GET /api/entitlement` → `{ plan, status, currentPeriodEnd, demo }`
- `POST /api/progress` → upsert progress for authenticated users; 401 otherwise
- `GET /api/progress` → list of completed shifts
- All shift content requests check entitlement; locked shift JSON returns 403 with `{ locked: true, upgradeUrl }`, never the script.

**Security notes:** OAuth state + PKCE handled by Auth.js; cookies `httpOnly`, `secure` in prod, `sameSite=lax`; CSRF on server actions; no secrets in `NEXT_PUBLIC_*` except PostHog key and Stripe publishable key.

---

## 6. Billing

**Products (Stripe test + live):**

| Key | Price | Interval |
|---|---|---|
| `pro_monthly` | $29 | month |
| `pro_yearly` | $290 | year |
| `team_seat_monthly` | $79/seat | month, min 5 |

**Flow**
1. `/pricing` → `POST /api/stripe/checkout` with `{ priceKey, seats? }`.
2. Server creates a Checkout Session with `client_reference_id = userId`, `customer_email`, success/cancel URLs.
3. Webhook `checkout.session.completed` → upsert `entitlements` (status `active`).
4. `customer.subscription.updated|deleted` → update status/period.
5. `/checkout/success` polls `GET /api/entitlement` (max 10 s) then shows the shift CTA.
6. Portal: `POST /api/stripe/portal` → Stripe Billing Portal URL.

**Idempotency:** store processed `event.id` in `billing_events` (unique). Replays return 200 without side effects. Verify `stripe-signature` against the raw body.

**Dev without Stripe:** `STRIPE_SECRET_KEY` unset → checkout returns `{ demoUnlock: true }`; UI shows a `DEMO` unlock button that sets a local entitlement cookie. Never active when `NODE_ENV=production`.

---

## 7. Persistence

**Repository interface** (`lib/db/repo.ts`) with two implementations:
- `PostgresRepo` — `pg` Pool, SQL in `db/queries.sql` or inline tagged templates.
- `JsonRepo` — `.data/dev.json`, atomic writes (write temp + rename), mutex per process.

Tables and DDL live in `data_schema.md`. Migrations are numbered SQL files applied by `npm run db:migrate`; the app checks schema version at boot and logs a clear error if behind.

**Progress payload**
```json
{
  "shiftId": "t1-drain-dont-panic",
  "status": "completed",
  "score": 88,
  "attempts": 2,
  "minutes": 34,
  "completedAt": "2031-03-14T06:12:00Z",
  "result": { "objectives": {}, "actions": 14, "handoff": "…" }
}
```
`result` is capped at 32 KB. Shift runs store the action log for replay; telemetry is not persisted.

---

## 8. Analytics

`lib/analytics.ts` exports `track(event, props)` and `flag(name)`. Client uses `posthog-js` lazily; server uses `posthog-node` in a fire-and-forget wrapper. If `NEXT_PUBLIC_POSTHOG_KEY` is missing, both are no-ops (dev logs in console only).

Events: `landing_view`, `demo_enter`, `signin_started`, `signin_completed`, `onboarding_complete`, `tab_view`, `shift_start`, `shift_pause`, `shift_resume`, `objective_complete`, `action_taken`, `hint_used`, `shift_complete`, `shift_fail`, `paywall_view`, `checkout_start`, `checkout_success`, `subscription_active`, `handoff_copy`, `runbook_open`.

Properties never include email or name. `distinct_id` is the user id or demo id. Session replay off by default (can be enabled later with masking).

---

## 9. Design system implementation

- Tokens in `app/globals.css` as CSS variables (`--ink`, `--sodium`, …) with Tailwind v4 `@theme` mapping.
- Fonts self-hosted via fontsource; `font-display: swap`; preload UI + mono.
- Components in `components/ui` are headless-ish: no business logic, typed props, `forwardRef`, `aria-*` built in.
- Charts in `components/charts` are pure SVG, sized by container (`viewBox` + `preserveAspectRatio="none"` only where appropriate). No external chart runtime.
- Icons via `lucide-react` with a wrapper enforcing `strokeWidth={1.5}` and `aria-hidden` when decorative.
- Dark theme only in v1. Tokens are structured so a light theme is a variable swap, not a rewrite.

---

## 10. Performance budget

| Metric | Budget |
|---|---|
| Route JS (`/control`) | ≤ 250 KB gz |
| LCP (desktop, cold) | ≤ 2.0 s |
| INP | ≤ 200 ms |
| Sim tick CPU | ≤ 4 ms p95 |
| Chart re-render | ≤ 8 ms |
| DOM nodes (`/fleet`) | ≤ 6,000 |
| Memory (30 min session) | ≤ 180 MB |
| Frame rate (LED wall) | 60 fps |

Techniques: selector-based subscriptions, `React.memo` with version props, virtualization for tables, CSS containment on cards, `content-visibility: auto` for off-screen rails, `requestAnimationFrame` batching for LED updates, and a canvas fallback behind a flag if the DOM wall misses budget.

---

## 11. Security

- Server-side entitlement and progress ownership checks.
- Stripe webhook signature verification; raw body; constant-time compare handled by SDK.
- No `dangerouslySetInnerHTML` except sanitized markdown for runbooks/shift briefs (rendered from trusted local content; still sanitize).
- CSP: `default-src 'self'`; `img-src 'self' data: https://lh3.googleusercontent.com`; `connect-src 'self' https://*.posthog.com https://api.stripe.com`; no `unsafe-eval`.
- Rate limit auth and checkout routes (in-memory token bucket; single instance).
- Secrets only in env; `.env.example` documents every variable; no secrets in logs.
- Demo cookie is not an auth boundary; it grants only free content.

---

## 12. Observability

- `/api/health` → `{ ok, version, commit, db: 'up|down|unconfigured', stripe: 'configured|missing', uptime }`. No secrets.
- Structured JSON logs on the server (`level`, `msg`, `route`, `durationMs`, `err`), no PII.
- Client error boundary reports to PostHog (`$exception`) when enabled.
- Sim diagnostics: `window.__GOODPUT__` exposes `snapshot()`, `tick(n)`, `seed()` in dev only (tree-shaken in prod via `process.env.NODE_ENV`).

---

## 13. Deployment

- Multi-stage `Containerfile`: `node:22-alpine` builder → `node:22-alpine` runner (non-root, `NEXT_TELEMETRY_DISABLED=1`).
- `npm ci && npm run build`; runtime `node_modules` pruned to production.
- `next start -p 3025`, `HOSTNAME=0.0.0.0`.
- Podman run with env file, `--restart=unless-stopped`, healthcheck hitting `/api/health`, reverse proxy (Caddy/nginx) for TLS.
- Postgres is external (shared server); app connects with `DATABASE_URL` and `PGSSLMODE`.
- Deploy script: build image, tag `goodput:<git-sha>`, `podman stop/rm`, `podman run`, smoke `/api/health`.
- Rollback: previous tag kept; DB migrations are backward-compatible for one release.

---

## 14. Testing

| Layer | Tool | Scope |
|---|---|---|
| Unit | `node:test` + `tsx` | RNG, scheduler invariants, thermal/power math, scoring, handoff formatting |
| Determinism | `node:test` | Two runs, same seed/actions → identical snapshot hash |
| Integration | `node:test` | Engine + shift runtime: 12 shifts reach a terminal state; objectives fire |
| Component | Playwright (Phase 7) | Palette, drain dialog, paywall, responsive |
| E2E | Playwright | Demo → shift → complete → handoff; checkout test mode |
| A11y | axe + manual | Every route; keyboard-only pass |
| Perf | Lighthouse + custom tick bench | Budgets in §10 |
| Content | Script | All shift objectives have verifiers; all runbooks link to real XIDs; numbers in copy match seed |

Detailed matrix in `test.md`.

---

## 15. Risks and tradeoffs

| Decision | Tradeoff | Mitigation |
|---|---|---|
| Client-side sim | Cannot trust client for grading | Deterministic replay verification server-side later; low stakes |
| No state library | More wiring | ~150 lines of store; selectors keep it honest |
| No chart library | More code | ~8 chart primitives, reused everywhere; exact visual control |
| No ORM | SQL by hand | Small schema; typed row mappers; tests |
| 2,240 GPUs in DOM | Perf risk | Virtualization + LED canvas fallback |
| Single container | No horizontal scale | Sufficient for 100s of users; Postgres external; stateless app |
| Demo cookie | Weak identity | Clearly labeled; free content only; no writes to shared state |

---

## 16. Decisions log

Architecture decisions are recorded in `product_logs.md` with date, context, decision, and consequence. Anything that changes this document must be logged there first.
