# GOODPUT — Product Requirements Document

**Version:** 1.0
**Date:** 2026-12-02
**Status:** Approved for build (Phase 1)
**Owner:** Founder / Product
**Related:** `prompts.md` (master spec), `design.md`, `technical_design.md`, `data_schema.md`, `features.md`, `test.md`

---

## 1. Overview

### 1.1 Problem

AI infrastructure is one of the fastest-growing, least-taught engineering disciplines. Engineers can find courses on Kubernetes, cloud, and ML theory, but almost nothing lets them *operate* a GPU fleet: read DCGM telemetry, triage XID errors, drain nodes without killing a 1,024-GPU training run, manage a gang-scheduled queue, or write an incident handoff that a staff engineer would respect.

The people hiring for these roles cannot verify that a candidate has done the work. The candidates cannot get the work without the job. Existing training is video-heavy, quiz-based, and abstract — it teaches vocabulary, not judgment.

### 1.2 Solution

GOODPUT is a browser-based fleet-operations simulator. The user takes shifts inside a realistic internal console for a fictional frontier lab (Meridian AI): 2,240 GPUs across three sites, live telemetry, a real scheduler model, and scripted incidents. Lessons are tickets, not lectures. Progress is proven by actions and a generated shift handoff, not a quiz score.

### 1.3 Product principles

1. **The console is the curriculum.** No video player. No slide deck.
2. **Every number is causal.** If a chart moves, a model moved it. No decorative data.
3. **Consequence over instruction.** Show the blast radius, then let the user decide.
4. **Fidelity earns trust.** Real DCGM fields, real XID semantics, real Slurm behavior.
5. **Respect the learner.** No infantilizing gamification, no dark patterns, no fake urgency.
6. **The artifact matters.** A shift ends with a handoff note and a score, not confetti.

### 1.4 Goals

| # | Goal | Measure |
|---|---|---|
| G1 | Teach fleet operations by doing | ≥ 80% of Pro users complete ≥ 5 shifts; ≥ 40% complete a tier |
| G2 | Feel like a real internal tool | ≥ 70% of surveyed infra engineers rate realism ≥ 4/5 |
| G3 | Convert free to paid | ≥ 6% free→paid within 14 days (demo-led funnel) |
| G4 | Retain | ≥ 45% month-2 retention for Pro |
| G5 | Deliver a complete v1 | All 13 routes functional, 12 shifts playable, no dead controls |

### 1.5 Non-goals (v1)

- Real cluster connectivity (SSH, Kubernetes, Prometheus). The simulation is the product.
- Model training, notebooks, or code execution.
- Multiplayer / shared incidents in real time.
- Native mobile apps. Responsive web only.
- Marketplace or user-generated shifts.
- SSO/SCIM (Team tier, post-v1).

---

## 2. Users and jobs to be done

### 2.1 Personas

**P1 — The infra-curious engineer (primary, 60%)**
- 2–8 years backend/platform/SRE/ML experience.
- Reads OpenAI/Meta infra blogs; understands ~70%.
- JTBD: "Help me get credible enough to move into AI infra without lying on my resume."
- Success: can explain XID 79, drain a node safely, and describe fairshare in an interview.
- Willingness to pay: $29/mo if it feels like real practice.

**P2 — The team lead (secondary, 25%)**
- Manages 5–40 infra/ML platform engineers.
- JTBD: "Onboard juniors without burning senior time or production capacity."
- Success: assign a path, see who completed what, cut ramp time.
- Willingness to pay: $79/seat/mo, min 5 seats.

**P3 — The career switcher (tertiary, 15%)**
- CS/bootcamp grad or self-taught; Linux-literate, GPU-curious.
- JTBD: "Give me a portfolio and a certificate that means something."
- Success: 100 hours logged, 3 certifications, a shift log they can show.
- Willingness to pay: $29/mo, price-sensitive; free tier critical.

### 2.2 Core user stories

| ID | As a… | I want to… | So that… |
|---|---|---|---|
| US-01 | visitor | enter a live demo without signing up | I can judge the product in 30 seconds |
| US-02 | learner | see fleet health and what needs attention at a glance | I know where to start my shift |
| US-03 | learner | inspect any node's GPUs, temps, and errors | I can diagnose instead of guess |
| US-04 | learner | drain a node with a clear blast-radius warning | I don't kill a training run |
| US-05 | learner | understand why a job is queued and when it will start | I can answer a user's Slack message |
| US-06 | learner | preempt a job and see what work is lost | I make the tradeoff consciously |
| US-07 | learner | find the runbook for an error code | I follow procedure under pressure |
| US-08 | learner | run an incident with a timeline and comms | I learn incident command, not just diagnosis |
| US-09 | learner | get a handoff note at the end of a shift | I have proof of work and a habit |
| US-10 | learner | see my progress toward 100 hours and certification | I know what to do next |
| US-11 | free user | hit a clear, honest paywall | I know exactly what I'm buying |
| US-12 | team lead | assign shifts and see completion | I can run onboarding |
| US-13 | returning user | resume my shift and my fleet state | I don't lose work |

---

## 3. Scope

### 3.1 In scope (v1)

- 13 app routes + landing/pricing/auth/legal.
- Deterministic simulation: 5 clusters, 280 nodes, 2,240 GPUs, 6 teams, jobs, queues, incidents, fabric, power, telemetry.
- 12 authored shifts (Tiers 0–2) at launch; 40 total by Phase 7.
- 18 runbooks; 6 free.
- Scoring, hints, debrief, handoff generation, shift log.
- Demo mode (cookie) + Google auth + entitlement gating.
- Stripe Checkout (Pro monthly/yearly, Team seats) + webhook + portal.
- PostHog analytics + feature flags.
- Postgres persistence for accounts/progress (with dev JSON fallback).
- Responsive down to 390px; WCAG 2.2 AA.

### 3.2 Out of scope (v1)

See §1.5. Also: real-time collaboration, chat, notifications via email/Slack, mobile apps, custom branding, non-English locales.

### 3.3 Launch content

| Content | Launch | Final (Phase 7) |
|---|---|---|
| Shifts | 12 (Tiers 0–2) | 40 |
| Free shifts | 5 | 5 |
| Runbooks | 18 (6 free) | 18 |
| Certifications | 1 (Operator) | 3 |
| Fleet seed | full | full |

---

## 4. Functional requirements

Each requirement has an ID, priority (P0 = launch blocker), and acceptance criteria. The todolist maps to these IDs.

### 4.1 Global shell & navigation

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-001 | Persistent sidebar with 13 destinations, grouped Operate/Learn/Org | P0 | All links resolve; active state is unambiguous; collapses to 64px and persists preference |
| FR-002 | Shift bar with sim clock, speed control, environment pill, alert bell, avatar | P0 | Clock updates every second; speed changes take effect within one tick; bell count matches alerts |
| FR-003 | Demo/prod environment is always visible | P0 | `DEMO` pill on demo sessions; never shown in authenticated prod |
| FR-004 | Command palette (`⌘K` / `Ctrl+K`) with navigation + real actions | P0 | Fuzzy search; arrow/enter navigation; actions execute (not just navigate); escape closes |
| FR-005 | Responsive navigation | P0 | ≥1024 sidebar; 768–1023 icon rail; <768 bottom bar + sheet; no horizontal overflow at 390 |
| FR-006 | Toast system | P0 | Success/error/info; max 3 stacked; auto-dismiss 5s (errors persist); undo where destructive |
| FR-007 | Global error boundary + 404 | P0 | Friendly, in-voice; retry action works; no stack traces in production |

### 4.2 Landing & acquisition

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-010 | Landing page with live mini-fleet, curriculum, pricing, CTA | P0 | Uses the real sim engine (seeded, lightweight); CTA enters demo in one click |
| FR-011 | Demo entry without account | P0 | Sets demo cookie; lands on `/control`; tour available; no email gate |
| FR-012 | Pricing page with Free/Pro/Team/Enterprise | P0 | Comparison table accurate to entitlements; checkout buttons hit Stripe test mode |
| FR-013 | Sign in with Google | P0 | OAuth works when env set; error states handled; demo fallback when unset |
| FR-014 | Onboarding (3 steps) | P1 | Writes background/goal; PostHog event; skip works; resumes if abandoned |
| FR-015 | Legal pages (terms, privacy) | P1 | Real, readable copy; linked from footer and checkout |

### 4.3 Mission Control

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-020 | 8 KPI tiles with live values, deltas, sparklines | P0 | Values derive from sim; click navigates to filtered destination |
| FR-021 | Fleet pulse stacked area (2h, per cluster) | P0 | Updates at 1 Hz; hover tooltip exact; legend filters |
| FR-022 | Attention rail with ack | P0 | Sorted severity/age; ack optimistic + undo; empty state |
| FR-023 | Cluster cards with LED grid | P0 | 5 clusters; health/util/free/hottest; click through |
| FR-024 | Freeing-soon board | P0 | Accurate sim countdown; ≤30 min horizon; job + GPU count |
| FR-025 | Event feed | P1 | Last 20 events; pause on hover; status colors |
| FR-026 | Active shift strip | P0 | Objectives, timer, pause, hint; hidden when no shift |

### 4.4 Fleet

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-030 | Rack view with node tiles and 8 GPU LEDs | P0 | 280 nodes render < 1s; states color+shape coded; hover popover |
| FR-031 | Table view, sortable, filterable, saved views | P0 | Virtualized; filters compose; saved views persist |
| FR-032 | Topology view (pods, rails, NVLink domains) | P1 | Link health encoded; click filters; rail hover highlights GPU index |
| FR-033 | Node detail drawer with 5 tabs | P0 | Overview/GPUs/Sensors/Events/History; all data real |
| FR-034 | GPU-level popover | P1 | Temp, util, mem, power, ECC, XID, job |
| FR-035 | Node actions: cordon, drain, reset GPU, requeue, health check, RMA | P0 | All mutate sim; confirm dialogs show computed blast radius; action logged |
| FR-036 | Search by node/cluster/GPU | P0 | Fuzzy; keyboard; empty state |
| FR-037 | Bulk actions on filtered selection | P1 | Drain N nodes with aggregate blast radius; cannot select offline |

### 4.5 Jobs & queues

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-040 | Partition queue table with reason codes | P0 | Reason codes match scheduler state; tooltip plain English |
| FR-041 | Job detail with gang map, runtime, checkpoint age, goodput | P0 | All values live; restart history; failure attribution |
| FR-042 | Submit job with computed wait estimate | P0 | Estimate from scheduler; shows preemption victim if any |
| FR-043 | Preempt with explicit consequence | P0 | Dialog names victim, GPUs, lost work; confirm executes |
| FR-044 | Hold/release/requeue/cancel | P0 | Each changes state and logs; invalid transitions disabled with reason |
| FR-045 | Fairshare visualization | P1 | Deficit shown per team; explains current priority |

### 4.6 Capacity

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-050 | Supply vs demand forecast | P1 | 7-day horizon; committed vs physical; oversubscription visible |
| FR-051 | Headroom + largest contiguous block | P0 | Computed per cluster; explains why a 256-GPU job waits |
| FR-052 | Freeing-soon departures board | P0 | 60-min horizon; grouped; live |
| FR-053 | Fragmentation map | P1 | Toggle contiguous 8/64/256; accurate |
| FR-054 | Quota burn | P1 | Per team; projected exhaustion |
| FR-055 | What-if planner | P1 | Runs scheduler forward; wait, preemptions, cost, placement |
| FR-056 | Reservations CRUD | P2 | Create/list; conflict warnings; affects scheduling |

### 4.7 Incidents

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-060 | Incident board by status | P0 | Open/Ack/Mitigated/Resolved; SEV/age/owner/TTR |
| FR-061 | Incident room with timeline, signals, blast radius | P0 | Computed blast radius; correlated signals; append-only timeline |
| FR-062 | Runbook side panel with checkable steps | P0 | Steps write to timeline; can trigger actions |
| FR-063 | Comms template + copy | P1 | Pre-filled with incident facts; Slack/email formats |
| FR-064 | Resolve → postmortem draft | P0 | Summary, timeline, root cause, actions; editable; persists to shift log |
| FR-065 | On-call rotation panel | P2 | Current primary/secondary; escalation policy |

### 4.8 Fabric

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-070 | Topology with link health | P1 | Spine/leaf/rail; BER, CRC, flaps; click detail |
| FR-071 | Rail heatmap | P1 | 8 rails × nodes; one-bad-leaf pattern visible |
| FR-072 | NVLink domain health | P1 | Per-node CRC/throughput; NVL72 view for OCCOQUAN |
| FR-073 | NCCL benchmark table | P2 | Expected vs observed busbw; straggler flag |
| FR-074 | Fabric event feed | P1 | UFM-style; ack action |

### 4.9 Power & cooling

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-080 | Site power vs contract | P1 | Gauge + 24h chart; redline alert |
| FR-081 | Rack thermal heatmap | P1 | Inlet/outlet; hover detail |
| FR-082 | Liquid loop panel | P1 | Supply/return, flow, leak sensor; OCCOQUAN + SHANNON |
| FR-083 | Throttle breakdown | P1 | SW power cap, HW slowdown, thermal counts |
| FR-084 | Energy, cost, carbon | P1 | MWh, $, kgCO2e by site/team; live ticker |
| FR-085 | Power cap control with preview | P2 | Est. throughput loss/savings/temp; applies |

### 4.10 Telemetry

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-090 | Query builder (metric, agg, filters, window, group by) | P1 | Renders chart + stats; invalid query shows error |
| FR-091 | Metric catalog with DCGM names, units, ranges | P1 | ≥ 14 metrics; searchable; explains bad values |
| FR-092 | Saved views | P2 | Persist locally; load/delete |
| FR-093 | Accessible table fallback for every chart | P0 | Toggle reveals table with same data |

### 4.11 Teams & quotas

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-100 | Team cards with quota/usage/fairshare/spend | P1 | Live values; click filters |
| FR-101 | Quota editing with impact preview | P2 | Guardrails (capacity, priority inversion); applies |
| FR-102 | Chargeback table + CSV export | P2 | Accurate; client-side download |
| FR-103 | Quota requests approve/deny | P2 | Applies to sim; logged |

### 4.12 Academy & shifts

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-110 | Path map with tiers, status, hours | P0 | 7 tiers; locked/available/in-progress/complete; progress accurate |
| FR-111 | Shift detail with brief, objectives, prerequisites, start | P0 | Start seeds sim and navigates to `/control` with shift strip |
| FR-112 | Shift runtime: clock, script, objectives, grading | P0 | Deterministic; objectives verify; score computed; pause penalty |
| FR-113 | Hints ("Ask the greybeard") | P1 | 3 max; Socratic; −5 each; logged |
| FR-114 | Debrief with score breakdown and what happened | P0 | Dimensions: objectives, sequence, time, blast radius, handoff |
| FR-115 | Handoff note generation + copy | P0 | Markdown + Slack format; editable; saved |
| FR-116 | Shift log list + replay | P1 | Timeline scrub; charts follow; actions listed |
| FR-117 | Certification exam + certificate | P2 | No hints; 85+; verifiable ID |
| FR-118 | Locked content paywall | P0 | 5 free shifts; visible locked cards; checkout CTA; no content leak in HTML/API |

### 4.13 Runbooks

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-120 | Library with domain grouping, lock state | P0 | 18 runbooks; 6 free; search |
| FR-121 | Runbook detail with symptoms/confirm/blast/procedure/rollback/escalation | P0 | Real CLI snippets; copyable; linked XIDs |
| FR-122 | In-shift runbook panel | P1 | Opens without leaving shift; step logging |

### 4.14 Accounts, billing, analytics

| ID | Requirement | Priority | Acceptance |
|---|---|---|---|
| FR-130 | Google auth + demo cookie | P0 | Both paths work; session visible in settings |
| FR-131 | Server-side entitlement checks | P0 | Locked shift content not served; API 403 |
| FR-132 | Stripe Checkout + success page | P0 | Test card completes; entitlement active within 5s |
| FR-133 | Stripe webhook (idempotent) | P0 | Replay safe; subscription cancel downgrades at period end |
| FR-134 | Customer portal link | P1 | Opens Stripe portal |
| FR-135 | PostHog events + flags | P1 | Events listed in `technical_design.md`; no-op without key |
| FR-136 | Settings: profile, sim, data reset, sign out | P0 | Reset requires typed confirmation; clears local state only (not progress unless confirmed) |
| FR-137 | Progress persistence | P0 | Survives refresh; syncs when authenticated; local otherwise |

---

## 5. Content requirements

### 5.1 Launch shifts (12)

| # | Tier | Title | Free | Core skill |
|---|---|---|---|---|
| 1 | 0 | Badge In | ✓ | Fleet literacy, navigation |
| 2 | 0 | The 8-LED Rule | ✓ | Node/GPU states |
| 3 | 0 | Ticket #4412: It's Always the Fan | ✓ | Thermal triage |
| 4 | 1 | Drain, Don't Panic | ✓ | Safe drain, checkpoint awareness |
| 5 | 1 | Queue Yoga | ✓ | Queue reasons, fairshare |
| 6 | 1 | The Cordoned Eight | — | Bulk cordon, maintenance window |
| 7 | 1 | Checkpoint Charlie | — | Checkpoint age, storage storm |
| 8 | 1 | Firmware Drift | — | Version matrix, canary |
| 9 | 2 | XID 79: Fell Off the Bus | — | PCIe/XID correlation |
| 10 | 2 | XID 48: The Double-Bit | — | ECC, reset vs RMA |
| 11 | 2 | Row Remap, Row Remap | — | Row remap thresholds |
| 12 | 2 | Hot HBM | — | HBM vs core temp, throttle |

### 5.2 Runbooks (18)

GPU: XID 79, XID 48, XID 74 (NVLink), XID 63/64 (row remap), thermal excursion, ECC SBE storm, GPU fell off bus recovery.
Fabric: IB link flap, BER degradation, rail failure, NCCL timeout triage, SHARP tree issue.
Scheduler: stuck drain, queue starvation, preemption storm, crash loop.
Storage: checkpoint storm, SlateFS degradation.
Facility: liquid leak, PDU/power event, BMC unreachable.

(That's 19; trim "SHARP tree issue" to 18 or keep 18 by merging.)

### 5.3 Copy standards

All in-world copy follows `prompts.md` §12. Tickets are written by named characters (Priya Raghavan, Dana Okonkwo). Numbers are exact. No exclamation marks in errors. No placeholder names like "John Doe."

---

## 6. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Performance | LCP < 2.0s on desktop broadband; route JS < 250KB gz for `/control`; sim tick < 4ms; chart update < 8ms |
| NFR-02 | Rendering | 280 node tiles + 2,240 LEDs at 60fps; no layout shift > 0.1 |
| NFR-03 | Reliability | No unhandled promise rejections; error boundary on every route; graceful degradation when analytics/billing/auth unset |
| NFR-04 | Accessibility | WCAG 2.2 AA; full keyboard; focus visible; contrast ≥ 4.5:1; reduced motion; screen-reader labels; charts have table fallbacks |
| NFR-05 | Responsive | 390 / 768 / 1024 / 1440 / 1920; no horizontal scroll except data tables |
| NFR-06 | Security | Server-side entitlement; no secrets in client; Stripe webhook signature verification; OAuth state/PKCE; CSP-friendly (no eval) |
| NFR-07 | Privacy | Only email/name/avatar from Google; no PII in analytics; data export/delete documented |
| NFR-08 | Determinism | Same seed + actions = same result; no `Math.random()` outside the seeded RNG |
| NFR-09 | Persistence | Sim progress survives refresh; server sync when authenticated; local fallback without account |
| NFR-10 | Compatibility | Latest Chrome, Safari, Firefox, Edge; Safari 17+; no IE |
| NFR-11 | Observability | `/api/health` returns build + DB + stripe config status; structured server logs |
| NFR-12 | Deployability | Builds and runs in Podman on AlmaLinux; single process; env-documented |

---

## 7. Success metrics

**Activation:** demo enter → first shift start within 10 min ≥ 55%.
**Learning:** median shifts per active learner per week ≥ 2.5; tier completion ≥ 40%.
**Conversion:** paywall view → checkout ≥ 4%; demo → paid within 14 days ≥ 6%.
**Retention:** D7 ≥ 30%, D30 ≥ 18%, Pro M2 ≥ 45%.
**Quality:** crash-free sessions ≥ 99.5%; support tickets per 100 users < 3/month.
**Business:** 100 paying customers in 6 months; $8k MRR; logo count ≥ 12 teams.

Instrumentation events are defined in `technical_design.md` §9.

---

## 8. Dependencies and risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Simulation feels fake to experts | Medium | High | Expert review pass; real metric names and failure taxonomy; publish sources |
| 13 tabs dilute quality | High | Medium | Ship depth in Mission Control/Fleet/Jobs first; consistent primitives |
| Paywall too early kills trust | Medium | High | 5 free shifts, full demo fleet, visible curriculum |
| Auth/Stripe complexity blocks local dev | Medium | Medium | Demo mode and no-op stubs; env flags; tests |
| Client sim performance | Medium | High | Ring buffers, selectors, virtualization, canvas fallback |
| Content authoring takes longer than code | High | High | 12 shifts first; shift schema + authoring guide; reuse ticket patterns |
| Google OAuth verification delays | Low | Medium | Demo mode works; OAuth app can stay in testing for early users |

**External dependencies:** Google Cloud OAuth credentials, Stripe account + products/prices, PostHog project, Postgres server, domain, VPS with Podman.

---

## 9. Release criteria (v1)

- [ ] All P0 requirements pass acceptance.
- [ ] 13 routes reachable; no dead buttons; no console errors.
- [ ] 12 shifts playable end-to-end; scoring reproducible.
- [ ] 5 free / 7 locked enforced server-side.
- [ ] Demo, Google auth, Stripe test checkout, webhook, portal verified.
- [ ] Postgres migration applies cleanly; JSON fallback works with no DB.
- [ ] Lighthouse: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95.
- [ ] WCAG AA manual audit (keyboard, contrast, zoom 200%, reduced motion).
- [ ] Responsive pass at 390/768/1440.
- [ ] Engine tests green (determinism, invariants, scheduler).
- [ ] `instructions.md` verified from a clean clone.
- [ ] Product logs updated.

---

## 10. Open questions

| # | Question | Owner | Due |
|---|---|---|---|
| Q1 | Do we gate Telemetry/Fabric/Power at launch, or only shifts? | Product | Phase 5 |
| Q2 | Team analytics depth for v1 (seat usage only vs skill breakdown)? | Product | Phase 6 |
| Q3 | Certificate verification hosting (`/c/[id]`) in v1 or v1.1? | Eng | Phase 7 |
| Q4 | Do we support magic-link email auth as a fallback? | Eng | Phase 6 |
| Q5 | Annual pricing discount: $290 (2 months free) or $249? | Founder | Phase 6 |
