# GOODPUT — Features & Backlog

**Version:** 1.0
**Date:** 2026-12-02
**Related:** `features.md` (tier + roadmap), `prd.md` (requirements), `todolist.md` (tasks)

This is the working backlog: what is implemented, what is next, what is deliberately deferred. `features.md` remains the product-level view; this file is the delivery view.

---

## 1. Status legend

`✅ shipped` · `🔨 partial` · `⏳ next` · `💤 later` · `🚫 not doing`

---

## 2. Implemented

| Area | Feature | Status | Notes |
|---|---|---|---|
| Platform | Next.js 16 + TS strict + Tailwind 4 | ✅ | Node 22+, port 3025 |
| Platform | App shell, sidebar, shift bar, mobile nav | ✅ | 13 destinations |
| Platform | Guided tour (5 steps, replay) | ✅ | First-run, localStorage |
| Platform | Command palette with real actions | ✅ | ⌘K / Ctrl K; label-first ranking |
| Platform | Keyboard chords (`g` + c/f/j/a/i/r) | ✅ | Settings cheatsheet |
| Platform | Toasts, dialogs, drawers, skeletons, error/404/loading | ✅ | Undo-less destructive actions; computed blast radius |
| Design | Cold Aisle tokens + typography | ✅ | Instrument Sans + JetBrains Mono |
| Design | 20+ primitives, 8 chart types | ✅ | Hand-built SVG |
| Design | Light + dark themes | ✅ | Persisted; shift bar + settings toggle |
| Design | Interactive charts | ✅ | Crosshair tooltips, axis labels |
| UX | Pod-grouped fleet view | ✅ | 35 pods, 8 nodes each |
| UX | Queue/incident filters + search | ✅ | State/severity chips, text search |
| A11y | Focus traps + Escape | ✅ | Drawers, dialogs, palette, tour |
| Security | Basic hardening headers | ✅ | nosniff, referrer, frame, permissions |
| UX | Universal entity search | ✅ | Nodes, jobs, incidents, runbooks, shifts; deep links |
| Ops | Risk radar | ✅ | Explainable 0–100 node risk + at-risk filter |
| Ops | Shift brief | ✅ | Generated summary, copy-to-Slack |
| Sim | Seeded RNG with named streams | ✅ | Determinism tests |
| Sim | 2,240 GPUs / 280 nodes / 6 clusters | ✅ | 5 prod + staging |
| Sim | Job lifecycle + gang allocation | ✅ | Whole-node jobs |
| Sim | Priority, fairshare, preemption (2h floor) | ✅ | Reason codes |
| Sim | Thermal/power model + throttle | ✅ | Fan lag, 45-tick warmup |
| Sim | XID/ECC/NVLink/IB/PSU faults | ✅ | Correlated, cooldown dedupe |
| Sim | Checkpoint/phase model | ✅ | Storage storm scripted |
| Sim | Alerts + incident auto-open | ✅ | Blast radius computed |
| Sim | Metrics ring buffers | ✅ | Cluster/fleet history |
| Mission Control | 8 KPIs + pulse + attention + cards + freeing + feed | ✅ | Live |
| Fleet | 280-node LED wall / table / topology | ✅ | Search + filters |
| Fleet | Node drawer + GPU detail | ✅ | 5 tabs |
| Fleet | Cordon/drain/return/RMA/reset/requeue | ✅ | Blast radius dialog |
| Jobs | Partitions, queue, reasons, fairshare | ✅ | Submit with estimate |
| Jobs | Job detail, gang map, logs | ✅ | Requeue/preempt/cancel |
| Capacity | Forecast, headroom, freeing, fragmentation, quota burn | ✅ | What-if planner |
| Capacity | Reservations | 🔨 | Local UI, not scheduler-enforced |
| Incidents | Board + room + timeline + comms + resolve | ✅ | Postmortem draft |
| Incidents | On-call panel | ✅ | Static seed |
| Fabric | Topology, link detail, rail heatmap, NCCL | ✅ | UFM-style feed |
| Power | Site gauges, chart, throttles, heatmap, liquid, caps | ✅ | Energy/cost/carbon |
| Telemetry | Query builder, catalog, stats, table, saved views | ✅ | 18 metrics |
| Teams | Quota cards/editor, chargeback CSV, requests | ✅ | Fairshare explainer |
| Academy | 12 shifts, 5 free | ✅ | Tiers 0–2 |
| Academy | Scoring, hints, debrief | ✅ | 5 dimensions |
| Academy | Handoff generation, shift log | ✅ | Markdown + Slack |
| Runbooks | 18 runbooks, 6 free | ✅ | CLI, blast radius, rollback |
| Auth | Demo cookie | ✅ | Free tier |
| Auth | Google OAuth flow | 🔨 | Code complete; needs credentials |
| Billing | Dev Pro unlock | ✅ | Dev only |
| Billing | Stripe checkout/sync/webhook | 🔨 | Code complete; not live-tested |
| Data | Postgres schema + migrate/seed | 🔨 | Scripts run; app progress still local |
| Analytics | PostHog wrapper + events | 🔨 | No-op without key; flags not used yet |
| Ops | `/api/health`, Containerfile, tests, screenshots | ✅ | Podman build unverified (VM) |

---

## 3. Backlog — next 30 days (P0/P1)

### P0 — correctness and launch blockers

| # | Item | Why | Effort | Acceptance |
|---|---|---|---|---|
| B-01 | Wire Postgres progress sync | Team value, cross-device | M | Signed-in runs persist to `shift_progress`; local fallback |
| B-02 | Google OAuth verification | Real sign-in | S | Test account completes flow; session survives refresh |
| B-03 | Stripe live-mode test | Revenue path | S | $29 test subscription, webhook, portal, cancel |
| B-04 | Entitlement from DB (not cookie) | Security | M | `entitlements` lookup on every request; cookie only for demo |
| B-05 | Complete 12-shift expert review | Credibility | M | XIDs/Slurm/commands reviewed by 2 infra engineers |
| B-06 | Podman + AlmaLinux deploy | Production | M | Healthcheck green behind Caddy; rollback tested |
| B-07 | Focus traps + axe pass | WCAG AA | S | Dialogs trap; zero critical axe issues |
| B-08 | Fix progress record sim clock for old runs | Polish | XS | Migration/fallback in log |

### P1 — learning depth

| # | Item | Why | Effort |
|---|---|---|---|
| B-10 | Shifts 13–24 (Tier 3–4) | Scheduling + incident command | L |
| B-11 | Certification exams (Operator) | Proof | M |
| B-12 | In-shift runbook side panel | Learning loop | M |
| B-13 | Shift snapshot/resume across refresh | UX | M |
| B-14 | Debrief timeline replay | Reflection | M |
| B-15 | Chart table fallbacks everywhere | A11y | S |
| B-16 | Team analytics (seat usage, tier completion) | Team tier | M |
| B-17 | Certificate verification page `/c/[id]` | Sharing | S |
| B-18 | Stripe customer portal | Billing hygiene | S |

### P2 — growth and quality

| # | Item | Why | Effort |
|---|---|---|---|
| B-20 | Public curriculum page | SEO/demo | S |
| B-21 | SEO articles (XID 79, DCGM, fairshare) | Acquisition | M |
| B-22 | Referral program | Growth | M |
| B-23 | Email magic-link fallback | Google-blocked orgs | S |
| B-24 | Onboarding goal → path recommendation | Activation | S |
| B-25 | Shareable handoff links | Virality | M |
| B-26 | Daily 5-minute drills | Retention | M |
| B-28 | More chart types (Sankey, topology overlay) | Depth | M |

---

## 4. Backlog — later (v2)

| # | Item | Why | Notes |
|---|---|---|---|
| C-01 | Multiplayer incident rooms (2–4 operators) | Real work is collaborative | Needs server sim or CRDT; big |
| C-02 | Custom fleet import (CSV) | Enterprise training on their topology | Schema + validation |
| C-03 | Scenario editor (no code) | Customer-authored incidents | Content model |
| C-04 | Read-only Prometheus/DCGM bridge | Bridge sim → real | Security/privacy review |
| C-05 | AI debrief coach grounded in action log | Personalized feedback | Must not hallucinate |
| C-06 | Certification proctoring + employer verification | Hiring signal | Partnerships |
| C-07 | Marketplace for shifts | Content moat | Moderation |
| C-08 | Localization (JA/DE/ES) | Market expansion | Content cost |
| C-09 | Mobile-native apps | Convenience | Low priority; web works |
| C-10 | SSO/SCIM | Enterprise | Required for large deals |

---

## 5. Not doing

- Video course library. The console is the product.
- Real SSH/Kubernetes execution. The simulation is the product.
- Crypto/NFT certificates.
- Ads or data sale.
- Fake scarcity/dark-pattern trials.
- Cartoon mascots or confetti.
- A generic AI assistant that answers instead of teaching.

---

## 6. Prioritization rules

1. **P0** correctness/security/data loss/launch blockers.
2. **P0** the core loop: Control → Fleet → Jobs → shift → handoff.
3. **P1** depth that makes the learning real (incidents, capacity, more shifts).
4. **P2** growth, polish, convenience.
5. **Never** new surface area before the core loop is excellent.

---

## 7. Definition of done

- Loading/empty/error/degraded states.
- 1440 and 390 verified.
- Keyboard reachable; labels.
- Analytics event where relevant.
- Test or documented manual check.
- Docs updated (`features.md`, `todolist.md`, `product_logs.md`, this file).
- No dead controls, no console errors.

---

## 8. Release slices

| Slice | Content | Exit criteria |
|---|---|---|
| **0.1 (now)** | 13 routes, 12 shifts, 18 runbooks, demo, paywall | Build/tests/smoke/e2e green |
| **0.2** | Postgres sync, Google, Stripe live, focus traps | Signed-in progress; real checkout |
| **0.3** | Shifts 13–24, Operator cert, team analytics | 24 shifts; cert exam |
| **1.0** | 40 shifts, 3 certs, deploy, a11y audit | Launch checklist |
