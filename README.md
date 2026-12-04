# GOODPUT

**Keep the fleet honest.**

A fleet-operations simulator for AI infrastructure. You join Meridian AI's compute team and operate a live 2,240-GPU fleet across three sites: drain nodes, chase XIDs, run a queue, survive a SEV1, and write the handoff.


![GOODPUT Mission Control — a live 2,240-GPU fleet console](docs/screenshot.png)

---

## What this is

Infrastructure is learned by taking a shift, not watching a course. GOODPUT puts you inside the console a real AI lab would build for itself:

- **13 tabs** — Mission Control, Fleet, Jobs & Queues, Capacity, Incidents, Fabric, Power & Cooling, Telemetry, Academy, Runbooks, Shift Log, Teams, Settings.
- **13 console routes, all functional** — no placeholder screens, no dead buttons.
- **A deterministic simulation** — 280 nodes, 2,240 GPUs, 6 teams, 5 clusters, 3 sites. The queue, thermals, power, fabric, and failures are modeled, not mocked.
- **Real failure modes** — XID 79, XID 48, NVLink CRC, row remap, IB flaps, thermal excursions, PSU events, checkpoint storms.
- **Real semantics** — DCGM fields, Slurm-style gang scheduling, fairshare, 2-hour preemption floor, 7-day max runtime, MTTF/ETTR.
- **12 playable shifts**, 5 free — scored objectives, greybeard hints, debrief, generated shift handoff.
- **Pod-grouped fleet**, interactive charts with crosshair tooltips, filters/search across queues and incidents.
- **Universal search** (`⌘K`) across nodes, jobs, incidents, runbooks, and shifts — deep-links open the entity, not just the page.
- **Risk radar** — an explainable next-24h failure score per node, with reasons and recommended action.
- **Shift brief** — a one-click, Slack-ready operations summary generated from live fleet state.
- **18 runbooks**, 6 free — CLI confirmation steps, blast radius, procedure, rollback, escalation.
- **Demo mode** with no account, Google sign-in, paywall, Stripe checkout path, PostHog events.
- **Hand-built SVG charts** — no chart library, no generic dashboard kit. Light and dark themes, remembered per browser.

The fleet is fictional. The operating model is not.

---

## Screens

| Mission Control | Fleet |
|---|---|
| ![Mission Control](docs/screenshot.png) | ![Fleet](docs/fleet.png) |

**Lights On (light mode):** the same console with the work lights on.

![GOODPUT light mode](docs/light.png)

**Universal search:** `⌘K` finds nodes, jobs, incidents, runbooks, and shifts — and deep-links the entity.

![GOODPUT universal search](docs/search.png)

**Shift brief:** generated from live state, ready to paste into Slack.

![GOODPUT shift brief](docs/brief.png)

---

## Quick start

```bash
npm install
npm run dev
```

Open **http://localhost:3025**. Click **Enter the demo fleet**. No env vars required.

Requirements: Node 22+ (Node 26 tested), npm 10+.

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3025 |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript, strict |
| `npm test` | Engine invariants + shift completion tests |
| `npm run validate:data` | Fleet, shift, runbook, and objective consistency |
| `npm run bench:sim` | Tick benchmark (p95 target < 4 ms) |
| `npm run smoke` | HTTP smoke test against a running server |
| `npm run test:e2e` | Playwright: demo, fleet, shift, paywall, mobile |
| `npm run db:migrate` / `db:seed` | Postgres schema (no-op without `DATABASE_URL`) |

---

## Status

| Phase | Scope | Status |
|---|---|---|
| 0 | Spec + docs | ✅ |
| 1 | Shell, design system, sim core, Mission Control | ✅ |
| 2 | Fleet, node drawer, actions | ✅ |
| 3 | Scheduler, jobs, capacity, teams | ✅ |
| 4 | Incidents, fabric, power, telemetry | ✅ |
| 5 | Academy runtime, 12 shifts, 18 runbooks, handoff | ✅ |
| 6 | Demo auth, paywall, Stripe path, PostHog, Postgres schema | 🔨 (Google needs env; progress is local until DB is wired) |
| 7 | 40-shift curriculum, certifications, team analytics | 🔨 (12/40 authored) |
| 8 | Podman / AlmaLinux deployment | ⏳ |

Verified in this build: `npm run build`, `npm run typecheck`, `npm test` (9/9), `npm run validate:data`, `npm run smoke`, and nine Playwright flows (demo → handoff, XID 79 diagnosis, free-tier paywall, mobile 390px + public pages, command palette/chords, theme persistence, focus-trap/chart-hover, search/risk/brief).

---

## Architecture (short)

- **Next.js 16 App Router**, React 19, TypeScript strict, Tailwind 4.
- **The simulation runs in the browser** — a pure TypeScript engine (`lib/sim/engine.ts`) with a seeded RNG, ring-buffer metrics, a scheduler model, and deterministic snapshots.
- **The server owns access** — session cookies, entitlement checks, paywall gating, Stripe checkout/webhook, health endpoint.
- **No database required in dev** — progress is local. `db/migrations/001_init.sql` + `scripts/migrate.ts` are ready for Postgres.
- **No chart library** — SVG primitives in `components/charts.tsx`.
- **Deployment** — design target is a single Podman container on AlmaLinux behind a reverse proxy.

More detail: [`technical_architect.md`](technical_architect.md), [`technical_design.md`](technical_design.md), and [`data_schema.md`](data_schema.md).

---

## Docs

| File | What it is |
|---|---|
| [`prompts.md`](prompts.md) | Master spec: vision, world, screens, simulation, voice, phases |
| [`prd.md`](prd.md) | Requirements with acceptance criteria |
| [`technical_architect.md`](technical_architect.md) | Architecture map: components, flows, deployment |
| [`technical_design.md`](technical_design.md) | Algorithm-level design: engine, scheduler, deployment |
| [`data_schema.md`](data_schema.md) | Entity types, Postgres DDL, seed contracts |
| [`design.md`](design.md) | "Cold Aisle" design system, components, charts, a11y |
| [`user_stories.md`](user_stories.md) | Personas, journeys, user stories, acceptance |
| [`features.md`](features.md) | Current vs future features, tiers, roadmap |
| [`features_backlogs.md`](features_backlogs.md) | Delivery backlog: shipped, next, later |
| [`todolist.md`](todolist.md) | Every task, done and pending |
| [`marketing.md`](marketing.md) | Audience, channels, pricing, launch plan |
| [`instructions.md`](instructions.md) | Local setup, env, scripts, troubleshooting |
| [`production.md`](production.md) | AlmaLinux + Podman + PostgreSQL production runbook |
| [`product_logs.md`](product_logs.md) | Decisions, assumptions, risks, history |
| [`test.md`](test.md) | Test strategy, invariants, e2e matrix |
| [`tests.md`](tests.md) | Canonical test plan + test case catalog |
| [`security.md`](security.md) | Threat model, OWASP mapping, hardening checklist |

---

## The world (one paragraph)

Meridian AI runs POTOMAC (Ashburn), TAHOE (Reno), and LIFFEY (Dublin). Five production clusters — BULL RUN (H100), OCCOQUAN (GB200 NVL72), DONNER (H100), RUBICON (A100), SHANNON (H200) — plus a staging rack. Six teams (ATLAS, FORGE, PRISM, RELAY, SENTINEL, ORACLE) with quotas that oversubscribe capacity by 11%. You are Infra Ops, L1, badge M-88214.

---

## License

Proprietary. All rights reserved.
