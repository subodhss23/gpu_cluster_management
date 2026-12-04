# GOODPUT — Build Prompts & Product Spec

**Working title:** GOODPUT
**Tagline:** Keep the fleet honest.
**Simulated company:** Meridian AI — a fictional frontier lab with 2,240 GPUs across three sites.
**Status:** v0.1 — DRAFT for founder review. Nothing is built yet. Do not scaffold until the decisions in §18 are answered.
**Date:** 2026-12-02
**Owner:** Founder / product
**Reading time:** ~25 minutes. If you only read one section, read §4 (the 100-hour claim) and §7 (the screens).

---

## 0. How to use this file

This is the master prompt. Everything else in the repo is an elaboration of it:

| File | What it holds | Written when |
|---|---|---|
| `prompts.md` | This document. Vision, world, screens, simulation, voice, phases, agent prompts. | Now |
| `prd.md` | Requirements, user stories, acceptance criteria per feature, non-functional requirements. | After feedback |
| `technical_architect.md` | Architecture map: components, flows, deployment, decisions. | After feedback |
| `technical_design.md` | Algorithm-level design: engine, scheduler, state, performance. | After feedback |
| `user_stories.md` | Personas, journeys, story map, acceptance criteria. | After feedback |
| `security.md` | Threat model, OWASP top 10 mapping, hardening checklist. | After feedback |
| `data_schema.md` | Postgres schema, seed data contract, sim entity types, migrations, retention. | After feedback |
| `features.md` | Current vs future features, tiering, roadmap. | After feedback |
| `todolist.md` | Every task, done and not done, grouped by phase. | Continuously |
| `design.md` | Design system: tokens, type, chart specs, component inventory, motion. | After feedback |
| `marketing.md` | Audience, positioning, channels, copy, pricing, funnel, launch plan. | After feedback |
| `instructions.md` | How to run, seed, reset, test, deploy. Onboarding for the next engineer. | After scaffold |
| `product_logs.md` | Decision log, tradeoffs, bugs found, what changed and why. | Continuously |
| `test.md` | Test strategy, sim invariants, e2e matrix, accessibility checks. | After feedback |
| `tests.md` | Canonical test plan + test case catalog (workspace requirement). | Build |
| `features_backlogs.md` | Shipped vs next vs later, with acceptance and effort. | Build |
| `overview.html` | Standalone technical/product overview; served at `/overview`. | Build |

**Conflict rule:** if a later doc contradicts this one, this one wins until the founder says otherwise, then update this file first.

---

## 1. Executive summary

**GOODPUT is a fleet-operations simulator for AI infrastructure.** You don't watch a course. You take a shift.

You inherit Meridian AI's compute fleet: three sites, five clusters, 2,240 GPUs, six internal teams, a queue that never empties, and a pager that does not care that you're new. The dashboard is live. Utilization breathes. Temperatures drift. A link flaps in Dublin while a 1,024-GPU pretraining job is 14 hours from its next checkpoint. You read the signal, you make the call, you live with the blast radius.

It is a learning product disguised as an internal tool — because that is how infrastructure is actually learned. The screens are the curriculum. The tickets are the lessons. The handoff note at the end of your shift is the proof you did the work.

**The promise:** 40 shifts. 100 hours. By the end you have operated a fleet at a scale most people only read about, and you can talk about XIDs, fairshare, rail-optimized fabric, checkpoint storms, and MTTF like someone who has been paged at 3 a.m. — because in here, you have.

**Business shape:** free demo + 5 free shifts, then $29/month individual or $79/seat/month for teams. Google sign-in, Stripe billing, PostHog analytics, Postgres for accounts and progress. The simulation runs client-side for speed; the server owns identity, entitlement, and progress.

---

## 2. The pitch (use this copy)

> **Somebody has to keep the GPUs honest.**
>
> Meridian AI runs 2,240 GPUs across Virginia, Nevada, and Ireland. Pretraining, RL, evals, inference, and a research team that treats the queue like a suggestion box. You just joined compute operations.
>
> GOODPUT drops you into the actual console: live fleet health, node-level telemetry, gang-scheduled queues, thermal maps, fabric errors, and a ticket queue written by people who are already having a bad day. You drain nodes. You save jobs. You explain to a staff engineer why the 1,024-GPU run didn't need to die.
>
> No videos. No multiple choice. You learn by doing the work, on a fleet that pushes back.
>
> **40 shifts. 100 hours. Real failure modes. Your badge starts here.**

For people who already work in this world, the pitch is shorter: *"It's the console you wish you had, with the incidents you wish you didn't."*

---

## 3. Who this is for

### Primary: the infra-curious engineer (60%)

Backend, platform, SRE, data, or ML engineer with 2–8 years of experience. Has run Kubernetes, maybe touched a GPU box, has never owned a fleet. Wants to move into AI infrastructure because that's where the interesting problems (and money) are. Reads the Meta/OpenAI engineering blogs and understands maybe 70%. Needs the missing 30% to be *touched*, not explained.

They will pay $29 to stop feeling like a fraud in interviews. They will tell their team.

### Secondary: the AI infra team lead (25%)

Manages 5–40 people who operate or depend on GPU capacity. Onboarding a new hire takes three months of shadowing. Wants a sandbox where a junior can break something expensive and nobody files an incident. Buys seats. Cares about: realistic failure modes, team analytics, consistent curriculum, no hand-holding that teaches bad habits.

They will pay $79/seat to cut ramp time and to give their on-call rotation something better than a wiki.

### Tertiary: the student / career switcher (15%)

CS grad, bootcamp grad, or self-taught. Knows Python, knows Linux, has never seen a B200. Price-sensitive, high motivation, loud on social. Free tier converts them; certification gives them something to put on LinkedIn.

### Explicitly not for

- People who want a Kubernetes tutorial. That's a different app in this portfolio.
- People who want to train a model. GOODPUT never trains anything; it keeps the training alive.
- Executives who want a "dashboard." There is no executive summary view. You're on the floor.

### What they have in common

They are **hardcore about the domain**. They will notice if the XID list is wrong, if the NVLink topology is hand-waved, if "utilization" means the wrong thing, if the queue doesn't preempt correctly. The product wins on fidelity and taste, not on gamification.

---

## 4. The 100-hour claim

The founder's bar: *"after 100 hours, anyone can call themselves an infrastructure engineer who has worked on AI clusters."*

Let's be precise, because overclaiming is how you lose this audience.

**100 hours in GOODPUT is modeled on the first 90 days of a junior infra engineer at a well-run AI lab.** Not a Staff SRE. Not someone who has designed a datacenter. But someone who has:

- been on call for a live fleet and made real calls with incomplete information;
- drained, cordoned, requeued, and returned nodes to service without taking down a job;
- read telemetry well enough to tell a thermal problem from a fabric problem from a user bug;
- managed a queue, explained a wait time, and preempted something without starting a fire;
- written an incident timeline and a handoff that another engineer could act on;
- understood the economics: GPU-hours, goodput, PUE, cost per token, MTTF.

That is a real, hireable, dangerous-in-a-good-way junior infra engineer. The certificate says exactly that: **"GOODPUT Certified Operator — 100 hours of simulated fleet operations."** It does not say "senior." It does not say "expert." The honesty *is* the brand.

### Competency model

Each shift maps to skills. The Academy shows a radar of the eight domains below; the capstone requires all of them.

| # | Domain | What "good" looks like | Taught in |
|---|---|---|---|
| 1 | Fleet literacy | Knows the hierarchy site → cluster → rack → node → GPU; reads states and counts without guessing | Tier 0 |
| 2 | Host & GPU anatomy | HBM, SM, NVLink, PCIe, BMC, driver/firmware stack; what a node actually is | Tier 0–1 |
| 3 | Telemetry | DCGM fields, sampling, baselines, alert thresholds, false positives | Tier 1–2 |
| 4 | Failure diagnosis | XID taxonomy, ECC/row remap, thermal, PCIe, NVLink, IB, NCCL, storage | Tier 2 |
| 5 | Scheduling | Gang scheduling, fairshare, priority, preemption, backfill, quotas | Tier 3 |
| 6 | Capacity | Demand forecasting, fragmentation, headroom, what frees when, reservations | Tier 3 |
| 7 | Incident command | Severity, blast radius, comms, mitigation vs root cause, postmortem | Tier 4 |
| 8 | Reliability & economics | Burn-in, acceptance, canaries, MTTF, ETTR, goodput, power, carbon | Tier 5–6 |

### The hour budget

| Tier | Shifts | Hours | Outcome |
|---|---|---|---|
| 0 — Orientation | 3 | 6 | Can navigate the console and describe the fleet |
| 1 — Daily ops | 5 | 12 | Can run a shift: triage, drain, requeue, hand off |
| 2 — Diagnosis | 7 | 18 | Can attribute a failure to a component |
| 3 — Scheduling & capacity | 6 | 16 | Can run a queue and defend a wait time |
| 4 — Incident command | 5 | 15 | Can run a SEV1 without panicking |
| 5 — Reliability | 6 | 18 | Can accept, canary, and retire hardware |
| 6 — Efficiency | 5 | 12 | Can optimize goodput, power, and cost |
| 7 — Capstone | 3 | 8 | Can do all of it at once |
| **Total** | **40** | **105** | Certificate + portfolio of shift logs |

Slight overshoot is fine. The Academy tracks hours, not shifts.

---

## 5. The world of Meridian AI

Everything in the product is set inside one fictional company. It must be consistent down to the firmware version, because inconsistency is what makes simulations feel fake.

### 5.1 Company

**Meridian AI.** Frontier model lab, ~2,100 people, three owned-and-operated sites plus a small colo footprint. Ships two model families: **Meridian-4** (frontier, pretraining) and **Meridian-4-mini** (serving). Internal motto on the walls: *"Capacity is a promise."*

You are **Infra Ops, Level 1**, badge `M-88214`, on the compute team (`LATTICE`). Your manager is **Priya Raghavan**, who writes terse tickets and expects you to read the runbook first. The on-call rotation is weekly; you're shadowing for the first two weeks.

### 5.2 Sites

| Site | Code | Location | Power contract | Cooling | Character |
|---|---|---|---|---|---|
| **POTOMAC** | `us-east-1` | Ashburn, VA | 6 MW | Air + rear-door | Flagship. Front-page training. Loud. |
| **TAHOE** | `us-west-2` | Reno, NV | 6.5 MW | Air | Biggest GPU count, oldest hardware, cheapest power. |
| **LIFFEY** | `eu-west-1` | Dublin, IE | 2.5 MW | Liquid-assisted | EU data residency, newest fabric, smallest team. |

### 5.3 Clusters

| Cluster ID | Name | Site | Hardware | GPUs | Nodes | Fabric | Cooling | Primary workload | Typical util |
|---|---|---|---|---|---|---|---|---|---|
| `potomac-bullrun` | BULL RUN | POTOMAC | DGX H100 (8× H100 SXM 80GB) | 512 | 64 | NDR 400G IB, rail-optimized | Air | Frontier pretraining | 91% |
| `potomac-occoquan` | OCCOQUAN | POTOMAC | GB200 NVL72 (4 racks) | 288 | 36¹ | NVLink 5 + NDR IB | Liquid | Frontier pretraining, RL | 96% |
| `tahoe-donner` | DONNER | TAHOE | DGX H100 | 768 | 96 | NDR 400G IB | Air | Mixed training + evals | 84% |
| `tahoe-rubicon` | RUBICON | TAHOE | DGX A100 80GB | 384 | 48 | HDR 200G IB | Air | Legacy training, dev, batch inference | 62% |
| `liffey-shannon` | SHANNON | LIFFEY | DGX H200 141GB | 256 | 32 | NDR 400G IB | Liquid-assisted | EU training + inference | 78% |
| `potomac-staging` | STAGING | POTOMAC | Mixed burn-in rack | 32 | 4 | 200G | Air | Burn-in, acceptance, spares | 20% |

¹ GB200 NVL72 is four 72-GPU racks; modeled as 36 logical nodes × 8 GPUs so the rest of the UI has a consistent node abstraction. The cluster detail page makes this explicit — nerd credibility depends on not pretending it's the same as an H100 node.

**Fleet totals: 2,240 GPUs · 280 nodes · 5 production clusters + 1 staging.**

### 5.4 Racks and topology

- **Rails:** 8 rails per cluster, one per GPU index. GPU 3 on every node shares a rail. This is the detail that makes NCCL diagnosis real: a single bad leaf on rail 3 degrades every node's GPU 3.
- **Pods:** 8 nodes per pod, 4 pods per scalable unit. NVLink domain = 8 GPUs inside a node (H100/H200) or 72 (GB200).
- **Power:** H100 node ≈ 10.2 kW at full tilt; GB200 rack ≈ 120 kW; A100 node ≈ 6.5 kW.
- **Storage:** `SlateFS` parallel filesystem (12 PB, 400G RoCE), `Basalt` object store (40 PB) for checkpoints. Checkpoint storms are a real, visible phenomenon at `:00` and `:30`.
- **Firmware fleet:** driver `550.90.07` on 78% of nodes, `550.54.14` on the rest (known drift), NVSwitch `1.6.0`, BMC `3.02.11`, IB firmware `32.2000`. Drift is a first-class signal, not a footnote.

### 5.5 Teams, quotas, priorities

Quotas intentionally oversubscribe capacity by ~13%. That's the source of the queue, the politics, and the product.

| Team | Codename | Mission | Quota (GPUs) | Priority | Chargeback $/GPU-hr | Character |
|---|---|---|---|---|---|---|
| Pretraining | **ATLAS** | Meridian-4 frontier runs | 1,024 | 900 | $2.40 | Biggest jobs, least patience |
| Post-training | **FORGE** | RLHF, RL, fine-tunes | 512 | 700 | $2.40 | Bursty, deadline-driven |
| Multimodal | **PRISM** | Video, image, audio | 384 | 600 | $2.40 | Weird shapes, long tails |
| Inference | **RELAY** | Serving, canaries | 256 | 800 | $2.10 | Prod SLO, will page you |
| Safety & Evals | **SENTINEL** | Evals, red-teaming | 128 | 500 | $2.10 | Small jobs, huge count |
| Research | **ORACLE** | Exploratory | 192 | 300 | $1.90 | Preemptible by design |
| Platform | **LATTICE** | The fleet itself (you) | 32 (spares/staging) | — | — | Owns burn-in, RMA, tooling |

Consumer quota (ATLAS → ORACLE): 2,496 GPUs vs 2,240 physical. **1.11× oversubscription.** LATTICE's 32 GPUs are platform spares and staging, outside the consumer quota. The capacity page shows all of this openly — it's the first real lesson.

### 5.6 Workloads

Named jobs that show up in the queue and the feed. These are the recurring characters of the product.

- `atlas-meridian4-pretrain-405b` — 1,024 GPUs, 21-day run, checkpoint every 30 min, priority 900, will make or break your day.
- `atlas-meridian4-ablations` — 128 GPUs, 6 hours, preemptible.
- `forge-rlhf-meridian4-mini` — 256 GPUs, 48 hours, bursty.
- `forge-dpo-sweep` — 64 GPUs × 12 jobs.
- `prism-video-encoder-v3` — 384 GPUs, memory-heavy, runs hot.
- `relay-meridian4-mini-canary` — 16 GPUs, 4-hour rolling, prod SLO.
- `sentinel-eval-nightly` — 8 GPUs × 40 jobs, floods the queue at 02:00.
- `oracle-scratch-*` — 1–32 GPUs, preemptible, chaos gremlins.

### 5.7 The numbers that must stay consistent

Pin these in the seed data and never improvise:

- Fleet utilization: **88–91%** during the day, 79–84% at night.
- Queue p95 wait: **14–22 min** for priority ≥ 700; 2–6 hours for ORACLE.
- Fleet ETTR (24h): **0.86–0.91**.
- MTTF: **47 days** at 8 GPUs, **7.9 hours** at 1,024 GPUs, **1.8 hours** at 16,384 (per Meta's public reliability analysis — the decay is the lesson).
- Power draw: **~1.8 MW** IT load, PUE **1.18** air / **1.06** liquid.
- Energy: **~42 MWh/day**, ~$3.2k/day at $0.075/kWh.
- Failures: **~2.5 node-level failures per 1,000 node-days** baseline (chaos dial can 3–7× this).
- Job submissions: **~900/day** fleet-wide.
- XID 79 is not rare. XID 79 is Tuesday.

---

## 6. Product map

### 6.1 The two modes

**Freeplay** — the console is always live. Ambient jobs submit, complete, fail. You can poke anything. This is where curiosity happens and where the product sells itself.

**Shift** — a scripted, seeded learning scenario with objectives, a fixed start state, timed events, and a scored debrief. Every Academy lesson is a shift. Freeplay has a chaos dial (Calm / Normal / Bad Week / Hell Week).

### 6.2 Navigation

```
OPERATE
  Mission Control      /control
  Fleet                /fleet
  Jobs & Queues        /jobs
  Capacity             /capacity
  Incidents            /incidents
  Fabric               /fabric
  Power & Cooling      /power
  Telemetry            /telemetry

LEARN
  Academy              /academy
  Runbooks             /runbooks
  Shift Log            /log

ORG
  Teams & Quotas       /teams
  Settings             /settings
```

13 destinations. Desktop sidebar (240px, collapsible to 64px). Mobile: bottom bar with Control, Fleet, Jobs, Incidents, Academy; everything else in a sheet. The app is desktop-first — ops work is — but every screen must be *readable* and every lesson *completable* at 390px.

Public routes: `/` (landing), `/pricing`, `/signin`, `/welcome`, `/legal/*`.
App routes are gated by session or demo cookie. Demo is fully explorable except locked shifts.

### 6.3 The shift bar (persistent, top)

Left to right: logo mark + `MERIDIAN / COMPUTE OPS`; current sim time (`2031-03-14 02:41:07 UTC`, mono, tabular); speed control (`1× · 4× · 12×`, with tooltip "1 real second = 30 sim seconds at 1×"); environment pill (`PROD` amber, `DEMO` blue); alert bell with count; on-call avatar and rotation name; command palette hint `⌘K`.

When a shift is active, the bar also shows: shift title, elapsed / target, objectives `2/4`, and a **Pause** button. Pausing the sim is allowed. Pausing the *shift clock* costs score, and the debrief says so.

---

## 7. Screen-by-screen

For each screen: route, job to be done, what's on it, what you can do, and how it behaves when things are empty/loading/broken. "Delight" is not decoration — it's the detail that makes an infra person grin.

---

### 7.1 Landing `/`

**Job:** convince a skeptical infra person in 15 seconds that this is not another course platform.

**Above the fold**
- Wordmark `GOODPUT`, small `// MERIDIAN COMPUTE OPS` lockup.
- Headline: **Somebody has to keep the GPUs honest.**
- Sub: "A fleet-operations simulator for AI infrastructure. 2,240 GPUs, three sites, real failure modes. Take a shift."
- Primary CTA: **Enter the demo fleet** (no signup). Secondary: **See the curriculum**.
- Live proof, not a screenshot: a small real simulation panel — fleet utilization area chart drawing itself, 6 node LEDs cycling, a ticker: `bullrun-n041 · 78°C · 91% util`, `shannon-n012 · XID 63 · row remap recorded`, `queue: atlas-pretrain-405b · 1,024 GPUs · ETA 00:14:22`. It's the actual engine, seeded and running.
- Micro-line under CTA: "No credit card. No email. The pager is fake; the muscle memory isn't."

**Below the fold**
- "What you actually do" — three columns: *Read the fleet* (telemetry), *Run the queue* (scheduling), *Survive the incident* (command).
- A real ticket card, styled like the app, with a real problem.
- Curriculum strip: 40 shifts, 7 tiers, 100 hours, certificate.
- Who it's for / who it's not for (short, honest, funny).
- Pricing.
- Footer: "Built by people who have been on call." + sources note.

**Behavior:** if a session or demo cookie exists, redirect to `/control`. The demo CTA sets the cookie and enters the fleet with a 3-step tooltip tour (dismissible, once).

**Empty/loading:** the live panel has a skeleton with real axes and "Connecting to POTOMAC…" — never a spinner on a blank card.

---

### 7.2 Mission Control `/control`

**Job:** in 10 seconds, answer: *is the fleet okay, what needs me, and what's about to change?*

**Layout (12-col, dense):**
1. **KPI rail (8 tiles):** Fleet health % · Allocatable GPUs `1,932 / 2,240` · Running jobs `312` · Queue p95 `18m` · ETTR 24h `0.89` · Open incidents `2` (1 SEV2) · Power `1.76 MW` (PUE 1.18) · Cost today `$112,480`. Each tile: label, big mono number, delta vs 1h ago, 24-point sparkline. Click → the relevant screen, pre-filtered.
2. **Fleet pulse (col-span 8):** stacked area of utilization by cluster over the last 2h, 1s cadence, with a vertical "now" line. Hover: exact values + cluster. Legend is also a filter.
3. **Attention rail (col-span 4):** alerts sorted by severity then age. Each row: severity chip, node/link, signal, age, ack button. Max 6, "View all". Ack is optimistic with undo toast.
4. **Cluster cards (3 across):** per cluster — health ring, util, free GPUs, hottest GPU, next maintenance, a 64-LED grid. Click → cluster.
5. **Freeing soon (col-span 5):** jobs ending within 30 sim-min, with GPU count and exact countdown. This is the most useful panel on the page and should feel like a departures board.
6. **Job feed (col-span 4):** last 20 scheduler events, terminal-style, mono, color-coded by status. Pause-on-hover.
7. **Shift strip** (if active): objective checklist, active ticket, "Ask the greybeard" hint button, pause.
8. **Event ticker** at the very bottom: latest telemetry anomaly, marquee-free (it scrolls only on hover? No — static rotating every 6s, respects reduced motion).

**Actions:** ack/dismiss alert, open node, open job, start/continue shift, change speed, open command palette.

**States:** loading = skeleton with axes; empty alerts = "No active alerts. Either you're good, or the exporters are lying. Check `telemetry`."; degraded = banner "DCGM exporter lag 42s on DONNER — panels may be stale" with a link.

**Delight:** the KPI numbers roll (odometer, 200ms) instead of snapping. The "freeing soon" countdown uses sim time and is genuinely accurate.

---

### 7.3 Fleet `/fleet`

**Job:** find the node, understand its state, and act on it without breaking a job.

**Views:** `Racks` (default), `Table`, `Topology`.

**Racks view**
- Site tabs (POTOMAC / TAHOE / LIFFEY), cluster selector with health summary.
- Rack grid: each rack card shows 4–8 node tiles; each node tile is 8 GPU LEDs + a state stripe. States: allocated (amber), idle (dim), draining (blue pulse), repair (red), burn-in (violet), offline (hatched).
- Click a GPU → GPU popover (index, temp, util, mem, XID count, NVLink CRC, job).
- Click a node → detail drawer (right, 480px).
- Filter chips: `All`, `Allocated`, `Idle`, `Draining`, `Repair`, `XID > 0`, `Temp > 80°C`, `Firmware drift`.
- Search by node ID with fuzzy match.

**Node drawer**
- Header: node ID, cluster, state, uptime, firmware versions, "owned by" (job/team).
- Tabs: `Overview` · `GPUs (8)` · `Sensors` · `Events` · `History`.
- Overview: 8 GPU rows (temp bar, util bar, power, mem, ECC, XID), node power/temp, IB link status per rail, NVLink domain health.
- Sensors: inlet/outlet, HBM temps, fan RPM, PSU load, BMC health.
- Events: XID log, health-check results (every 5 min), IB flaps, PCIe replays, with timestamps.
- History: maintenance, RMAs, drains, firmware changes, who did what.
- Actions: **Cordon**, **Drain** (with "wait for checkpoint" option), **Reset GPU**, **Requeue jobs**, **Run health check**, **Open runbook**, **Escalate RMA**. Destructive actions get a confirm dialog that states blast radius in real numbers: "Draining bullrun-n041 will interrupt 1 job using 8 GPUs. Checkpoint age: 11 min. Lost work: ~11 min."

**Table view:** virtualized, sortable, columns configurable; saved views (`Hot GPUs`, `Repair queue`, `Firmware drift`). Row click opens the drawer.

**Topology view:** SVG diagram — pods as columns, nodes as cells, rails as horizontal lines; link color by BER/CRC; NVLink domains outlined. Click a rail → filter to affected nodes. This is the "oh, *that's* why GPU 3 everywhere is slow" moment.

**Empty/loading:** "No nodes match. Clear filters?" with the filter chips echoed.

**Delight:** hovering a rail highlights every node's matching GPU index across the cluster. The GPU LED grid is the signature visual of the product; it must look great at 8px and at 24px.

---

### 7.4 Jobs & Queues `/jobs`

**Job:** understand what's running, what's waiting, why, and move the queue without causing an incident.

**Layout:** three panes.

- **Left (280px): partitions.** `train-priority`, `train-standard`, `inference-prod`, `research`, `staging`. Each shows running/pending counts, GPU demand, and a small wait sparkline.
- **Center: queue table.** Columns: position, job, team, GPUs, priority, wait, reason, fairshare, preemptible, checkpoint age. Pending rows show **reason codes** with plain-English tooltips: `Resources` ("needs 256 GPUs; 128 free; next 128 free in ~14 min"), `Priority`, `QOSMaxGRES`, `Dependency`, `ReqNodeNotAvail`, `AssocGrpGRES`.
- **Right (360px): detail.** Job header, gang allocation map (nodes × GPUs), runtime, ETA, checkpoint age, goodput/MFU, restart history, failure attribution if failed, logs tab (synthetic but plausible), actions.

**Top strip:** queue depth, p50/p95 wait, GPU demand vs free, preemptions in last hour, backfill effectiveness.

**Actions:** hold/release, preempt (confirm shows exactly which job dies and how much work is lost), requeue, cancel, change priority (if role allows — in shifts, role is granted), submit a job via a small form with a live wait estimate.

**Submit form:** name, team, GPUs, wall time, partition, preemptible toggle. On submit: "Estimated start: 00:14:22 (priority 700). This will preempt `oracle-scratch-7` — 8 GPUs, 3 min of work lost." That estimate is computed by the scheduler sim, not faked.

**Empty:** "Queue's empty. That has never happened. Screenshot it."

**Delight:** fairshare bars update live and show *deficit* (negative = owed capacity), which is the part everyone gets wrong.

---

### 7.5 Capacity `/capacity`

**Job:** answer the only question leadership asks: *do we have room, and when do we not?*

**Panels**
- **Supply vs demand (7 days):** committed quota line, physical capacity line, forecast demand band, today marker. Shaded "oversubscribed" region.
- **Headroom:** free GPUs now, free in 1h/6h/24h, fragmented free (largest contiguous block per cluster). "You have 308 free GPUs, but the largest contiguous block is 128. A 256-GPU gang job will wait."
- **Freeing soon:** departures board, 60-min horizon, grouped by cluster, with job, GPUs, ETA, and whether it's preemptible.
- **Fragmentation map:** per cluster, a grid of 8-GPU blocks colored free/allocated/reserved; toggles for "contiguous 8/64/256".
- **Quota burn:** per team, used vs quota, burn rate, projected exhaustion date.
- **What-if planner:** GPUs, duration, priority, start time → predicted wait, predicted preemptions, cost, which cluster it lands on. Runs the scheduler sim forward. This is the most "real engineer" tool in the app.
- **Reservations:** list + create (cluster, GPUs, window, team), with conflict warnings.

**Empty:** if there is no forecast yet (new demo seed), show "Forecast needs 6 hours of history. The fleet's been up for 4. Come back after a shift."

**Delight:** the fragmentation map can animate "compaction" — what the cluster would look like if the scheduler could defragment.

---

### 7.6 Incidents `/incidents`

**Job:** run an incident like a professional: severity, blast radius, mitigation, comms, postmortem.

**Board:** columns Open → Acknowledged → Mitigated → Resolved. Cards show SEV, title, affected cluster, age, owner, TTR. Filters by severity/team/site.

**Incident room** (`/incidents/[id]`):
- Header: `SEV2 · SHANNON · 14:02 UTC · 38 min open · IC: you`.
- **Blast radius panel:** affected nodes, jobs, teams, GPUs at risk, estimated lost GPU-hours, a mini-topology with the impact highlighted.
- **Timeline:** append-only, timestamped; auto-events (alert fired, health check failed) + your notes + actions. This feeds the postmortem.
- **Signals:** the evidence — charts for the relevant metrics, correlated XID events, the health-check output.
- **Runbook:** the matching runbook opens in a side panel with steps; checking a step writes to the timeline and can trigger a system action.
- **Comms:** pre-filled status update template with fields (impact, current status, ETA, next update). Copy to clipboard. In shifts, sending comms is graded.
- **Resolve** → generates a postmortem draft: summary, timeline, root cause, contributing factors, what went well, action items.

**On-call panel:** rotation, current primary/secondary, escalation policy, paging history.

**Empty:** "All clear. Go read a runbook; it's the only way this stays true."

**Delight:** opening an incident dims the rest of the app and draws a connection line from alert → node → job → team. The blast radius is computed, not decorative.

---

### 7.7 Fabric `/fabric`

**Job:** when everything is slow and nothing is broken, look at the network.

**Panels**
- **Topology:** cluster → pod → rail, spine/leaf layers; link state (up/degraded/down), BER, CRC delta, flap count. Click a link → link detail (error counters, last 24h, affected nodes, runbook).
- **NVLink:** per-node domain health, CRC errors, throughput counters; GB200 NVL72 domain view.
- **NCCL:** benchmark table (all-reduce busbw per job, expected vs observed, straggler flag). A 1,024-GPU job at 60% of expected busbw is a *story*, and the app should tell it.
- **Fabric events:** UFM-style feed — link down, symbol errors, congestion, SHARP tree issues.
- **Rail heatmap:** 8 rails × nodes; cells colored by BER. The "one bad leaf" pattern jumps out visually.

**Actions:** acknowledge link event, mark link for maintenance, open runbook, escalate to network on-call.

**Delight:** toggling "show affected jobs" overlays the training topology so you can see which ranks sit behind the bad leaf. This is exactly the conversation a real infra engineer has.

---

### 7.8 Power & Cooling `/power`

**Job:** keep the fleet inside its power and thermal envelope without killing throughput.

**Panels**
- **Site power:** current MW vs contracted, per site, with a gauge and 24h area chart. Redline at 95% of contract.
- **Rack heatmap:** every rack, colored by inlet/outlet delta; hover shows node-level detail. Hot-aisle/cold-aisle labels (yes, really).
- **Liquid loop** (OCCOQUAN, SHANNON): supply/return temps, flow rate, pressure, leak sensors, CDU status. A leak sensor trip is a SEV1 scenario.
- **GPU thermals:** distribution of HBM temps, count over threshold, throttle reasons (SW power cap, HW slowdown, thermal).
- **Energy & carbon:** MWh today, $ today, kgCO2e, by site and by team; cost per GPU-hour; cost per 1M tokens for RELAY.
- **Power capping:** per-cluster and per-node cap control, with a preview: "Cap BULL RUN at 600 W/GPU → est. 4% throughput loss, 11% power saving, 2.1°C cooler."

**Actions:** set cap (simulated), shed non-critical load, migrate a job, open cooling incident.

**Delight:** a small "coolant flow" animation in the liquid panel — 2px particles moving along a loop, disabled under reduced motion. Subtle enough to be classy.

---

### 7.9 Telemetry `/telemetry`

**Job:** be the person who can answer "what exactly is the GPU doing?" without a Grafana tab.

**Query builder:** metric (grouped catalog), aggregation (avg/max/p99/sum), filters (site, cluster, node, gpu, team, job), window (15m/1h/6h/24h), group by. Renders a chart + stat row. "Add to saved view."

**Metric catalog:** every DCGM-style metric with name, unit, description, typical range, and what a bad value looks like. This is the curriculum hiding in a tool. Examples:
`DCGM_FI_DEV_GPU_TEMP`, `DCGM_FI_DEV_MEM_TEMP`, `DCGM_FI_DEV_POWER_USAGE`, `DCGM_FI_DEV_SM_CLOCK`, `DCGM_FI_DEV_GPU_UTIL`, `DCGM_FI_DEV_FB_USED`, `DCGM_FI_DEV_XID_ERRORS`, `DCGM_FI_DEV_ECC_SBE_VOL_TOTAL`, `DCGM_FI_DEV_ECC_DBE_VOL_TOTAL`, `DCGM_FI_DEV_NVLINK_CRC_DATA_ERROR_TOTAL`, `DCGM_FI_DEV_PCIE_REPLAY_COUNTER`, `DCGM_FI_DEV_RETIRED_PENDING`, `DCGM_FI_DEV_ROW_REMAP_FAILURE`, `DCGM_FI_DEV_THROTTLE_REASONS`.

**Saved views:** `Fleet health`, `Hot nodes`, `Fabric errors`, `Queue pressure`, each a preset query + chart.

**Delight:** the query bar accepts a tiny PromQL-ish slice (`avg(DCGM_FI_DEV_GPU_TEMP) by (cluster)`) and shows a parser hint. It doesn't need to run real PromQL, but it should feel native to someone who lives in Grafana.

---

### 7.10 Teams & Quotas `/teams`

**Job:** understand who is using the fleet, who is over, and what it costs.

**Panels**
- Team cards: quota, used, free, fairshare score, priority, burn rate, spend today, on-call.
- Allocation table: editable quotas with a live impact preview ("moving 128 GPUs from ORACLE to ATLAS raises ORACLE wait by ~3h, lowers ATLAS wait by ~9m"). Guardrails: cannot exceed physical capacity, warn on priority inversion.
- Chargeback: per-team $ today/7d/30d, by cluster, exportable CSV (client-side).
- Quota requests: a queue of requests (team, GPUs, duration, justification) with approve/deny; approving applies to the sim.

**Empty:** "No quota requests. Suspicious. Somebody is about to ask for 512 GPUs by Slack."

**Delight:** the fairshare score explains itself: "ATLAS is 4.2% under its share because it ran 1,024 GPUs for 19 days. It will get priority until it catches up."

---

### 7.11 Academy `/academy`

**Job:** know what to learn next and start a shift in two clicks.

**Panels**
- Progress header: hours, shifts complete, current tier, certificate progress, streak (days).
- Path map: 7 tiers as vertical sections; each shift a row with status (locked/available/in progress/complete), duration, difficulty, skills, and a one-line hook.
- Filters: tier, free only, unstarted, failed.
- "Resume shift" card if one is paused.
- Certificate card: locked until capstone; shows criteria.

**Shift detail** (`/academy/[shift]`):
- Brief (in-world memo or ticket, not a lecture).
- Objectives (3–5), each verifiable.
- Prerequisites.
- Runbooks and telemetry you'll need.
- Start shift / Resume.
- "What you'll practice" skill chips.
- Estimated time; free/Pro badge.

**Locked shift:** shows the brief's first paragraph, objectives blurred? No — show objectives (people buy outcomes) and a clean paywall: "This shift is part of Pro. 5 shifts are free; 35 aren't. $29/mo, cancel anytime."

**Delight:** the path map has a thin vertical "cable" connecting tiers with a live pulse showing your position. On shift completion, the cable advances with a 400ms draw — one tasteful animation, respects reduced motion.

---

### 7.12 Runbooks `/runbooks`

**Job:** during a shift, find the procedure and follow it without guessing.

**Library:** cards grouped by domain (GPU, fabric, storage, scheduler, facility). Each: title, severity, 2-line symptom, last updated, lock badge. 18 runbooks total, 6 free.

**Detail** (`/runbooks/[slug]`):
- **Symptoms** — what you'll see in the console, exact metric names and thresholds.
- **Confirm** — diagnostic commands/checks (simulated CLI snippets, e.g., `nvidia-smi -q -d ECC,XID`, `ibstat`, `dcgmi diag -r 3`).
- **Blast radius** — what breaks if you act.
- **Procedure** — numbered steps, each actionable; in a shift, checking a step logs it.
- **Rollback** — how to undo.
- **Escalation** — who to page, with SLA.
- **Related** — XIDs, incidents, shifts.

**Delight:** the CLI blocks are copyable and use real flags. Someone will try `nvidia-smi -q` in another tab; it won't matter, but it will feel right.

---

### 7.13 Shift Log `/log`

**Job:** prove what you did, learn from it, and produce the artifact you'd actually write at 7 a.m.

**List:** completed shifts with date, score, duration, incidents handled, actions taken, "handoff" button.

**Detail:**
- Score breakdown (correctness, time, blast radius, comms, cost).
- Timeline replay (scrub through the shift; charts and events follow).
- Every action you took, with the system's response.
- Metrics delta: what you changed.
- **Handoff note** — generated from the timeline, editable, copyable as Markdown:
  > **Shift handoff — 2031-03-14 06:00 UTC — M-88214**
  > Fleet at 89% util. 2 incidents open (SEV3 XID 79 on bullrun-n117, mitigated; SEV2 IB flap on shannon rail 3, monitoring).
  > Actions: drained 4 nodes, requeued 1 job, capped OCCOQUAN at 1,050 W/GPU.
  > Watch: DONNER inlet temp trending +2.1°C; checkpoint storm at 06:00 may spike SlateFS.
  > Nothing needs you before 08:00. Probably.
- Postmortem draft for any incident you resolved.

**Delight:** "Copy for Slack" produces genuinely well-formatted Slack mrkdwn, not a wall of text. This is the artifact people screenshot.

---

### 7.14 Settings `/settings`

Profile, org, rotation, notification preferences (simulated), simulation settings (speed, chaos dial, seed, reset), keyboard shortcuts, billing portal link, data export/reset, demo mode toggle, sign out.

**Reset** requires typing `RESET FLEET` — and the toast says "Fleet reseeded. The old one was a simulation anyway."

---

### 7.15 Auth, onboarding, pricing

- `/signin` — Google button + "Continue as demo operator". Terms line. If Google isn't configured (dev), show a clearly-labeled dev sign-in.
- `/welcome` — 3 steps: pick your background (backend/SRE/ML/student), pick a goal (interview/onboarding/curiosity), choose a shift. Writes onboarding answers; PostHog event. Then drops into shift 1 or `/control`.
- `/pricing` — Free / Pro $29mo or $290yr / Team $79/seat/mo (min 5) / Enterprise contact. Feature comparison table. FAQ written like a human. Stripe Checkout.
- `/checkout/success` — confirms entitlement, confetti? No. A single line: "You're in. The fleet doesn't sleep." + Start shift.

---

## 8. Simulation engine

This is the product. If the sim is fake, the app is a mockup. If the sim is causal, the app is a training tool.

### 8.1 Entity graph

```
Site → Cluster → Rack → Node → GPU
Job → Allocation[] (node, gpu indices) → Team
Incident → Alerts[] → Node/Job/Link
ShiftRun → Objective[] → Action[]
```

### 8.2 Time

- One UI tick per second.
- `simSecondsPerTick = 30` at 1×, 120 at 4×, 360 at 12×.
- A 25-minute real shift at 1× covers ~12.5 sim hours. Scripts are authored in sim time.
- Sim clock is UTC. The UI shows UTC; local time only in human-facing copy like "tomorrow morning."
- Pause freezes the engine but not the shift wall-clock (penalty documented in debrief).

### 8.3 Determinism

- Seeded PRNG (mulberry32 / splitmix64). Every random draw goes through the seeded stream.
- All state serializable. `snapshot()` / `restore()` for shift start, replay, and tests.
- Same seed + same action sequence = same outcome. Enforced by unit tests.
- Scenario scripts are data, not code: `{ atSimMinute, type, payload }`.

### 8.4 Core models (deliberately simple, visibly causal)

**GPU utilization**
Derived from the job's phase (warmup, compute, checkpoint, comm, idle), its parallelism efficiency, and per-GPU noise. A job at 1,024 GPUs should show realistic stragglers, not a flat line.

**Temperature**
```
target = inlet + k * power^0.9
temp  += (target - temp) * 0.08 + noise
```
Throttle thresholds: warn 80°C, soft 87°C, hard 92°C (HBM). Fan curve lags — that's why temps overshoot after a job starts, which is a real failure mode the app teaches.

**Power**
```
power = idle + (tdp - idle) * util^1.3
```
Node power = sum(GPU) + CPU + NIC + overhead. Rack power = sum(nodes). Site power = IT × PUE.

**Failures**
Per-component Poisson rates, with correlated injections:
- XID 79 (fell off bus) often co-occurs with PCIe errors (Meta's data: 43–63% co-occurrence).
- XID 74 with NVLink CRC.
- IB link flaps cluster on a bad leaf.
- A thermal excursion raises ECC rates before it kills anything.
Rates scale with utilization and inlet temperature (a small but honest coupling).

**Health checks**
Every 5 sim minutes per node. Result: pass / warn / fail, with a check name and severity. High-severity → node enters remediation immediately and running jobs are requeued (same job ID, per the real Slurm behavior). Low-severity → drain after the job finishes. False-positive rate is low but nonzero, because teaching "health checks can be wrong" is part of the job.

**Scheduler**
Priority = QoS priority + age weight + fairshare deficit weight. Gang scheduling: all-or-nothing. Backfill: small jobs can jump ahead if they fit in a reservation gap without delaying the head job. Preemption allowed after 2 sim hours; max job lifetime 7 days. Requeued jobs keep their ID and restart count. This produces believable queues, wait times, and the occasional crash loop.

**Storage**
Checkpoint writes every N minutes per job; SlateFS throughput has a ceiling; simultaneous checkpoints at `:00`/`:30` cause a visible storm that slows jobs and can trigger NCCL timeouts (red herring: network looks fine).

**Cost & carbon**
Chargeback = GPU-hours × team rate + power share; carbon = MWh × regional intensity (IAD 0.32, RNO 0.28, DUB 0.22 kgCO2e/kWh).

### 8.5 Events and alerts

Event types: `job.submitted`, `job.started`, `job.completed`, `job.failed`, `job.preempted`, `job.requeued`, `node.drained`, `node.cordoned`, `node.returned`, `gpu.xid`, `gpu.ecc`, `gpu.rowremap`, `link.flap`, `link.ber`, `thermal.warn`, `power.cap`, `health.fail`, `incident.opened`, `incident.resolved`, `checkpoint.storm`, `firmware.drift`.

Each event can emit an alert with severity, entity, and a dedupe key. Alerts are grouped so a bad leaf doesn't produce 96 identical rows — grouping is part of the lesson.

### 8.6 Actions (and their consequences)

| Action | Effect | Guardrail |
|---|---|---|
| Cordon node | Stop new scheduling | none |
| Drain node | Requeue/evacuate jobs | warns about checkpoint age, lost work |
| Reset GPU | Clears transient XID; fails if persistent | blocks if job running |
| Requeue job | Restart from last checkpoint | shows lost work estimate |
| Preempt job | Kill lower-priority job | shows exactly what dies |
| Set power cap | Reduces clocks, saves power | shows throughput estimate |
| Ack alert | Marks seen | none |
| Resolve incident | Closes + drafts postmortem | requires timeline note |

Every action writes to the action log with actor, timestamp, target, and outcome. The debrief grades the sequence.

### 8.7 Ambient vs scripted

- **Freeplay:** ambient generator only, chaos dial scales failure rates. The fleet is alive but mostly fine.
- **Shift:** seeded start state + ambient + a script. Script events are guaranteed (a flap at minute 6, an XID at minute 9) so the lesson lands, but their *symptoms* still depend on the sim.
- Scripts can branch on user actions (e.g., if you ignore the first alert, a second node fails).

### 8.8 Performance

- 2,240 GPUs × ~20 metrics = ~45k values per tick. Do not re-render the world every tick.
- Metrics live in typed ring buffers outside React. Components subscribe to slices via `useSyncExternalStore` with selectors. Chart points update at 1 Hz, text at 2 s, tables at 5 s.
- Target: <4 ms per tick on an M1; <16 ms worst-case frame.
- Virtualize any table >100 rows. Never render 280 node cards at once without windowing.
- Use CSS transforms for the LED wall, canvas only if profiling says so.

---

## 9. Learning system

### 9.1 The shift contract

```ts
type Shift = {
  id: string;
  tier: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  hook: string;                 // one line, used on the card
  minutes: number;
  free: boolean;
  prerequisites: string[];
  brief: string;                // in-world memo/ticket, markdown
  seed: number;
  startState: DeepPartial<SimState>;
  script: ScriptEvent[];
  objectives: Objective[];      // 3–5, machine-verifiable
  success: { minScore: number; requiredObjectives: string[] };
  hints: Hint[];                // Socratic, not answers
  debrief: string;              // what actually happened, why it matters
  skills: string[];
  runbooks: string[];
};
```

**Objective verifiers** are predicates over sim state + action log, e.g.:
- `node:bullrun-n041.state === 'repair'` and job requeued within 10 sim min.
- `queue.pending['atlas-pretrain-405b'].wait < 20 sim min`.
- `incident.sev1.timeline` contains a comms update within 5 sim min of open.

### 9.2 Triage tickets

Each shift opens with 1–3 tickets, written like real internal tickets. The user must classify severity and category before acting (or choose "act first" and get scored accordingly). Ticket copy is where the voice shines:

> **#4412 · POTOMAC · bullrun-n117**
> GPU 3 has been throwing XID 79 twice an hour since 01:12. The job on it is `atlas-ablations`, 128 GPUs, checkpoint every 30 min. The user says "it's fine, just restart it." It is not fine. — *Priya*

### 9.3 Hints: "Ask the greybeard"

A side panel with a fictional staff engineer, **Dana Okonkwo**. Hints are Socratic and cost score (5 points each, max 3 per shift). Copy:

> "You're looking at the GPU. Look at the PCIe replay counter on the same node. If those climb together, the GPU isn't the problem — the slot is."

No autopilot. No "click here."

### 9.4 Scoring

100 points:
- Objectives: 60 (weighted).
- Correct sequence / no unnecessary destructive actions: 15.
- Time: 10 (par vs target).
- Blast radius: 10 (unnecessary drains, preempting prod, missed comms).
- Handoff quality: 5 (if the shift requires one).

Grades: `<70` retry; `70–84` pass; `85–94` strong; `95+` exemplary. Certification exams require 85+ with no hints.

### 9.5 The 40 shifts

Full list lives in `features.md`, but the spine:

- **Tier 0 — Orientation (free):** Badge In · The 8-LED Rule · Ticket #4412 (thermal).
- **Tier 1 — Daily ops (first 2 free):** Drain, Don't Panic · Queue Yoga (free #5) · The Cordoned Eight · Checkpoint Charlie · Firmware Drift.
- **Tier 2 — Diagnosis:** XID 79 · XID 48 · Row Remap · Hot HBM · CRC & the Flapping Link · NCCL Timeout (Not the Network) · The Silent Straggler.
- **Tier 3 — Scheduling & capacity:** The 1,024-GPU Ask · Fairshare Fight · Preempt With Care · Swiss Cheese · What Frees at 14:00 · Reservation Station.
- **Tier 4 — Incident command:** SEV1: The Pod That Ate the Fabric · Blast Radius · The Crash Loop · Comms Under Fire · Postmortem, No Blame.
- **Tier 5 — Reliability:** Burn-In Day · Acceptance Test · The Canary Rack · MTTF Math · Redfish and the BMC · Spare Pool Economics.
- **Tier 6 — Efficiency:** Power Cap Poker · PUE Doesn't Lie · Goodput vs Utilization · Tokens per Joule · The Carbon Budget.
- **Tier 7 — Capstone:** Black Friday: 4,096 GPUs at Risk · New Site, Day One · The Handoff (certification exam).

### 9.6 Certification

- **Operator** — Tiers 0–1, 8 shifts, exam: a normal shift with 3 surprises.
- **Diagnostician** — Tiers 2–3, 13 shifts, exam: unknown failure, no hints.
- **Incident Commander** — Tiers 4–5, 11 shifts, exam: two simultaneous incidents, comms graded.

Certificates are verifiable by ID (`goodput.dev/c/…` later). Free users can see requirements; Pro unlocks exams.

---

## 10. Access, money, telemetry

### 10.1 Free vs Pro

| | Free | Pro $29/mo ($290/yr) | Team $79/seat/mo (min 5) |
|---|---|---|---|
| Demo fleet (read-only) | ✓ | ✓ | ✓ |
| Mission Control, Fleet, Jobs (view) | ✓ | ✓ | ✓ |
| Shifts | 5 | 40 | 40 |
| Runbooks | 6 | 18 | 18 |
| Incident sims & postmortems | — | ✓ | ✓ |
| Handoff export | 1 | unlimited | unlimited |
| Certifications | — | ✓ | ✓ |
| What-if planner, telemetry builder | — | ✓ | ✓ |
| Assign learning paths | — | — | ✓ |
| Team analytics & reporting | — | — | ✓ |
| SSO / SCIM | — | — | later |
| Custom fleet / private cohort | — | — | Enterprise |

Rules:
- Locked content is **visible but gated**. Never hide the curriculum; hide the doing.
- No dark patterns. Cancel is one click in the Stripe portal. The app says so.
- Demo mode never expires, never needs an email.

### 10.2 Auth

- Google OAuth via Auth.js, when `AUTH_GOOGLE_ID/SECRET` exist.
- Dev/demo fallback: a cookie-based demo operator, clearly labeled. Not a security boundary.
- Session contains `userId`, `orgId?`, `entitlement` (`free|pro|team`), `role` (`learner|admin`).
- Server checks entitlement for shift content; client hides locked UI. Never trust the client.

### 10.3 Billing

- Stripe Checkout for Pro monthly/yearly and Team seats.
- Webhook `/api/stripe/webhook` → entitlements table. Idempotent.
- Customer portal link in Settings.
- Dev mode: `STRIPE_*` unset → "Unlock demo Pro" button with a visible `DEMO` pill. Never ship that to prod.

### 10.4 PostHog

Events: `landing_view`, `demo_enter`, `signin`, `onboarding_complete`, `tab_view`, `shift_start`, `shift_pause`, `objective_complete`, `shift_complete`, `shift_fail`, `action_taken`, `hint_used`, `runbook_open`, `paywall_view`, `checkout_start`, `subscription_active`, `handoff_copy`.
Feature flags: `new-capacity-planner`, `incident-v2`, `team-analytics`.
No PII in event properties. If PostHog env is missing, use a no-op client — never break the app for analytics.

### 10.5 Postgres (phase 6, design now)

Database `goodput` (own DB on the shared server). Tables: `users`, `sessions`, `orgs`, `memberships`, `entitlements`, `shift_progress`, `shift_runs`, `action_log`, `certifications`, `runbook_views`, `events_ingest` (optional). The simulation itself is not persisted server-side; only outcomes and progress are. Detailed schema in `data_schema.md`.

Dev without a DB: JSON file store at `.data/dev.json` behind the same repository interface. Switching to Postgres is a config change, not a rewrite.

---

## 11. Design system — "Cold Aisle"

The aesthetic is a well-run facility at 2 a.m.: dark, quiet, precise, lit by status LEDs and one sodium-amber work light. Not a neon cyberpunk dashboard. Not a generic SaaS admin panel with purple gradients.

### 11.1 Brand

- **Name:** GOODPUT. It's the metric that matters, it's insider, and it's a little smug in the right way.
- **Mark:** three stacked bars of unequal height (a utilization chart) cut by a single thin horizontal rule. Works at 16px. Never a GPU icon; everyone uses a GPU icon.
- **Lockup:** `GOODPUT` in 600 weight, tracking `-0.03em`, with `// MERIDIAN COMPUTE OPS` in 10px mono, muted.
- **Tagline:** *Keep the fleet honest.*

### 11.2 Color

| Token | Value | Use |
|---|---|---|
| `ink` | `#0A0C0D` | App background |
| `surface` | `#111517` | Cards, panels |
| `raised` | `#171C1F` | Popovers, drawers |
| `hairline` | `#242C2F` | Borders, dividers |
| `text` | `#E9EEEB` | Primary text |
| `muted` | `#93A19C` | Secondary text |
| `faint` | `#5B6A65` | Tertiary, axis labels |
| `sodium` | `#FFB547` | Primary accent, active nav, primary buttons, focus |
| `sodium-ink` | `#1A1206` | Text on sodium |
| `cool` | `#5CC8C2` | Secondary accent, links, selected state |
| `ok` | `#45D08A` | Healthy, completed |
| `warn` | `#FFB547` | Warning (same hue family as accent; use shape/icon to distinguish) |
| `crit` | `#FF5D5D` | Critical, SEV1, failed |
| `info` | `#7FA8FF` | Informational, draining |
| `violet` | `#B69CFF` | Burn-in/staging only |

Rules: no gradients except a 6% area fill under charts. No pure black, no pure white. Status is never conveyed by color alone — always icon + label. Contrast ≥ 4.5:1 for text, 3:1 for UI.

### 11.3 Type

- **UI:** Instrument Sans (variable), 400/500/600.
- **Data:** JetBrains Mono, 400/500/700, `font-variant-numeric: tabular-nums`.
- Scale: 10 (micro-label, uppercase +0.08em), 11 (meta), 12 (table), 13 (body-sm), 14 (body), 16 (lead), 20 (h3), 28 (h2), 40 (h1), 56 (hero).
- Headings tracking `-0.02em`; numbers never use proportional figures.
- Micro-labels: `text-transform: uppercase; letter-spacing: .08em; color: faint; font-size: 10px;` This single rule does 30% of the "real ops tool" work.

### 11.4 Layout & surfaces

- Sidebar 240px (collapsible 64px), shift bar 56px, content padding 24px (32 on ≥1440).
- 12-column grid, 16px gap. Cards can span 3/4/5/6/8/12.
- Cards: 6px radius, 1px hairline border, no shadow. Drawers/modals: 10px radius, one soft shadow.
- Tables: 40px rows, hairline separators, sticky header, hover row `raised`.
- Buttons: 32px (sm) / 36px (md); 4px radius; primary = sodium fill with ink text; secondary = hairline border; ghost = text only. No pill buttons except status chips.
- Inputs: 32px, inset background `ink`, 1px hairline, sodium focus ring (2px offset).
- Density toggle (comfortable/compact) in Settings; compact is the default for tables.

### 11.5 Charts (custom SVG, no chart library)

- 1.5px stroke, no smoothing beyond monotone cubic; area fill 6–8%.
- Grid: horizontal only, `hairline` at 60% opacity, dashed 2/4.
- Axis labels 10px mono, faint. No axis lines except baseline.
- Tooltip: raised panel, 1px border, crosshair 1px dashed; shows sim timestamp + series values.
- Sparkline: 24×80, no axes, last point dot.
- Bars: square corners, 2px gap, stacked order fixed per metric.
- Heatmap: 10px cells, 2px gap, no borders; legend with 4 stops.
- Ring gauge: 3px track, 6px progress, flat cap; value centered in mono.
- Every chart has an accessible table fallback (visually hidden) and a title.

### 11.6 Motion

- 120–200ms, ease-out. No spring, no bounce, no parallax.
- Live numbers roll 200ms. LED state changes fade 120ms. Drawer slides 180ms.
- Alert pulse: 2s opacity breathe, max 3 cycles, then static.
- `prefers-reduced-motion`: all pulses off, charts update without transition, drawer appears instantly.
- The only "delight" animations: cable progress on the Academy map, coolant flow in Power, incident connection lines. Three, not thirty.

### 11.7 Delight inventory (the things an infra person will screenshot)

1. **⌘K command palette** — real actions: "drain bullrun-n041", "open XID 79", "go to queue", "set speed 12×". Fuzzy, keyboard-first, shows entity previews.
2. **The LED wall** — 280 node tiles, each 8 LEDs, accurate states, hover popover. Looks like a rack aisle from above.
3. **Departures board** — "freeing soon" with live countdowns. Deeply satisfying.
4. **Terminal event feed** — mono, timestamps, color-coded statuses, pauses on hover.
5. **Blast radius overlay** — incident opens, unrelated UI dims, affected path lights up.
6. **Handoff generator** — a genuinely good Slack-ready summary of your shift.
7. **"Ask the greybeard"** — Socratic hints from a fictional staff engineer with a personality.
8. **Real XID cards** — hover any XID and get the actual NVIDIA meaning, severity, and action.
9. **Cost ticker** — dollars burning in real time, per team, per cluster.
10. **Rail heatmap** — the one-bad-leaf pattern, visible in one glance.
11. **Checkpoint storm** — at `:00`, SlateFS throughput spikes and the job feed gets noisy. Real, and nobody expects it.
12. **404 page** — "This node isn't in the fleet." with a link back to `/fleet`.

### 11.8 Accessibility & responsiveness

- WCAG 2.2 AA. Keyboard everything; visible focus; skip link; landmarks; `aria-live="polite"` for alerts and toasts; `role="status"` for sim clock changes (throttled to 1/min to avoid screen-reader spam).
- Tables become cards below 768px; charts get a "data table" toggle on mobile.
- Minimum touch target 40px on mobile.
- No horizontal scroll at 390px except intentional data tables, which get their own scroll container with a shadow hint.
- Test at 390 / 768 / 1024 / 1440 / 1920.

---

## 12. Voice

### 12.1 Principles

1. **Specific beats clever.** "XID 79 on bullrun-n117, GPU 3" beats "a GPU issue."
2. **Talk like a colleague, not a course.** No "Welcome to your learning journey." No "Great job!" Say "Shift's done. You kept 1,024 GPUs alive. Go drink water."
3. **Consequence before instruction.** Tell them what will break, then what to do.
4. **Dry humor, never at the learner's expense.** The fleet is the antagonist, not the user.
5. **No exclamation marks in errors.** Ever.
6. **Buttons say the verb.** "Drain node," "Requeue job," "Copy handoff." Not "Submit."
7. **The paywall is honest.** "This is Pro. $29/mo. Cancel anytime." No fake urgency.
8. **Numbers are exact.** "00:14:22," not "about 15 minutes," when the sim knows.

### 12.2 Samples (use as the calibration set)

**Landing hero**
> Somebody has to keep the GPUs honest.
> A fleet-operations simulator for AI infrastructure. 2,240 GPUs, three sites, real failure modes. Take a shift.

**Empty alerts**
> No active alerts. Either you're good, or the exporters are lying. Check Telemetry.

**Loading a cluster**
> Polling 512 GPUs. They're not fast. They're wide.

**Node drain confirm**
> Drain `bullrun-n041`?
> 1 job, 8 GPUs, checkpoint age 11 min. You'll lose up to 11 minutes of training. The node goes to repair; no new work lands there.
> [Drain node] [Cordon only] [Cancel]

**Toast on drain**
> n041 cordoned. 8× H100 off the board. Nobody's training on that rock anymore.

**XID 79 alert**
> XID 79 · bullrun-n117 · GPU 3
> GPU fell off the bus. Not a metaphor. PCIe replay counter is climbing on the same node.
> [Open node] [Runbook]

**Queue reason**
> Waiting on Resources. Needs 256 GPUs; 128 free. Next 128 free in ~14 min (atlas-pretrain-405b checkpoint).

**Paywall**
> That runbook's for badge holders.
> Five shifts are free. The other thirty-five, the incident sims, and the certification are $29/month. Cancel whenever; the fleet won't take it personally.

**Shift complete**
> Shift's done. 3 incidents, 0 unnecessary preemptions, handoff written.
> You just did a Tuesday on a frontier cluster. That's the whole job.

**Error state**
> Metrics are stale. DCGM exporter went quiet on DONNER 42 seconds ago. The fleet is probably fine; your visibility isn't.
> [Retry] [View exporter health]

**404**
> This node isn't in the fleet.
> Check the ID, or go back to /fleet.

**Settings reset**
> Reseed the fleet? Your progress stays. The 2,240 GPUs get a new life. Type RESET FLEET to confirm.

### 12.3 Words we use / avoid

Use: fleet, rack, node, GPU, host, drain, cordon, requeue, preempt, fairshare, goodput, ETTR, MTTF, blast radius, headroom, straggler, flap, storm, pager, shift, handoff, burn-in, canary, RMA, sev, mitigation.
Avoid: "journey," "unlock," "empower," "revolutionize," "AI-powered" (as a feature), "seamless," "leverage," "game-changer," emoji in product UI, exclamation marks.

---

## 13. Data model (preview — full schema in `data_schema.md`)

### 13.1 Static world (seed files, versioned)

`sites`, `clusters`, `racks`, `nodes`, `gpus`, `teams`, `quotas`, `runbooks`, `shifts`, `metric_catalog`, `firmware_versions`, `job_templates`.

### 13.2 Runtime sim (client memory + snapshot)

`simState { clock, speed, nodes, gpus, jobs, allocations, queues, alerts, incidents, metricsBuffers, actionLog, rngState }`.

### 13.3 Server (Postgres, phase 6)

```
users(id, google_sub, email, name, avatar_url, created_at)
orgs(id, name, slug, plan, created_at)
memberships(user_id, org_id, role)
entitlements(id, user_id, org_id, plan, status, stripe_customer_id, stripe_subscription_id, current_period_end)
shift_progress(user_id, shift_id, status, best_score, attempts, minutes, updated_at)
shift_runs(id, user_id, shift_id, seed, started_at, completed_at, score, result_json)
action_log(id, run_id, sim_time, action, target, payload, outcome)
certifications(id, user_id, level, score, issued_at, verify_id)
runbook_views(user_id, runbook_slug, count, last_viewed_at)
```

Indexes on `(user_id, shift_id)`, `(org_id)`, `(verify_id)`. No telemetry in Postgres for now; it's generated.

---

## 14. Stack, repo, constraints

### 14.1 Stack (proposed)

- **Next.js 16** App Router, **React 19**, **TypeScript strict**.
- **Tailwind CSS v4** with CSS variables for tokens; no component library.
- **Custom SVG charts** with `d3-scale` / `d3-shape` only (no Recharts, no Chart.js).
- **Simulation**: pure TypeScript module, no React inside. `useSyncExternalStore` bridge.
- **Icons**: lucide-react, 1.5px stroke, 16/18/20px.
- **Fonts**: `@fontsource-variable/instrument-sans`, `@fontsource-variable/jetbrains-mono` (self-hosted, no network at runtime).
- **Auth**: Auth.js v5, Google provider; demo cookie fallback.
- **Billing**: Stripe Checkout + webhook.
- **Analytics**: PostHog JS + server events; no-op if unset.
- **DB**: Postgres via `pg` (no ORM in v1; SQL + small repository layer). JSON store fallback in dev.
- **Tests**: `node:test` + `tsx` for engine; Playwright later for e2e.
- **Port**: `3025` (`npm run dev`).

No state library. The sim store + URL state is enough. No React Query; server data is minimal. No component kit; build ~35 primitives once, use everywhere.

### 14.2 Repo shape

```
app/
  (marketing)/page.tsx, pricing, legal
  (app)/control, fleet, jobs, capacity, incidents, fabric, power, telemetry,
        academy, runbooks, log, teams, settings
  api/health, auth/[...nextauth], stripe/webhook, progress, entitlement
components/
  ui/           Button, Card, Table, Drawer, Dialog, Toast, Tabs, Chip, Field…
  charts/       Area, Bar, StackedBar, Sparkline, Heatmap, Gauge, Topology
  fleet/        NodeTile, GpuLed, RackGrid, ClusterCard, NodeDrawer
  sim/          ShiftStrip, EventFeed, SimClock, ChaosDial
lib/
  sim/          engine.ts, scheduler.ts, failures.ts, scheduler-model.ts, rng.ts,
                seed.ts, snapshot.ts, events.ts, store.ts
  data/         world.ts, teams.ts, jobs.ts, runbooks.ts, shifts/*.ts
  auth/, billing/, analytics/, db/
db/             schema.sql, seed.sql
tests/          engine.test.ts, scheduler.test.ts, determinism.test.ts
```

### 14.3 Constraints

- `npm run dev` must work from a clean clone with no external services. Missing PostHog/Stripe/Google → graceful no-op or demo mode.
- No runtime network calls for fonts, icons, or charts.
- No `any` in the sim. No `// @ts-ignore` without a comment explaining the lie.
- Deterministic seeds in tests. No `Math.random()` anywhere outside `rng.ts`.
- Every interactive element does something real. A dead button is a bug, not a placeholder.
- Kill the app if a page has a console error, hydration warning, or layout shift > 0.1.

---

## 15. Build phases and definition of done

### Phase 0 — Spec lock (now)
`prompts.md` → feedback → `prd.md`, `technical_design.md`, `data_schema.md`, `features.md`, `design.md`, `marketing.md`, `test.md`, `todolist.md`.

### Phase 1 — Foundation (week 1)
Scaffold, tokens, fonts, layout shell, sidebar, shift bar, command palette shell, UI primitives, world seed (280 nodes / 2,240 GPUs), sim engine core (clock, RNG, utilization, temp, power), Mission Control with live KPIs and fleet pulse.
**DoD:** dashboard moves on its own, no fake numbers, no console errors, 60fps on an M1.

### Phase 2 — Fleet depth (week 2)
Fleet racks/table/topology, node drawer, GPU popovers, alerts, event feed, cluster detail, filters, search.
**DoD:** every node reachable and inspectable; drain/cordon work and persist across refresh; 280 nodes render without jank.

### Phase 3 — Workloads & capacity (week 3)
Scheduler, queues, job detail, submit + wait estimate, capacity forecast, freeing-soon, fragmentation, teams/quotas, what-if planner.
**DoD:** a submitted 256-GPU job gets a believable wait and actually starts when capacity frees; preemption affects the right job.

### Phase 4 — Incidents, fabric, power (week 4)
Incident board + room, timeline, blast radius, runbook linkage, fabric topology + link diagnostics, power/cooling, telemetry builder.
**DoD:** an injected XID/IB event creates an incident with correct blast radius and a resolvable flow; postmortem drafts.

### Phase 5 — Academy & shifts (week 5)
Shift engine, objective verifiers, 12 shifts (Tiers 0–2), scoring, hints, debrief, handoff generator, shift log, runbook library (18).
**DoD:** 12 shifts playable start-to-finish with correct scoring and persistence; 5 free, 7 locked.

### Phase 6 — Accounts, paywall, analytics (week 6)
Auth, demo cookie, onboarding, Postgres + migrations, entitlement gating, Stripe checkout/webhook/portal, PostHog, pricing page.
**DoD:** free user hits the wall at shift 6; Stripe test-mode purchase unlocks; entitlement survives refresh; webhook is idempotent.

### Phase 7 — Curriculum completion (week 7)
Remaining 28 shifts, certifications, team analytics (basic), landing page polish, demo tour, empty/error states, a11y pass, mobile pass.
**DoD:** 40 shifts, 3 certs, WCAG AA audit clean, 390px usable.

### Phase 8 — Production readiness (week 8)
Containerfile (Podman), AlmaLinux notes, health check, env docs, seed/reset scripts, e2e smoke, load sanity, runbook for deploy, `instructions.md`.
**DoD:** `podman build` + `podman run` works; app healthy behind a reverse proxy; logs sane; secrets documented.

**Global DoD:** no dead controls; no lorem ipsum; no TODO in user-visible copy; no console errors; keyboard-complete; every chart has an accessible table; every action has a toast or visible state change; `todolist.md` current.

---

## 16. Anti-goals (do not build these)

- A course player with videos and quizzes. The console *is* the lesson.
- A generic admin dashboard with a GPU theme. If it could be a CRM with different labels, it's wrong.
- A fake AI assistant that "explains" things in chat. Hints come from a character with a point of view, not a chatbot.
- Decorative 3D, glassmorphism, neon gradients, animated particles everywhere.
- A world map with glowing dots. We are not a network operations center screensaver; use topology that means something.
- Real SSH, real Kubernetes, real Prometheus. The simulation is the product; fidelity of *concepts* over fidelity of plumbing.
- Gamification that infantilizes: no confetti, no cartoon mascots, no "streak freeze" upsells.
- A dashboard that lies. Every number must trace to a model the user can inspect.

---

## 17. Prompts for coding agents

Use these in order. Each assumes the docs are read first. Keep context small; don't dump the whole spec into every prompt.

### P1 — Foundation & design system
> You are building GOODPUT, a GPU fleet-operations simulator. Read `prompts.md` §§6, 8, 11, 14 and `design.md`. Scaffold Next.js 16 + TS + Tailwind v4 on port 3025. Implement the app shell (sidebar, shift bar, responsive nav), design tokens, and 20 UI primitives (Button, IconButton, Card, Panel, Table, Tabs, Chip, Dialog, Drawer, Toast, Field, Select, Tooltip, Skeleton, EmptyState, Stat, Sparkline, Progress, SegmentedControl, CommandPalette shell). Build the world seed for 5 clusters / 280 nodes / 2,240 GPUs with deterministic IDs. Build the sim clock + RNG + metrics ring buffers and a live Mission Control KPI rail. No chart library. No placeholder lorem. Definition of done: dashboard ticks at 1 Hz, 60fps, zero console errors, works at 390px.

### P2 — Fleet & node operations
> Read `prompts.md` §§7.3, 8.6 and the entity types. Build `/fleet` (racks/table/topology), node drawer, GPU popovers, search, filters, and drain/cordon/reset actions that mutate the sim store and write to the action log. Virtualize the table. Add the cluster detail route. Every action confirms with a computed blast radius. Definition of done: can find, inspect, drain, and return a node; state survives refresh; 280-node wall is smooth.

### P3 — Scheduler, queues, capacity
> Read `prompts.md` §§7.4, 7.5, 8.4 (scheduler). Implement the job lifecycle, priority + fairshare + gang scheduling + backfill + preemption, queue reason codes, submit-with-estimate, job detail, capacity forecast, freeing-soon, fragmentation, what-if planner, and teams/quotas. The wait estimate must come from the scheduler, not a formula in the component. Definition of done: 50 seeded jobs behave believably for 30 sim minutes; preemption picks the right victim; invariants hold.

### P4 — Incidents, fabric, power, telemetry
> Read `prompts.md` §§7.6–7.9. Build the incident board and room, timeline, blast radius, runbook side panel, resolve → postmortem draft. Build fabric topology with link diagnostics, power/cooling with caps and thermal maps, and the telemetry query builder with a real metric catalog. Wire failure injection: XID 79, XID 48, NVLink CRC, IB flap, thermal excursion, checkpoint storm. Definition of done: each injected fault produces the right alert → incident → diagnosis path.

### P5 — Academy & shifts
> Read `prompts.md` §§9, 12. Build the shift runtime: load a shift definition, seed the sim, run the script, evaluate objective predicates each tick, track actions, score, debrief, and generate the handoff note. Implement `/academy`, `/academy/[shift]`, `/runbooks`, `/runbooks/[slug]`, `/log`, `/log/[id]`. Author 12 shifts (Tiers 0–2) with real tickets and verifiable objectives. Definition of done: 12 shifts playable, scored, persisted locally; 5 free, 7 locked.

### P6 — Accounts, paywall, analytics, deploy
> Read `prompts.md` §§10, 14. Add Auth.js Google + demo cookie, onboarding, Postgres schema/migrations from `data_schema.md`, entitlement checks on the server, Stripe Checkout + webhook + portal, PostHog events, pricing page. Then containerize for Podman on AlmaLinux with a health endpoint and env documentation. Definition of done: free user is gated at shift 6; test-mode checkout unlocks Pro; webhook is idempotent; `podman run` serves the app.

### Rules for every agent
- Read the relevant doc sections before writing code.
- Do not invent entities, metrics, or copy that contradict the seed or voice.
- Do not add dependencies without a line in `product_logs.md` explaining why.
- Do not ship a button that doesn't work.
- Run the typecheck, the engine tests, and a manual pass at 1440 and 390 before saying done.

---

## 18. Decisions I need from you

Answer these and I'll write the remaining docs against them.

1. **Name & look.** `GOODPUT` + "Cold Aisle" (ink canvas, sodium amber, mono telemetry) — or keep exploring names (`FABRIC`, `RAIL 8`, `MTTF`)? The name sets the whole tone.
2. **v1 scope.** Full 13-tab console + 40-shift engine, or a tighter v1 (9 tabs, 12 shifts) and expand after? I recommend building all 13 routes but authoring 12 shifts first.
3. **Free tier.** 5 free shifts + read-only fleet (recommended), 8 free (all of Tier 0–1), or 3 free + sandbox?
4. **Stack.** Next.js 16 + TypeScript + Tailwind + hand-built SVG charts, client-side deterministic engine, Next API for auth/billing (recommended) — or something else?
5. **Fictional company.** "Meridian AI" with POTOMAC / TAHOE / LIFFEY and clusters BULL RUN / OCCOQUAN / DONNER / RUBICON / SHANNON. Good, or do you want different naming?
6. **Realism dial.** Real DCGM metric names, real XID codes, real Slurm semantics (my strong preference) — or softened/generic names to avoid vendor-specificity?

---

## Appendix A — Glossary (used consistently in-product)

| Term | Meaning |
|---|---|
| **GPU** | Graphics processing unit. Here: an H100/H200/A100/B200 accelerator. |
| **Node** | One server: 8 GPUs, 2 CPUs, RAM, NICs, BMC. The unit of scheduling and failure. |
| **Rack** | 4–8 nodes plus power/network. The unit of power and cooling. |
| **Pod / scalable unit** | 8 nodes sharing a leaf switch group. The unit of fabric locality. |
| **NVLink / NVSwitch** | GPU-to-GPU interconnect inside (and across, for NVL72) a node. |
| **InfiniBand (IB) / rail** | Backend fabric for cross-node collectives. Rail-optimized = GPU N on every node shares a rail. |
| **NCCL** | NVIDIA's collective communication library; all-reduce is the training hot path. |
| **XID** | NVIDIA's GPU error code. XID 79 = fell off the bus; 48 = double-bit ECC; 74 = NVLink; 63/64 = row remap. |
| **ECC / row remap** | Error correction in HBM; row remapping retires bad memory rows. |
| **DCGM** | NVIDIA's GPU telemetry/diagnostics stack; metrics are named `DCGM_FI_DEV_*`. |
| **BMC / Redfish** | Out-of-band management controller and its REST API. |
| **Gang scheduling** | All-or-nothing allocation of a distributed job's GPUs. |
| **Fairshare** | Scheduler policy that tracks historical usage and rebalances capacity over time. |
| **Backfill** | Letting small jobs run in gaps without delaying the queue head. |
| **Preemption** | Killing/requeueing a lower-priority job to start a higher-priority one. |
| **Checkpoint** | Periodic model state save; the unit of lost work. |
| **Goodput / ETTR** | Productive training time ÷ available wall-clock time. |
| **MFU** | Model FLOPs utilization — efficiency of the math. |
| **MTTF** | Mean time to failure; shrinks roughly 1/N with GPU count. |
| **PUE** | Power usage effectiveness — total facility power ÷ IT power. |
| **Burn-in** | Stress-testing new hardware before production. |
| **Canary** | Small early rollout of a firmware/driver/config change. |
| **RMA** | Return merchandise authorization — vendor repair/replacement. |
| **Drain / cordon** | Evacuate a node / stop scheduling on it. |
| **SEV1–4** | Incident severity ladder. |
| **Blast radius** | Everything affected by a failure or action. |

## Appendix B — Research anchors

These are the public sources the simulation's numbers and failure modes are calibrated against. They're also the reading list hidden in the curriculum.

- Meta FAIR, *Revisiting Reliability in Large-Scale Machine Learning Research Clusters* (2024) — 4M jobs, 150M A100 GPU-hours; failure taxonomy, MTTF decay, ETTR, health checks every 5 min, preemption after 2h: [arxiv.org/abs/2410.21680](https://arxiv.org/abs/2410.21680)
- Meta, *MAST: Global Scheduling of ML Training across Geo-Distributed Datacenters at Hyperscale* (OSDI '24) — oversubscription, preemption, GPU demand/supply per region: [USENIX OSDI '24](https://www.usenix.org/conference/osdi24/presentation/choudhury)
- NVIDIA, *DGX H100 / SuperPOD* — 8-GPU nodes, NVLink Switch System, 32 nodes / 256 GPUs per scalable unit: [nvidianews.nvidia.com](https://nvidianews.nvidia.com/news/nvidia-announces-dgx-h100-systems-world-s-most-advanced-enterprise-ai-infrastructure)
- NVIDIA, *DCGM Exporter metrics* — real field names for temperature, power, XID, ECC, NVLink CRC: [github.com/NVIDIA/dcgm-exporter](https://github.com/NVIDIA/dcgm-exporter/blob/main/etc/dcp-metrics-included.csv)
- NVIDIA, *GPU Debug Guidelines* — XID meanings and recommended actions: [docs.nvidia.com](https://docs.nvidia.com/deploy/gpu-debug-guidelines/)
- NVIDIA, *Base Command Manager* — provisioning and cluster management from a few nodes to hundreds of thousands: [nvidia.com](https://www.nvidia.com/en-us/data-center/base-command/manager/)
- NVIDIA, *UFM / SHARP* — fabric telemetry, link health, congestion, SHARP trees: [docs.nvidia.com](https://docs.nvidia.com/networking/display/nvidia-ufm-enterprise-user-manual-v6-22-1.1.pdf)
- Kubernetes GPU orchestration at multi-thousand-node scale — gang scheduling, Kueue/Volcano, etcd limits: [introl.com](https://introl.com/blog/kubernetes-gpu-orchestration-multi-thousand-clusters)
- Google, *Runtime Goodput* and cluster validation (gpu-burn, NCCL all-reduce, HPL) — acceptance testing patterns.

---

*End of v0.1. The fleet is waiting.*
