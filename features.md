# GOODPUT — Features

**Version:** 1.0
**Date:** 2026-12-02
**Status:** v1 build in progress (core console + 12 shifts playable)
**Legend:** `✅ done` · `🔨 in progress` · `⏳ next` · `💤 later` · `🚫 not doing`

> Current reality (2026-12-02): the console, simulation, 12 shifts, 18 runbooks, demo mode, paywall, and the first pass of auth/billing are built and running. The tables below describe the v1 *plan*; §0 lists what is actually shipping today. This file is the single source of truth for *what exists*.

## 0. Shipped in this build

- 13 console routes: Mission Control, Fleet, Jobs & Queues, Capacity, Incidents, Fabric, Power & Cooling, Telemetry, Academy, Runbooks, Shift Log, Teams, Settings.
- Deterministic engine: 2,240 GPUs / 280 nodes / 6 clusters (5 prod + staging) / 6 consumer teams, seeded RNG, gang scheduler, fairshare, preemption, thermal/power model, XID/ECC/NVLink/IB/PSU injection, metrics ring buffers, event feed.
- Mission Control: 8 actionable KPI tiles, stacked fleet pulse with crosshair tooltip, attention rail with ack, six cluster cards, freeing-soon board, live job feed.
- Fleet: pod-grouped racks of 8 nodes, 280 tiles with 8 GPU LEDs, table view, topology, cluster/state filters/search, node drawer (overview/GPUs/sensors/events/history), copy ID, cordon/drain/return/RMA/reset/requeue with computed blast radius.
- Jobs: partitions, queue table with reason codes, fairshare, job detail, gang map, logs, submit form, requeue/preempt/cancel.
- Capacity: supply/demand, headroom, freeing soon, fragmentation, quota burn, what-if planner, local reservations.
- Incidents: board, room with timeline, blast radius, signals, comms, resolve → postmortem draft, on-call panel.
- Fabric: spine/leaf/rail topology, link detail, rail heatmap, NCCL efficiency, event feed.
- Power: site gauges, fleet power chart, throttles, rack heatmap, liquid loops, energy/cost/carbon, power cap.
- Telemetry: query builder, metric catalog (18 DCGM-style metrics), stats, data table, saved views.
- Teams: quota cards/editor, chargeback CSV, quota requests, fairshare explainer.
- Academy: 12 shifts (5 free), shift briefs, objectives, start/resume, greybeard hints, scoring, debrief, handoff generation, shift log, 18 runbooks (6 free).
- Platform: demo cookie, Google OAuth flow, entitlement checks, local progress, Stripe checkout/webhook/sync path, PostHog wrapper, guided tour, responsive shell, light/dark themes, focus traps, basic security headers, error/404/loading states, Playwright smoke.
- Universal search: command palette searches nodes, jobs, incidents, runbooks, and shifts; deep-links open drawers/selection.
- Risk radar: explainable 0–100 node risk score with reasons, action, and a Fleet at-risk filter.
- Shift brief: one-click generated operations summary with copy-to-Slack.
- Postgres: `db/migrations/001_init.sql`, migrate/seed scripts (no-op without `DATABASE_URL`).

**Not yet:** 28 remaining shifts, certifications/exams, team analytics, real Postgres progress sync, Stripe live-mode verification, SSO, multiplayer, custom fleet import, certificate verification page.



---

## 1. Feature principles

1. **Depth before breadth.** A screen that fully works beats three that half-work.
2. **Every control is real.** No placeholder buttons, no "coming soon" inside the product.
3. **Content is a feature.** A new shift is as valuable as a new chart.
4. **Free tier sells the loop.** The demo fleet and five shifts must feel complete, not crippled.
5. **Nothing ships that a real infra engineer would call fake.**

---

## 2. Feature status — v1

### 2.1 Platform & shell

| Feature | Tier | Status | Notes |
|---|---|---|---|
| Next.js 16 + TypeScript + Tailwind scaffold | — | ⏳ | Port 3025 |
| Design tokens + typography + shell | — | ⏳ | `design.md` |
| Sidebar (13 destinations) + responsive nav | Free | ⏳ | Bottom bar < 768 |
| Shift bar: clock, speed, env, alerts | Free | ⏳ | 1× / 4× / 12× |
| Command palette with real actions | Free | ⏳ | ⌘K |
| Toasts, dialogs, drawers, skeletons | Free | ⏳ | Undo on destructive |
| Demo mode (no account) | Free | ⏳ | Cookie, clearly labeled |
| Landing page with live mini-fleet | Public | ⏳ | Real engine, seeded |
| Pricing page + FAQ | Public | ⏳ | Stripe checkout |
| Google auth | Free | ⏳ | Auth.js v5 |
| Onboarding (3 steps) | Free | ⏳ | PostHog event |
| Legal (terms, privacy) | Public | ⏳ | Real copy |
| Settings + reset + shortcuts | Free | ⏳ | Typed confirmation |

### 2.2 Simulation

| Feature | Tier | Status | Notes |
|---|---|---|---|
| Deterministic engine (seeded, snapshot/restore) | — | ⏳ | Named RNG streams |
| World seed: 5 clusters, 280 nodes, 2,240 GPUs | Free | ⏳ | 1 staging cluster |
| Job lifecycle + gang scheduling | Free | ⏳ | Slurm-like |
| Priority + fairshare + backfill + preemption | Free | ⏳ | 2h preemption floor |
| Reason codes + computed wait estimates | Free | ⏳ | No hardcoded labels |
| Thermal + power models | Free | ⏳ | Fan lag, throttle |
| Failure injection: XID, ECC, NVLink, IB, thermal, PSU, BMC | Free | ⏳ | Correlated |
| Health checks every 5 sim min | Free | ⏳ | False pos/neg |
| Checkpoint storm + storage contention | Free | ⏳ | :00 / :30 |
| Fabric topology + link health | Free | ⏳ | 8 rails |
| NCCL benchmark model | Pro | ⏳ | Straggler flag |
| Cost + carbon model | Pro | ⏳ | Per team/cluster |
| Chaos dial (Calm/Bad/Hell) | Free | ⏳ | Freeplay only |
| Metrics ring buffers + selectors | — | ⏳ | Float32Array |

### 2.3 Operate screens

| Feature | Tier | Status | Notes |
|---|---|---|---|
| Mission Control (8 KPIs, pulse, alerts, clusters, freeing, feed) | Free | ⏳ | Default route |
| Fleet racks + LED wall | Free | ⏳ | 280 nodes |
| Fleet table + saved views | Free | ⏳ | Virtualized |
| Fleet topology | Pro | ⏳ | Rail hover highlight |
| Node drawer (5 tabs) + GPU popover | Free | ⏳ | Event history |
| Node actions: cordon, drain, reset, requeue, health check, RMA | Free | ⏳ | Blast radius dialog |
| Bulk node actions | Pro | ⏳ | Aggregate risk |
| Jobs: queues, reasons, detail, gang map | Free | ⏳ | Live |
| Job submit + wait estimate | Pro | ⏳ | Scheduler-forward |
| Preempt with consequence | Pro | ⏳ | Names victim |
| Hold/release/requeue/cancel | Pro | ⏳ | Transition guards |
| Capacity forecast | Pro | ⏳ | 7 days |
| Headroom + contiguity | Pro | ⏳ | Largest block |
| Freeing-soon board | Free | ⏳ | 60 min |
| Fragmentation map | Pro | ⏳ | 8/64/256 |
| Quota burn | Pro | ⏳ | Projected exhaustion |
| What-if planner | Pro | ⏳ | Bounded 200ms |
| Reservations | Pro | ⏳ | Conflicts |
| Incident board + room | Free | ⏳ | 4 statuses |
| Timeline + blast radius + comms | Free | ⏳ | Computed |
| Resolve → postmortem draft | Pro | ⏳ | Editable |
| On-call rotation panel | Pro | ⏳ | Static seed |
| Fabric topology + link detail | Pro | ⏳ | BER/CRC/flaps |
| Rail heatmap | Pro | ⏳ | 8 rails |
| NVLink health | Pro | ⏳ | NVL72 view |
| NCCL table | Pro | ⏳ | Expected vs observed |
| Power gauges + rack heatmap | Pro | ⏳ | Site vs contract |
| Liquid loop panel | Pro | ⏳ | OCCOQUAN + SHANNON |
| Throttle breakdown | Pro | ⏳ | Reasons |
| Energy/cost/carbon | Pro | ⏳ | Live ticker |
| Power cap with preview | Pro | ⏳ | Applies |
| Telemetry query builder | Pro | ⏳ | DCGM catalog |
| Saved telemetry views | Pro | ⏳ | Local |
| Teams cards + quotas | Pro | ⏳ | Impact preview |
| Chargeback + CSV | Pro | ⏳ | Client export |
| Quota requests | Pro | ⏳ | Approve/deny |

### 2.4 Learn

| Feature | Tier | Status | Notes |
|---|---|---|---|
| Academy path map + progress | Free | ⏳ | Tiers 0–7 |
| 12 launch shifts | 5 free | ⏳ | Tiers 0–2 |
| Shift runtime + scripted events | 5 free | ⏳ | Deterministic |
| Objective verification + scoring | — | ⏳ | 5 dimensions |
| Greybeard hints | Free | ⏳ | 3 max, −5 each |
| Debrief + what happened | Free | ⏳ | In voice |
| Handoff generator (Markdown + Slack) | 1 free | ⏳ | The artifact |
| Shift log + replay | Pro | ⏳ | Scrub timeline |
| Runbooks: 18 (6 free) | 6 free | ⏳ | Real CLI |
| In-shift runbook panel | Free | ⏳ | Steps log |
| Operator certification | Pro | 💤 | Phase 7 |
| Diagnostician + Incident Commander | Pro | 💤 | Phase 7 |
| Certificate verification page | Pro | 💤 | v1.1 |
| 40-shift curriculum | 5 free | 💤 | Phase 7 |
| Spaced-repetition drills | Pro | 💤 | v1.1 |

### 2.5 Money & data

| Feature | Tier | Status | Notes |
|---|---|---|---|
| Entitlement model + server checks | — | ⏳ | No client trust |
| Stripe Checkout (Pro monthly/yearly) | — | ⏳ | Test mode |
| Stripe Team seats | — | ⏳ | Min 5 |
| Webhook + portal | — | ⏳ | Idempotent |
| PostHog events + flags | — | ⏳ | No-op without key |
| Postgres schema + migrations | — | ⏳ | JSON fallback |
| Progress sync | — | ⏳ | Local-first |
| Team analytics dashboard | Team | 💤 | Post-v1 |
| SSO / SCIM | Enterprise | 💤 | Post-v1 |
| Invoice billing | Enterprise | 💤 | Post-v1 |

---

## 3. Launch curriculum (12 shifts)

| # | ID | Tier | Title | Free | Primary skill | Key mechanic |
|---|---|---|---|---|---|---|
| 1 | `t0-badge-in` | 0 | Badge In | ✅ | Fleet literacy | Guided tour, identify clusters |
| 2 | `t0-eight-led-rule` | 0 | The 8-LED Rule | ✅ | Node/GPU states | Find the draining node |
| 3 | `t0-ticket-4412` | 0 | Ticket #4412: It's Always the Fan | ✅ | Thermal triage | Inlet vs HBM, fan fault |
| 4 | `t1-drain-dont-panic` | 1 | Drain, Don't Panic | ✅ | Safe drain | Checkpoint-aware drain |
| 5 | `t1-queue-yoga` | 1 | Queue Yoga | ✅ | Queue reasons | Free 128 GPUs without preempting prod |
| 6 | `t1-cordoned-eight` | 1 | The Cordoned Eight | — | Maintenance | Bulk cordon, window |
| 7 | `t1-checkpoint-charlie` | 1 | Checkpoint Charlie | — | Storage storm | :00 contention, NCCL red herring |
| 8 | `t1-firmware-drift` | 1 | Firmware Drift | — | Fleet hygiene | Version matrix, canary rack |
| 9 | `t2-xid-79` | 2 | XID 79: Fell Off the Bus | — | PCIe diagnosis | Correlated replay + XID |
| 10 | `t2-xid-48` | 2 | XID 48: The Double-Bit | — | ECC | Reset vs RMA decision |
| 11 | `t2-row-remap` | 2 | Row Remap, Row Remap | — | HBM degradation | Pending/failure semantics |
| 12 | `t2-hot-hbm` | 2 | Hot HBM | — | Thermal | Mem temp vs core, throttle |

**Final curriculum (40).** Tiers 3–7:

- **Tier 3 — Scheduling & capacity (6):** The 1,024-GPU Ask · Fairshare Fight · Preempt With Care · Swiss Cheese · What Frees at 14:00 · Reservation Station.
- **Tier 4 — Incident command (5):** SEV1: The Pod That Ate the Fabric · Blast Radius · The Crash Loop · Comms Under Fire · Postmortem, No Blame.
- **Tier 5 — Reliability (6):** Burn-In Day · Acceptance Test · The Canary Rack · MTTF Math · Redfish and the BMC · Spare Pool Economics.
- **Tier 6 — Efficiency (5):** Power Cap Poker · PUE Doesn't Lie · Goodput vs Utilization · Tokens per Joule · The Carbon Budget.
- **Tier 7 — Capstone (3):** Black Friday: 4,096 GPUs at Risk · New Site, Day One · The Handoff (exam).

---

## 4. Runbook inventory (18)

| Domain | Runbooks | Free |
|---|---|---|
| GPU | XID 79 · XID 48 · XID 74 · XID 63/64 · ECC SBE storm · thermal excursion · firmware drift | 3 |
| Fabric | IB link flap · BER degradation · rail failure · NCCL timeout triage | 2 |
| Scheduler | stuck drain · queue starvation · preemption storm · crash loop | 1 |
| Storage | checkpoint storm · SlateFS degradation | 0 |
| Facility | liquid leak | 0 |
| **Total** | **18** | **6** |

---

## 5. Tier matrix

| Capability | Free | Pro | Team | Enterprise |
|---|---|---|---|---|
| Demo fleet (read-only) | ✅ | ✅ | ✅ | ✅ |
| Mission Control / Fleet / Jobs view | ✅ | ✅ | ✅ | ✅ |
| Node actions | ✅ | ✅ | ✅ | ✅ |
| Shifts | 5 | 40 | 40 | 40 + custom |
| Runbooks | 6 | 18 | 18 | 18 |
| Incidents & postmortems | View | Full | Full | Full |
| Handoff export | 1 | ∞ | ∞ | ∞ |
| Capacity/what-if/telemetry/pro/power/fabric depth | — | ✅ | ✅ | ✅ |
| Certifications | — | ✅ | ✅ | ✅ |
| Assign paths / team analytics | — | — | ✅ | ✅ |
| SSO / SCIM | — | — | — | ✅ |
| Custom fleet / private cohort | — | — | — | ✅ |

Rules: no content is hidden from search/SEO that should be public; locked *doing* is gated, locked *understanding* is visible. Free users see all 40 shift titles and objectives.

---

## 6. Future features

### v1.1 (post-launch, 1–2 months)

| Feature | Why | Effort |
|---|---|---|
| Certificate verification page `/c/[verifyId]` | Shareable proof | S |
| Email magic-link fallback | Google-blocked orgs | S |
| Team analytics (seat usage, tier completion, skill radar) | Team tier value | M |
| Shift authoring guide + internal preview route | Content velocity | S |
| Drills: 5-minute daily scenario | Retention | M |
| Shareable postmortem/handoff links | Virality | S |
| More shifts (Tier 3–4) | Depth | L |
| Onboarding tour replay | Support reduction | S |

### v1.2

| Feature | Why |
|---|---|
| Custom fleet import (CSV of nodes/clusters) | Enterprise training on their own topology |
| Scenario editor (no code) | Customers create incidents |
| Cohort leaderboards (opt-in) | Team engagement |
| Slack/Teams integration for shift reminders | Habit |
| Public API for progress | LMS integration |
| Localization (JA, DE, ES) | Market expansion |

### v2

| Feature | Why |
|---|---|
| Multiplayer incidents (2–4 engineers, shared timeline) | The actual job is collaborative |
| Live "war room" with voice | Team training |
| Real telemetry ingestion (read-only Prometheus/DCGM) | Bridge sim → real |
| AI debrief coach (grounded in action log) | Personalized feedback, no fake chat |
| Marketplace for customer-authored shifts | Content moat |
| Certification proctoring + employer verification | Hiring signal |

### Explicitly not doing

- Video courses.
- A model-training playground.
- A generic Kubernetes/cloud course.
- Crypto, NFT certificates, tokens.
- Real SSH/Kubernetes execution.
- Ads or data sale.
- Mobile native apps.
- Dark-pattern trials, fake scarcity, or annual-only pricing.

---

## 7. Prioritization rules

When capacity is constrained:

1. **P0 correctness:** sim invariants, entitlement, auth, billing, data loss.
2. **P0 loop:** Mission Control → Fleet → Jobs → a shift → handoff.
3. **P1 depth:** incidents, capacity, telemetry.
4. **P1 content:** shifts 1–12.
5. **P2 breadth:** fabric, power, teams, academy extras.
6. **P2 polish:** delight, animations, extra chart types.
7. **Never:** new surface area before the core loop is solid.

---

## 8. Feature acceptance

A feature is "done" only when:
- It has loading, empty, error, and degraded states.
- It works at 1440 and 390.
- It is keyboard reachable and labeled.
- It writes analytics when relevant.
- It is covered by a test or a documented manual check.
- `features.md` and `todolist.md` are updated.
