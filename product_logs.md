# GOODPUT — Product Logs

**Format:** newest first. Every entry has a date, what happened, why, and what changed. Decisions get a `DEC-` id. Assumptions get an `ASM-` id. Bugs get a `BUG-` id. This is not a changelog of commits; it's the memory of the product.

---

## 2026-12-02 — Session 4: three operator features

### What shipped

**1. Universal entity search (`⌘K`).**
The command palette now searches live nodes, running/pending jobs, incidents, runbooks, and shifts, not just screens and actions. Results deep-link:
- node → `/fleet?node=…` opens the drawer
- job → `/jobs?job=…` selects the row
- incident/runbook/shift → the entity page
Entity matches rank above generic actions so typing `n041` does not accidentally drain it. Locked content still routes to the paywall.

**2. Risk radar.**
An explainable 0–100 risk score per node, computed from XID, uncorrectable ECC, row remaps, PCIe replay, NVLink CRC, temperature, inlet, state, and firmware drift. Every point has a human-readable reason and recommended action. Mission Control shows the top five; Fleet has an **At risk** filter and risk dots on node tiles. Deliberately heuristic, labeled as such.

**3. Shift brief.**
One-click operations summary generated from live state: headline, util/free/p95/power, top risks, open incidents, queue head, and three next actions. Copy is Slack-ready. This is the artifact an operator actually sends at handover.

### Decisions

**DEC-019 — Search the fleet, not just the app.**
A command palette that can only navigate is a menu. A command palette that finds the exact node is an operator tool.

**DEC-020 — Risk must be explainable.**
“87% chance of failure” without reasons is astrology. Every score shows its evidence and a next action. The UI says “heuristic, not a prophecy.”

**DEC-021 — The brief is the product.**
The dashboard is for the operator; the brief is for the team. If the app cannot produce a credible handoff, it has not finished the shift.

### Verification

- `npm test` — 9/9 (added risk heuristic invariants).
- `node scripts/e2e-features.mjs` — risk radar, brief drawer, node search deep-link, job search deep-link, at-risk filter.
- Full 9-flow suite + build + smoke pass.

---

## 2026-12-02 — Session 3: audit, polish, robustness

### What happened

- Audited every console screen at 1440 and 390 in both themes with Playwright screenshots, plus tablet widths (768/1024/1280).
- Rebuilt the Fleet default view as **pod groupings** (8 nodes each, 35 pods) with short node IDs, cluster context, pod power, and hottest GPU.
- Added **interactive charts** everywhere it matters: crosshair, hover tooltip, per-series values, start/end axis labels. Fixed the power chart scale (`min=0`) and Mission Control’s stacked total semantics.
- Added **focus traps** (Tab wrap, Escape, focus restore) to the node drawer, command palette, tour, drain confirm, submit-job dialog, and incident resolve.
- Added **filters/search** to Jobs (all/running/pending + text) and Incidents (severity + text), counts, and selected-row states.
- Added **light mode** (Cold Aisle → Lights On) with persisted theme, inline pre-paint script, settings + shift-bar toggles, and light-specific LED/heat/chart tokens.
- Fixed **fabric consistency**: rail 3 is now degraded at the data layer (-12.1 BER), the heatmap and header agree, and the topology lost its broken node dots.
- Fixed **health semantics**, **contiguous capacity blocks**, **power-cap defaults per GPU class**, **submit-job estimates**, and **honest “12 live / 40 planned”** copy.
- Added basic **security headers**, visibility-based sim pause, tick error isolation, and a visible sim-fault banner.
- Added tests: 8 engine/content tests, 8 Playwright flows including theme, focus trap, chart hover, and mobile public pages.

### Decisions

**DEC-015 — Pods are the default fleet view.**
A flat 280-tile wall is impressive once and useless twice. Pods of 8 match the hardware/fabric model and make a node findable by cluster → pod → node.

**DEC-016 — Charts are interactive, not decorative.**
Every chart now answers “what was the value at this point?” with a crosshair and tooltip. A dashboard that cannot be interrogated is a poster.

**DEC-017 — Light mode is a first-class theme.**
Warm paper, burnt amber, darker status colors, light LED variants. It is not an inverted dark theme. Theme persists and applies before paint.

**DEC-018 — Honest inventory in paid copy.**
Pro says 12 shifts live + 28 shipping. Certifications are marked shipping. The 100-hour claim remains the target, not a current fact.

### Bugs found and fixed

- **BUG-09** — Fleet node IDs truncated to `bullrun-...` inside pod tiles. Now short IDs (`n001`) with the full ID in the title/aria label.
- **BUG-10** — Power chart line sat on the floor because `AreaChart` defaulted `min` to the data minimum. `min=0` for power.
- **BUG-11** — Fabric rail 3 looked degraded in the heatmap but the data said -13.4. Seeded rail 3 at -12.1 and removed the synthetic offset.
- **BUG-12** — “40 shifts” in paid copy while only 12 were playable. Copy now says 12 live / 28 shipping.
- **BUG-13** — No focus traps; keyboard users could tab behind drawers/dialogs. Added a shared `useFocusTrap`.
- **BUG-14** — Selected job row was invisible in light mode (`raised` = white). Now uses `overlay`.
- **BUG-15** — Settings claimed progress syncs to the account DB. It doesn’t yet; copy corrected.
- **BUG-16** — `next.config` dev indicator appeared in screenshots; disabled.

### Verification

- `npm run typecheck`, `npm run build` — pass.
- `npm test` — 8/8.
- `npm run validate:data` — pass.
- `npm run smoke` — pass.
- Playwright: demo→handoff, XID 79 95/100, paywall, mobile 390, public mobile, palette/chords, theme persistence, focus/hover — pass.
- Tick benchmark p95 ~1.3ms remains.

### Next

- 28 more shifts, certifications, Postgres progress sync, live Google/Stripe, Podman verification, CSP/HSTS, full axe audit.

---

## 2026-12-02 — Session 2: built the console

### What happened

- Scaffolded Next.js 16.4.6 + React 19 + TypeScript strict + Tailwind 4 on port 3025.
- Built the "Cold Aisle" design system (tokens, Instrument Sans + JetBrains Mono, led/panel/table/button primitives, hand-built SVG charts).
- Built the deterministic engine: seeded RNG with independent streams, 2,240 GPUs, 280 nodes, 6 clusters, 6 teams, job lifecycle, gang allocation, priority/fairshare scheduling, thermal/power model, XID/ECC/NVLink/IB/PSU faults, health-style alerts, incidents, metrics ring buffers, action log.
- Built 13 console routes: Mission Control, Fleet, Jobs & Queues, Capacity, Incidents (board + room), Fabric, Power & Cooling, Telemetry, Academy, Runbooks (library + detail), Shift Log, Teams & Quotas, Settings.
- Authored 12 shifts (Tiers 0–2) with scripts, objectives, hints, debriefs; 18 runbooks (6 free); handoff generator.
- Added demo cookie, Google OAuth flow, signed session cookie, entitlement gating, dev Pro unlock, Stripe checkout/sync/webhook path, PostHog wrapper, health endpoint, guided tour.
- Added Postgres migration + seed scripts, Containerfile, `.containerignore`.
- Verified: build, typecheck, 7 engine tests, data validation, HTTP smoke, Playwright demo→shift→handoff, XID 79 diagnosis flow, mobile 390px, screenshots.

### Decisions

**DEC-011 — Simulation stays client-side.**
The engine is deterministic and can run 600 ticks at ~1.1ms average / 1.3ms p95. Server-side simulation would add cost and latency for no benefit at this scale. The server owns access, entitlement, billing, and (eventually) progress.

**DEC-012 — Progress is local for v1.**
Shift progress and handoffs live in `localStorage`. Postgres schema and migration scripts exist, but the app does not require a database to be fully usable. This matches the "no database for now" brief and keeps demo mode honest.

**DEC-013 — Dev-only Pro unlock.**
Stripe is coded but unconfigured locally, so pricing uses a signed plan cookie behind `NODE_ENV !== production`. It is clearly labelled `DEV` and disabled in production. The real checkout/sync/webhook path remains.

**DEC-014 — Keep the 12-shift launch scope.**
The 28 remaining shifts are content, not architecture. Shipping 12 excellent shifts and a working engine is worth more than 40 thin ones. Tiers 3–7 are signposted in the Academy as locked/planned.

### Bugs found and fixed

**BUG-01 — Stacked area charts drew bowties.**
The base of each layer was traversed left-to-right instead of right-to-left, so the polygon self-intersected. Fixed by reversing the base points; the fleet pulse now stacks correctly and sums to fleet utilization.

**BUG-02 — Template literals in shift briefs broke the build.**
Raw backticks around job names terminated the `brief` template string. Escaped them, and added `validate:data` coverage for content integrity.

**BUG-03 — Badge In required a specific node.**
The orientation shift asked for "a node in BULL RUN" but its objective hard-coded `bullrun-n041`, so inspecting `n001` failed. Added `inspect-count` and made the objective generic. The shift now scores 100/100 for a correct run.

**BUG-04 — Stale memos in Jobs, Capacity, Teams, Fabric.**
`useMemo` keyed on array identity missed in-place simulation updates, so chargeback and queue views drifted from the cards. Added `state.version` to every memo that reads mutable sim state.

**BUG-05 — Power history and live model disagreed.**
Seeded history assumed ~3.3 MW; the model produces ~1.8 MW. Recalibrated history, warmed the thermal model for 45 ticks before first paint, and aligned site contracts (6 / 6.5 / 2.5 MW) so gauges are meaningful.

**BUG-06 — Pricing Pro button was a dead end without Stripe.**
It posted to a checkout route that redirects back with no explanation. Dev now shows "Unlock Pro locally" and posts to the dev unlock; production still requires real Stripe config.

**BUG-07 — Tour intercepted e2e clicks.**
The guided tour auto-opened over the console during tests. Tests now seed the "seen" flag; real users still get the tour once.

**BUG-08 — Fabric topology rendered node dots as a broken line.**
Replaced the ad-hoc node row with a clean spine → leaf → rail diagram and pod counts.

### Assumptions validated

- Engine tick p95 is ~1.3ms for 2,240 GPUs, well under the 4ms budget.
- 280-node fleet renders in the browser without virtualization at 1Hz; no jank observed in Playwright.
- Playwright flows confirm shift completion, scoring, handoff persistence, paywall gating, and mobile layout.

### Open items

- 28 shifts + certifications.
- Postgres progress sync and team analytics.
- Real Google/Stripe credentials and live-mode verification.
- Podman deploy on AlmaLinux.
- Expert review of XID/runbook content.
- Focus traps and a full axe pass.

---

## 2026-12-02 — Session 1: research, spec, decisions

### What happened

- Read workspace rules (`agents.md`): one app per folder, shared Postgres server with per-app databases, Google auth, paywall, Stripe, PostHog, demo/walkthrough, `npm run dev`, Podman/AlmaLinux in prod, no design copying.
- Read `braindump.md`: multi-region, 50–150 GPUs per cluster, states, temperature, underperformers, energy, usage/free time, team allocation.
- Researched public material on AI fleet operations:
  - Meta FAIR, *Revisiting Reliability in Large-Scale ML Research Clusters* (4M jobs, 150M A100 GPU-hours). Key inputs: failure taxonomy, health checks every 5 minutes, preemption only after 2 hours, 7-day max lifetime, 83–85% utilization, MTTF 7.9h at 1,024 GPUs, ETTR.
  - Meta MAST (OSDI '24): oversubscription and preemption across geo-distributed clusters.
  - NVIDIA DGX H100 / SuperPOD: 8-GPU nodes, NVLink Switch System, 32-node scalable units.
  - NVIDIA DCGM Exporter: real metric names (temperature, power, XID, ECC, NVLink CRC, PCIe replay).
  - NVIDIA GPU Debug Guidelines: XID semantics.
  - NVIDIA UFM/SHARP: fabric telemetry and link health.
  - Kubernetes at multi-thousand-node scale: gang scheduling, Kueue/Volcano, etcd limits.
- Wrote `prompts.md` (11.6k words) as the master spec: pitch, audience, 100-hour competency model, Meridian AI world, 13 screens, deterministic simulation, 40-shift curriculum, design language, voice, stack, phases, agent prompts, research anchors.
- Asked the founder four blocking questions. All four answered with the recommended option.
- Wrote the full doc set: `prd.md`, `technical_design.md`, `data_schema.md`, `design.md`, `features.md`, `todolist.md`, `marketing.md`, `instructions.md`, `product_logs.md`, `test.md`, `README.md`.

### Decisions

**DEC-001 — Product name: GOODPUT.**
Chosen over FABRIC and RAIL 8. It is the metric that matters (effective training time ratio / productive work), it is insider without being obscure, and it gives the product a thesis instead of a theme. Adjective risk: sounds like a consultancy; mitigated by the console and the voice.

**DEC-002 — Visual direction: "Cold Aisle."**
Ink canvas, sodium-amber accent, Instrument Sans + JetBrains Mono, hand-built SVG, 6px radii, no gradients. Deliberately not the green-black + lime aesthetic used by the sibling container app. Amber = work light/LED/thermal, not "AI purple." Dark-only for v1; tokens structured for a later light theme.

**DEC-003 — Learning model: shifts, not lessons.**
Every lesson is a seeded, timed, scored scenario inside the real console. Tickets are the lesson brief; the handoff note is the artifact. This is the core differentiator and the reason the app can claim "learning by doing" honestly.

**DEC-004 — 13 tabs, 12 shifts at launch.**
Breadth of console, depth of curriculum in waves. All 13 routes exist at launch; 40 shifts complete by Phase 7. Free tier: 5 shifts (all of Tier 0 + two Tier 1).

**DEC-005 — Stack: Next.js 16 + TypeScript + Tailwind 4 + custom SVG.**
Client-side deterministic engine for latency and cost; Next API for auth, entitlement, billing, progress. No chart library, no state library, no ORM. Rationale in `technical_design.md` §2.2 and §15.

**DEC-006 — Real terminology.**
Real DCGM metric names, real XID codes, real Slurm semantics, real topology concepts. Softening them would lose the audience we're targeting and make the sim unteachable. Sources are cited in `prompts.md` Appendix B.

**DEC-007 — Fictional company: Meridian AI.**
Sites POTOMAC (Ashburn), TAHOE (Reno), LIFFEY (Dublin); clusters BULL RUN, OCCOQUAN, DONNER, RUBICON, SHANNON. Avoids naming real employers, keeps the world consistent for content authoring.

**DEC-008 — 100-hour claim, honestly framed.**
The certificate says "100 hours of simulated fleet operations," not "expert." The curriculum is modeled on a first 90 days, not a Staff SRE. Overclaiming would destroy trust with the exact people we want.

**DEC-009 — 5 free shifts + read-only fleet.**
Enough to feel the loop and hit the paywall with context, not enough to finish a tier. Demo requires no email.

**DEC-010 — No AI chatbot.**
Hints come from a fictional staff engineer ("the greybeard") with authored, Socratic copy. A generic chat assistant would undercut the realism and the learning design.

### Assumptions

**ASM-001 — Audience will accept a simulated fleet.**
They care about causal behavior and correct terminology, not real SSH. Validate with 10 expert reviews before launch.

**ASM-002 — 20–35 minute shifts fit the audience.**
If completion drops below 60%, shorten the opening shifts before adding content.

**ASM-003 — Teams will pay for onboarding, not entertainment.**
Team tier messaging leads with ramp time and safe practice, not badges.

**ASM-004 — Browser performance is sufficient.**
2,240 GPUs with ring buffers and selectors should tick under 4ms on an M1. If not, canvas fallback for the LED wall is planned.

**ASM-005 — Postgres is not needed for the sim.**
Only identity, entitlement, progress, and logs. This keeps hosting cheap and the app resilient.

### Risks opened

- **R-01** Simulation credibility with experts. Mitigation: expert review, sources, real failure taxonomy.
- **R-02** Content authoring is the critical path, not code. Mitigation: shift schema, authoring guide, 12 first.
- **R-03** 13-tab scope. Mitigation: phase gates, core loop first.
- **R-04** Paywall trust. Mitigation: 5 free, visible curriculum, no dark patterns.
- **R-05** Performance of the node wall. Mitigation: virtualization, containment, canvas fallback.
- **R-06** Google OAuth / Stripe setup blocks dev. Mitigation: demo mode and no-op stubs.

### Open questions

- Q1: Gate Fabric/Power/Telemetry at launch, or keep them free and gate only shifts? (Leaning: gate depth at Pro, keep Mission Control/Fleet/Jobs free.)
- Q2: Team analytics depth for v1.
- Q3: Certificate verification page in v1 or v1.1.
- Q4: Magic-link email fallback.
- Q5: Annual price $290 vs $249.

### Next

- Validate docs for contradictions.
- Scaffold Phase 1 (shell, tokens, sim core, Mission Control).
- Recruit 3 expert reviewers from the target audience before public launch.

---

## Template for future entries

```md
## YYYY-MM-DD — Session N: <theme>

### What happened
- …

### Decisions
**DEC-0NN — <title>.**
Context. Decision. Consequence. Alternatives rejected.

### Assumptions
**ASM-0NN — <statement>.**
How we'll validate.

### Bugs
**BUG-0NN — <title>.**
Symptom. Cause. Fix. Regression test.

### Metrics
- <what moved, with numbers>

### Next
- …
```

---

## Decision index

| ID | Decision | Date | Status |
|---|---|---|---|
| DEC-001 | Name: GOODPUT | 2026-12-02 | Locked |
| DEC-002 | Design: Cold Aisle | 2026-12-02 | Locked |
| DEC-003 | Shifts as lessons | 2026-12-02 | Locked |
| DEC-004 | 13 tabs, 12 shifts | 2026-12-02 | Locked |
| DEC-005 | Next.js + TS + custom SVG | 2026-12-02 | Locked |
| DEC-006 | Real terminology | 2026-12-02 | Locked |
| DEC-007 | Meridian AI world | 2026-12-02 | Locked |
| DEC-008 | Honest 100-hour claim | 2026-12-02 | Locked |
| DEC-009 | 5 free shifts | 2026-12-02 | Locked |
| DEC-010 | No AI chatbot | 2026-12-02 | Locked |
