# GOODPUT — Todo List

**Updated:** 2026-12-02
**Rule:** every task is small enough to finish in one sitting, and every completed task gets a date and a one-line note. This file is updated at the end of every work session — if it isn't in here, it didn't happen.

**Legend:** `[x]` done · `[ ]` open · `[~]` in progress · `[!]` blocked

---

## Build session 2 — shipped 2026-12-02

- [x] Next.js 16 + TS + Tailwind 4 scaffold on port 3025.
- [x] Design tokens, fonts, app shell, sidebar, shift bar, command palette, toasts, tour.
- [x] Deterministic engine: world seed, scheduler, thermal/power, failures, metrics, events, incidents.
- [x] Mission Control, Fleet (280 nodes), Jobs, Capacity, Incidents, Fabric, Power, Telemetry, Teams, Settings.
- [x] Academy runtime, 12 shifts, scoring, hints, debrief, handoff, shift log.
- [x] 18 runbooks (6 free), locked states, step checkboxes.
- [x] Demo mode, Google OAuth route, entitlement gating, dev Pro unlock, Stripe checkout/sync/webhook path.
- [x] PostHog wrapper, health endpoint, Postgres migration/seed scripts.
- [x] Engine tests (7 passing), data validation, smoke, Playwright e2e flows, screenshots in `docs/`.
- [x] Containerfile + `.containerignore`.
- [x] Light + dark themes with persisted toggle (shift bar + settings).
- [x] Pod-grouped Fleet view, short node IDs, filters/search.
- [x] Interactive charts: crosshair, tooltip, per-series values, axis labels.
- [x] Focus traps + Escape on drawer, palette, tour, dialogs.
- [x] Jobs/Incidents filters and selected-row states.
- [x] Basic security headers, visibility pause, sim error banner.
- [x] Honest “12 live / 40 planned” copy in paid surfaces.
- [x] Audit screenshots at 1440/390, dark/light, 768/1024/1280.
- [x] Universal search for nodes/jobs/incidents/runbooks/shifts with deep links.
- [x] Explainable risk radar + Fleet at-risk filter.
- [x] Generated shift brief with copy-to-Slack.
- [ ] Remaining 28 shifts + 3 certifications.
- [ ] Wire Postgres progress sync + team analytics.
- [ ] Verify Google OAuth and Stripe live-mode with real credentials.
- [ ] Podman deploy on AlmaLinux + reverse proxy.
- [ ] A11y audit (axe), full Lighthouse pass, focus traps in dialogs.
- [ ] Certificate verification page.
- [ ] Content expert review of all 12 shift scripts + 18 runbooks.

---

## Phase 0 — Spec & decisions

- [x] 2026-12-02 — Read `agents.md` and workspace constraints.
- [x] 2026-12-02 — Research public GPU-cluster operations (Meta reliability paper, MAST, NVIDIA DGX/DCGM/UFM, Kubernetes-at-scale).
- [x] 2026-12-02 — Write `prompts.md` (vision, world, 13 screens, sim, curriculum, voice, phases).
- [x] 2026-12-02 — Founder feedback: name/look = GOODPUT + Cold Aisle.
- [x] 2026-12-02 — Founder feedback: scope = all 13 tabs + 12 shifts first.
- [x] 2026-12-02 — Founder feedback: free tier = 5 shifts + read-only fleet.
- [x] 2026-12-02 — Founder feedback: stack = Next.js 16 + TS + Tailwind + custom SVG.
- [x] 2026-12-02 — Write `prd.md` with numbered requirements and acceptance criteria.
- [x] 2026-12-02 — Write `technical_design.md` (architecture, engine, scheduler, deployment).
- [x] 2026-12-02 — Write `data_schema.md` (world types, sim state, Postgres DDL).
- [x] 2026-12-02 — Write `design.md` (tokens, components, charts, a11y).
- [x] 2026-12-02 — Write `features.md` (status, tiers, future roadmap).
- [x] 2026-12-02 — Write `todolist.md` (this file).
- [x] 2026-12-02 — Write `marketing.md`.
- [x] 2026-12-02 — Write `instructions.md`.
- [x] 2026-12-02 — Write `product_logs.md`.
- [x] 2026-12-02 — Write `test.md`.
- [ ] Validate docs for contradictions (fleet counts, prices, tier gating, free shift count).
- [ ] Founder review of doc set → tag `docs-v1`.

## Phase 1 — Foundation

### Scaffold
- [ ] `package.json` (Next 16.4, React 19.3, TS 5, Tailwind 4, d3-scale, d3-shape, lucide-react, pg, stripe, posthog-js, posthog-node).
- [ ] `tsconfig.json` strict, path alias `@/*`.
- [ ] `next.config.ts` (typed routes if stable, no ignoreBuildErrors).
- [ ] `postcss.config.mjs` + Tailwind v4 `@theme`.
- [ ] `.gitignore`, `.env.example`, `.nvmrc` (Node 22).
- [ ] Fontsource: Instrument Sans variable, JetBrains Mono variable.
- [ ] `app/layout.tsx` metadata, viewport, font variables, theme color.
- [ ] `app/globals.css` tokens + base resets + focus styles.
- [ ] `npm run dev` on port 3025; verify cold start.

### Design primitives
- [ ] `cn` utility (clsx + tailwind-merge).
- [ ] Button (5 variants × 3 sizes × loading).
- [ ] IconButton + Tooltip.
- [ ] Card, Panel, PanelHeader.
- [ ] Chip, Badge, StatusDot.
- [ ] Input, Textarea, Select, Checkbox, Toggle, Field.
- [ ] Tabs (arrow-key roving tabindex).
- [ ] Dialog + ConfirmDialog (focus trap, esc, destructive).
- [ ] Drawer (right, focus trap, mobile full-screen).
- [ ] Toast provider + `useToast` (max 3, undo).
- [ ] Table (sortable, sticky header, empty/loading).
- [ ] Virtualized list/table primitive.
- [ ] Skeleton, EmptyState, ErrorState.
- [ ] SegmentedControl, Progress, RingGauge.
- [ ] Avatar, KeyHint, CopyButton.
- [ ] Sparkline, AreaChart, StackedArea, BarChart, Heatmap, TooltipCrosshair.
- [ ] Accessible chart wrapper (title, aria-label, hidden table toggle).
- [ ] Storybook-less component gallery at `/dev/components` (dev only).

### Shell
- [ ] `(app)/layout.tsx` with sidebar + shift bar + content grid.
- [ ] Sidebar: 13 items, groups, active state, collapse, mobile sheet.
- [ ] Mobile bottom nav (5 items).
- [ ] Shift bar: clock, speed, env, bell, avatar.
- [ ] PageHeader component (title, description, actions, breadcrumbs if needed).
- [ ] Command palette shell (open/close, keyboard, groups) — actions later.
- [ ] 404 + error boundary + global loading.
- [ ] Skip link, landmarks, focus order.

### World & engine
- [ ] `lib/sim/rng.ts` mulberry32 + named streams + tests.
- [ ] Types from `data_schema.md` in `lib/sim/types.ts`.
- [ ] Seed: sites, clusters, racks, 280 nodes, 2,240 GPUs, teams, quotas.
- [ ] World validation script (`npm run validate:data`).
- [ ] Sim store: `getSnapshot`, `subscribe`, selector cache, `useSim`.
- [ ] Clock + tick loop + speed + pause + visibility handling.
- [ ] Utilization + thermal + power models.
- [ ] Metrics ring buffers (Float32Array) + sampling.
- [ ] Event bus + last-200 event log.
- [ ] Snapshot/restore + schema version.
- [ ] Determinism test (same seed → same hash).
- [ ] Tick benchmark (< 4ms p95).

### Mission Control
- [ ] KPI rail: 8 tiles, live values, deltas, sparklines.
- [ ] Fleet pulse stacked area by cluster (2h).
- [ ] Attention rail with ack + undo.
- [ ] Cluster cards (5) with LED mini-wall.
- [ ] Freeing-soon board (seeded jobs).
- [ ] Event feed (terminal style, pause on hover).
- [ ] Loading/empty/degraded states.
- [ ] Route prefetch + code splitting.

**Phase 1 DoD:** dashboard ticks, no console errors, 60fps, all states, 390px pass.

## Phase 2 — Fleet depth

- [ ] `/fleet` route + cluster selector + site tabs.
- [ ] Rack grid with NodeTile + GpuLed (280 nodes).
- [ ] Node hover popover (GPU vitals).
- [ ] Node drawer: Overview, GPUs, Sensors, Events, History.
- [ ] GPU detail popover + XID history.
- [ ] Table view with filters (state, XID, temp, firmware drift).
- [ ] Saved views (localStorage).
- [ ] Search (node, cluster, GPU) with keyboard results.
- [ ] Topology view: pods, rails, nodes; link health color.
- [ ] Rail hover highlights GPU index across cluster.
- [ ] Cordon / Drain / Reset GPU / Requeue / Health check / RMA.
- [ ] Blast-radius confirm dialog (computed lost work).
- [ ] Action log writes + toasts.
- [ ] Bulk select + bulk drain (P2).
- [ ] Cluster detail header (util, free, power, health).
- [ ] Fleet performance: virtualization, containment, 60fps check.
- [ ] Empty/error/loading states.

**DoD:** find → inspect → act on a node; state survives refresh; 280 wall smooth.

## Phase 3 — Workloads & capacity

### Scheduler
- [ ] Job types + lifecycle state machine.
- [ ] Queue ordering by score (priority, fairshare, age).
- [ ] Gang allocation + topology preference.
- [ ] Backfill (conservative).
- [ ] Preemption (2h floor, victim selection).
- [ ] Requestion on node failure, restart count.
- [ ] Reason codes + explanations.
- [ ] `estimateStart()` forward model (<200ms).
- [ ] Invariant tests (no over-allocation, GPU sums, state transitions).

### Jobs UI
- [ ] `/jobs` 3-pane layout.
- [ ] Partition list with counts and wait sparklines.
- [ ] Queue table with reason tooltips.
- [ ] Fairshare bars + deficit explanation.
- [ ] Job detail: gang map, runtime, checkpoint age, goodput, MFU.
- [ ] Restart history + failure attribution.
- [ ] Logs tab (synthetic, plausible).
- [ ] Submit form + wait estimate + preemption warning.
- [ ] Preempt/requeue/hold/release/cancel with guards.
- [ ] `/jobs/[id]` route + deep links.

### Capacity
- [ ] `/capacity` layout.
- [ ] Supply vs demand 7-day model.
- [ ] Headroom + largest contiguous block.
- [ ] Freeing-soon 60 min grouped.
- [ ] Fragmentation map + contiguity toggles.
- [ ] Quota burn + exhaustion projection.
- [ ] What-if planner form + result.
- [ ] Reservations list + create + conflicts.
- [ ] Empty/loading states.

### Teams
- [ ] `/teams` cards.
- [ ] Quota table + impact preview + guardrails.
- [ ] Chargeback table + CSV.
- [ ] Quota requests approve/deny.
- [ ] Fairshare explanation copy.

**DoD:** a 256-GPU submit gets a believable wait and starts correctly; preemption victim is right; invariants hold.

## Phase 4 — Incidents, fabric, power, telemetry

### Failure injection
- [ ] XID 79 + PCIe correlation.
- [ ] XID 48 + ECC DBE + reset/RMA flow.
- [ ] XID 74 + NVLink CRC.
- [ ] Row remap 63/64.
- [ ] IB flap + BER + rail blast radius.
- [ ] Thermal excursion + fan fault + throttle.
- [ ] PSU event + node offline.
- [ ] BMC unreachable.
- [ ] Health check pass/warn/fail + false positives.
- [ ] Alert grouping + dedupe.
- [ ] Incident auto-open rules.

### Incidents
- [ ] `/incidents` board (4 columns).
- [ ] Incident cards + filters.
- [ ] `/incidents/[id]` room layout.
- [ ] Timeline (auto, note, action, comms) append-only.
- [ ] Blast radius computation + visualization.
- [ ] Signals charts + correlated events.
- [ ] Runbook side panel + step checkboxes.
- [ ] Comms template + copy (Slack/email).
- [ ] Resolve flow + postmortem draft editor.
- [ ] Persist resolved incidents to log.
- [ ] On-call panel.

### Fabric
- [ ] `/fabric` topology SVG (spine/leaf/rails).
- [ ] Link detail (BER, CRC, flaps, affected nodes).
- [ ] Rail heatmap.
- [ ] NVLink domain view + NVL72.
- [ ] NCCL benchmark table + straggler.
- [ ] Fabric event feed + ack.
- [ ] "Show affected jobs" overlay.

### Power
- [ ] `/power` site gauges vs contract.
- [ ] 24h power area chart.
- [ ] Rack thermal heatmap.
- [ ] Liquid loop panel (flow, temps, leak).
- [ ] Thermal distribution + throttle breakdown.
- [ ] Energy, cost, carbon by site/team.
- [ ] Power cap control + preview + apply.

### Telemetry
- [ ] `/telemetry` query builder.
- [ ] Metric catalog (18 metrics, search, details).
- [ ] Chart + stats row.
- [ ] Invalid query error state.
- [ ] Saved views.
- [ ] PromQL-ish input hint parser.
- [ ] Accessible table fallback.

**DoD:** each injected fault produces the right alert → incident → diagnosis path; resolve drafts a postmortem.

## Phase 5 — Academy, shifts, runbooks

### Content infrastructure
- [ ] Shift types + guard + validation.
- [ ] Objective registry (`checkId` → predicate).
- [ ] Script event executor.
- [ ] Shift runtime (load, seed, tick, evaluate, score).
- [ ] Action log with penalties.
- [ ] Hint system (3 max, −5).
- [ ] Debrief generator.
- [ ] Handoff generator (Markdown + Slack mrkdwn).
- [ ] Progress store (local) + resume.
- [ ] Shift replay data model.

### Screens
- [ ] `/academy` path map + progress + filters.
- [ ] `/academy/[shift]` brief, objectives, prereqs, start.
- [ ] `/control` shift strip (objectives, timer, hint, pause).
- [ ] Locked shift paywall card.
- [ ] `/log` list + scores.
- [ ] `/log/[id]` detail + timeline scrub + handoff.
- [ ] `/runbooks` library + search.
- [ ] `/runbooks/[slug]` full detail.
- [ ] In-shift runbook drawer.
- [ ] Copy handoff + toast.

### Launch content (12)
- [ ] `t0-badge-in`.
- [ ] `t0-eight-led-rule`.
- [ ] `t0-ticket-4412`.
- [ ] `t1-drain-dont-panic`.
- [ ] `t1-queue-yoga`.
- [ ] `t1-cordoned-eight`.
- [ ] `t1-checkpoint-charlie`.
- [ ] `t1-firmware-drift`.
- [ ] `t2-xid-79`.
- [ ] `t2-xid-48`.
- [ ] `t2-row-remap`.
- [ ] `t2-hot-hbm`.

### Runbooks (18)
- [ ] GPU: XID 79.
- [ ] GPU: XID 48.
- [ ] GPU: XID 74.
- [ ] GPU: row remap.
- [ ] GPU: ECC SBE storm.
- [ ] GPU: thermal excursion.
- [ ] GPU: firmware drift.
- [ ] Fabric: IB flap.
- [ ] Fabric: BER degradation.
- [ ] Fabric: rail failure.
- [ ] Fabric: NCCL timeout.
- [ ] Scheduler: stuck drain.
- [ ] Scheduler: queue starvation.
- [ ] Scheduler: preemption storm.
- [ ] Scheduler: crash loop.
- [ ] Storage: checkpoint storm.
- [ ] Storage: SlateFS degradation.
- [ ] Facility: liquid leak. (Add PDU/BMC if room in 18.)

**DoD:** 12 shifts playable start→finish, scored, persisted; 5 free; handoff copies correctly.

## Phase 6 — Accounts, paywall, analytics, data

- [ ] Auth.js v5 config + Google provider.
- [ ] Demo cookie server action + identity.
- [ ] Session helper + entitlement resolver.
- [ ] `/signin` page (Google + demo).
- [ ] `/welcome` onboarding (3 steps).
- [ ] `/pricing` page + comparison + FAQ.
- [ ] Stripe products/prices (test).
- [ ] `/api/stripe/checkout`.
- [ ] `/api/stripe/webhook` + signature + idempotency.
- [ ] `/api/stripe/portal`.
- [ ] `/checkout/success`.
- [ ] Entitlement API + server-side shift gating.
- [ ] Locked shift returns 403 (never content).
- [ ] `pg` Pool + repository interface.
- [ ] `JsonRepo` fallback.
- [ ] `db/migrations/001_init.sql`.
- [ ] `npm run db:migrate` + `db:seed`.
- [ ] Progress sync (local → server on login).
- [ ] Settings: profile, sim, reset, sign out, billing link.
- [ ] PostHog client + server wrappers.
- [ ] Event taxonomy implementation.
- [ ] Feature flags.
- [ ] Privacy/terms pages.
- [ ] Analytics opt-out (no-op when key absent).

**DoD:** free user gated at shift 6; test checkout unlocks; webhook idempotent; works with no DB.

## Phase 7 — Curriculum completion & polish

- [ ] 28 remaining shifts (Tiers 3–7).
- [ ] 3 certifications + exam mode (no hints, 85+).
- [ ] Certificate page + verify ID.
- [ ] Team analytics (seat usage, completion, skill radar).
- [ ] Landing page final copy + live panel.
- [ ] Guided tour (5 steps, dismissible, replay).
- [ ] All empty/error/degraded states reviewed.
- [ ] A11y audit (axe + keyboard + 200% zoom + reduced motion).
- [ ] 390px audit all routes.
- [ ] Chart table fallbacks verified.
- [ ] Copy edit pass (voice consistency, no lorem).
- [ ] Performance pass (budgets in `technical_design.md` §10).
- [ ] SEO metadata + OG image.
- [ ] 404/500 pages.

## Phase 8 — Production

- [ ] `Containerfile` multi-stage, non-root.
- [ ] `.containerignore`.
- [ ] `/api/health` with db/stripe status.
- [ ] Env documentation final.
- [ ] Podman run script + volume for `.data`.
- [ ] Reverse proxy notes (Caddy).
- [ ] Smoke script (`scripts/smoke.mjs`).
- [ ] Backup/restore notes for Postgres.
- [ ] Deploy runbook in `instructions.md`.
- [ ] Load sanity (100 concurrent simulated sessions).
- [ ] Rollback procedure.

## Cross-cutting

- [ ] Engine unit tests (RNG, scheduler, thermal, power, scoring).
- [ ] Determinism tests.
- [ ] Invariant tests (GPU conservation, no double allocation).
- [ ] Shift content tests (every objective can pass).
- [ ] Playwright smoke (demo → shift → handoff).
- [ ] Playwright checkout (Stripe test).
- [ ] Accessibility CI (axe).
- [ ] Console-error check in CI.
- [ ] `product_logs.md` entries per session.
- [ ] `features.md` status refresh per phase.
- [ ] `todolist.md` refresh per session.

## Backlog (not scheduled)

- [ ] Multiplayer incidents.
- [ ] Custom fleet CSV import.
- [ ] Scenario editor.
- [ ] Spaced-repetition drills.
- [ ] Slack reminder integration.
- [ ] Localization.
- [ ] Certificate verification API.
- [ ] Real Prometheus read-only bridge.
- [ ] Light theme.
- [ ] Sound design (off by default).

---

## Session log

| Date | Completed | Next |
|---|---|---|
| 2026-12-02 | Full doc set v1; four product decisions locked | Validate docs; scaffold Phase 1 |
| 2026-12-02 | Full app build: 13 routes, engine, 12 shifts, 18 runbooks, tests, screenshots, container | Postgres sync; remaining curriculum; deploy |
| 2026-12-02 | Audit + polish: pods, interactive charts, focus traps, light mode, filters, headers | Final a11y/axe, content review, deploy |
