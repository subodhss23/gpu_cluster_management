# GOODPUT — Tests & Test Strategy

> This is the canonical test document required by the workspace. `test.md` contains the same strategy; keep both in sync when the suite changes.

**Version:** 1.0
**Date:** 2026-12-02
**Related:** `technical_design.md` §14, `prd.md` §9, `instructions.md` §12

---

## 0. Verified in this build (2026-12-02)

| Check | Command | Result |
|---|---|---|
| Production build | `npm run build` | Pass (all routes compiled) |
| Strict types | `npm run typecheck` | Pass |
| Engine + content tests | `npm test` | 9/9 pass |
| Seed/shift/runbook consistency | `npm run validate:data` | Pass (2,240 GPUs, 280 nodes, 12 shifts, 18 runbooks) |
| Tick performance | `npm run bench:sim` | avg 1.1ms · p95 1.3ms · max 3.9ms over 600 ticks |
| HTTP smoke | `npm run smoke` | Pass: landing, health, demo, all 13 routes, paywall |
| Demo → Badge In → handoff | `node scripts/e2e-shift.mjs` | Pass 100/100, handoff persisted |
| XID 79 diagnosis shift | `node scripts/e2e-diagnosis.mjs` | Pass 95/100, paywall unlocked for Pro |
| Mobile 390px | `scripts/e2e.mjs` | No horizontal overflow; bottom nav works |
| Console errors | Playwright listeners | 0 |

The targets below remain the bar as the curriculum and team features land. Counts are targets, not current totals.

---

## 1. Philosophy

The simulation is the product, so the simulation gets the most tests. UI tests protect flows, not pixels. Content tests protect the promise: every objective is achievable, every number is consistent, every XID cited exists.

Three rules:

1. **Test the model, not the mock.** The engine runs headlessly in tests with real seeds and real time steps.
2. **Determinism is a feature.** If two runs with the same seed and actions differ, that's a P0 bug.
3. **A shift that can't be completed is a content bug.** Every authored shift has an automated solvability check using a scripted "reference operator" action sequence.

---

## 2. Pyramid

| Layer | Tool | Count target | Runtime |
|---|---|---|---|
| Unit (engine, utils) | `node:test` + `tsx` | 80+ | < 5s |
| Determinism / invariants | `node:test` | 15 | < 10s |
| Content validation | custom script + tests | 1 suite | < 5s |
| Integration (shift runtime) | `node:test` | 12+ | < 20s |
| Component | Playwright | 15 | < 2min |
| E2E | Playwright | 8 flows | < 5min |
| A11y | axe + manual | all routes | weekly |
| Performance | bench + Lighthouse | 3 pages | per PR |

CI runs unit + determinism + content + integration + build on every push. Playwright runs on PRs touching `app/`, `components/`, or `lib/sim/`.

---

## 3. Unit tests

### 3.1 RNG

- Same seed → same sequence.
- Named streams are independent: drawing from `jobs` does not change the next value from `failures`.
- Values in `[0, 1)`.
- Reseeding resets all streams.
- 10,000 draws pass a chi-square sanity check (loose bounds; not a statistical proof).

### 3.2 Scheduler

- **Priority order:** higher score starts first when resources allow.
- **Fairshare:** a team below its share is preferred over an equal-priority team above it.
- **Gang:** a job never starts with fewer GPUs than requested.
- **No double allocation:** a GPU appears in at most one running job.
- **Topology preference:** when equal, jobs pack within a pod before spanning pods.
- **Preemption floor:** a job running < 120 sim minutes is never preempted.
- **Preemption choice:** victim has lower priority than the incoming job.
- **Backfill:** a small job may start early only if it finishes before the head job's estimated start.
- **Reservations:** a reservation blocks overlapping admissions.
- **Requeue:** node failure requeues the job with the same ID and `restartCount + 1`.
- **Terminal states:** completed/failed/cancelled jobs leave the queue and free GPUs.

### 3.3 Thermal / power

- Temp integrates toward target and never jumps discontinuously beyond a bound per tick.
- Power is within `[idle, tdp]` per GPU.
- Throttle triggers at thresholds and clears when temp falls below reset threshold (hysteresis).
- Node power equals sum of GPU + fixed overhead ± tolerance.
- Cluster power equals sum of node power.
- Site power equals IT × PUE.

### 3.4 Failures

- Injected XID 79 sets GPU state and emits exactly one event (after dedupe).
- PCIe correlation fires at configured probability.
- A leaf flap affects all nodes on that rail within 2 ticks.
- Health check fail on a high-severity check moves the node to `repair` and requeues its jobs.
- False-positive health checks are possible but bounded (test with forced RNG).
- Chaos multipliers change event counts in the expected direction (statistical test over 10k ticks).

### 3.5 Metrics

- Ring buffers wrap correctly and keep the last N samples in order.
- Sample timestamps are monotonic.
- No `NaN`/`Infinity` after 10,000 ticks.
- Chart selector returns stable references when unchanged (memoization test).

### 3.6 Scoring

- Objectives sum to 60; total in `[0, 100]`.
- Hints subtract exactly 5 each, floor 0.
- Unnecessary destructive actions apply documented penalties.
- Time bonus never exceeds its 10 points.
- A perfect reference run scores ≥ 95; a do-nothing run scores < 20.

### 3.7 Handoff

- Contains shift id, timestamp, operator, fleet state, incidents, actions, watch items.
- Markdown is valid; Slack mrkdwn conversion escapes `&`, `<`, `>`.
- No `undefined` or empty sections.
- Copy length < 4,000 chars for a normal shift.

---

## 4. Determinism and invariants

### 4.1 Golden test

```
run(seed=20310314, actions=[reference sequence]) for 600 ticks
hash(snapshot) === golden hash
```

The golden hash is regenerated intentionally when the model changes; the diff is reviewed in the PR. A hash change without a model change is a failure.

### 4.2 Invariants (checked every 50 ticks in tests and in dev mode)

| # | Invariant |
|---|---|
| INV-01 | Total GPU count = 2,240 |
| INV-02 | Every GPU belongs to exactly one node |
| INV-03 | Every node belongs to exactly one rack/cluster |
| INV-04 | Allocations are disjoint (no GPU in two jobs) |
| INV-05 | A running job's allocation length = `job.gpus` |
| INV-06 | A running job's nodes are `allocated` |
| INV-07 | Pending jobs appear exactly once in their partition queue |
| INV-08 | Job state transitions follow the state machine |
| INV-09 | ECC counters are monotonic non-decreasing |
| INV-10 | Sim clock is monotonic |
| INV-11 | Incident node/job references exist |
| INV-12 | Alert count ≤ 200 (dedupe/retention works) |
| INV-13 | No `NaN` in any numeric field |
| INV-14 | Snapshot → restore → snapshot produces the same hash |
| INV-15 | Score ∈ [0, 100] |

A failed invariant in dev logs a red banner and a `sim.invariant_failure` analytics event (dev only). In tests it fails the build.

---

## 5. Content validation

`npm run validate:data` and `tests/content.test.ts`:

- Cluster GPU counts = `nodeCount × gpusPerNode`; fleet total = 2,240.
- All `gpuIds` arrays length 8; ids unique and consistent.
- Rack references resolve; pod counts consistent.
- Consumer quota sum = 2,496 (1.11× oversubscription); LATTICE's 32 spares are outside the consumer quota.
- Every shift: unique id, tier 0–7, ≥ 3 objectives, weights sum to 60, `free` matches the launch list, prerequisites exist, runbook slugs exist.
- Every objective `checkId` is registered; params validate against its schema.
- Every script event type is known; `atSimMin` strictly increasing per shift.
- Every shift is solvable by its reference action sequence (`tests/shifts.test.ts`).
- Every XID referenced in copy exists in the XID catalog with matching severity.
- No "lorem", "TODO", "TBD", or placeholder names in user-facing strings.
- Prices in copy match `lib/pricing.ts` ($29 / $290 / $79).
- Free shift count = 5; runbook free count = 6.

---

## 6. Integration: shift runtime

For each of the 12 launch shifts:

1. Load shift with seed.
2. Apply start state.
3. Run the reference operator actions at the right sim times.
4. Assert every objective flips true.
5. Assert final score ≥ the shift's `success.minScore`.
6. Assert handoff contains the shift title and at least one action.
7. Assert a "do nothing" run fails (score < minScore or objectives incomplete).

Also:
- Starting a shift twice resets state deterministically.
- Pausing the shift clock applies the documented penalty.
- Abandoning a shift persists `status: started` (not completed).
- Hints are capped at 3 and logged.

---

## 7. E2E flows (Playwright)

| # | Flow | Assertions |
|---|---|---|
| E2E-01 | Landing → demo | Demo pill visible; `/control` loads; clock ticks |
| E2E-02 | Mission Control → cluster → node → drain | Drawer opens; blast radius shown; toast; node state changes |
| E2E-03 | Jobs → submit → wait estimate | Estimate numeric; job appears pending; reason tooltip |
| E2E-04 | Academy → free shift → complete | Shift strip appears; objectives update; debrief + score; handoff copy |
| E2E-05 | Locked shift → paywall | Locked card; checkout CTA; no script content in network response |
| E2E-06 | Sign in (mock Google) | Session avatar; progress syncs |
| E2E-07 | Checkout (Stripe test) | Redirect; success page; entitlement pro; shift 6 unlocks |
| E2E-08 | Refresh mid-shift | Resume prompt; state restored; score preserved |
| E2E-09 | Command palette | ⌘K opens; typing filters; Enter executes drain action |
| E2E-10 | Mobile 390px | Bottom nav; no horizontal scroll; one shift completable |

Stripe and Google are mocked in CI via test doubles; one nightly job runs against Stripe test mode.

---

## 8. Accessibility

- `@axe-core/playwright` on every route; zero serious/critical violations.
- Keyboard-only walkthrough: skip link → nav → page actions → dialogs → drawer → back.
- Focus visible on every interactive element at 200% zoom.
- Screen reader spot check (VoiceOver + NVDA): nav labels, KPI values, alert announcements, form errors, chart labels.
- Contrast check on tokens (automated) + manual for status colors.
- `prefers-reduced-motion`: no pulses, no number roll, instant drawer.
- Charts: hidden table matches visible data for 3 sampled charts.

---

## 9. Performance

| Test | Budget | Method |
|---|---|---|
| Tick CPU p95 | < 4ms | `npm run bench:sim` (10k ticks) |
| `/control` LCP | < 2.0s | Lighthouse, cold cache, desktop |
| `/fleet` frame | 60fps while scrolling | DevTools performance, 280 nodes |
| Route JS | < 250KB gz | `next build` output |
| Memory after 30 min | < 180MB | Chrome task manager |
| Chart update | < 8ms | Performance marks around render |

Regression rule: a PR that increases tick p95 by > 20% or route JS by > 15KB needs justification in `product_logs.md`.

---

## 10. Content QA (human)

- Read every ticket, toast, empty state, and paywall aloud. Does it sound like the voice?
- Verify every number in copy against the seed (GPU counts, wait times, prices).
- Verify XID meanings against NVIDIA docs (79, 48, 74, 63/64, 94, 95).
- Verify Slurm semantics (2h preempt floor, 7-day max, reason codes).
- Have one target-audience engineer play 3 shifts and narrate confusion points.
- Screenshot every route at 1440 and 390; review as a set for consistency.

---

## 11. Test data

- `SEED=20310314` — canonical golden seed.
- `SEED=1` — minimal fleet, fast tests.
- `SEED=666` — chaos-heavy for failure tests.
- Fixed clock: engine accepts `now`; tests never depend on wall time.
- Timezone: tests force `TZ=UTC`.

---

## 12. CI

```yaml
# .github/workflows/ci.yml (when the repo is hosted)
- npm ci
- npm run typecheck
- npm run lint
- npm run validate:data
- npm test
- npm run build
- npx playwright test (on PR)
```

No test may depend on network access. PostHog/Stripe/Google are stubbed. The build must pass with an empty `.env.local`.

---

## 13. Bug severity

| Severity | Definition | Response |
|---|---|---|
| **P0** | Data loss, entitlement bypass, sim nondeterminism, crash on core route | Fix before merge; add regression test |
| **P1** | Broken core flow (drain, shift completion, checkout), wrong blast radius | Fix within 24h |
| **P2** | Visual defect, confusing copy, non-blocking error state | Next session |
| **P3** | Polish, animation, edge-case copy | Backlog |

Every P0/P1 gets a `BUG-` entry in `product_logs.md` with symptom, cause, fix, and the test that prevents recurrence.

---

## 14. What we don't test (and why)

- Pixel-perfect visual regression in v1 — too much churn; screenshot review is manual.
- Real Google OAuth in CI — mocked; manual checklist before release.
- Real Stripe charges — test mode + webhook replay.
- Load testing at 10k users — premature; single container target is 100s.
- Cross-browser on every PR — Chrome in CI, manual Safari/Firefox before release.
- Statistical correctness of the failure model beyond sanity bounds — calibrated to public data, reviewed by experts, not proven.


---

## 15. Test case catalog

### Core flows

| ID | Case | Steps | Expected |
|---|---|---|---|
| TC-001 | Demo entry | GET `/` → click Enter demo | 307 to `/control`; demo cookie; no console errors |
| TC-002 | Clock ticks | Wait 2s on `/control` | Sim clock advances; KPI values change |
| TC-003 | Fleet inventory | `/fleet` | 280 node tiles; 8 LEDs each; cluster filters work |
| TC-004 | Node drawer | Click a node | Drawer opens with Overview/GPUs/Sensors/Events/History |
| TC-005 | Drain blast radius | Drain an allocated node | Dialog names job, GPUs, checkpoint age, lost work |
| TC-006 | Drain executes | Confirm drain | Node state repair; job requeued; toast |
| TC-007 | Ack alert | Click Ack | Alert acked; incident acknowledged; toast |
| TC-008 | Queue reason | `/jobs` | Pending rows show a reason; tooltip explains |
| TC-009 | Submit job | Submit 64-GPU job | Job pending/running; wait estimate; feed event |
| TC-010 | Preempt | Preempt a running job | Job requeued; action logged; score penalty if non-preemptible |
| TC-011 | Capacity planner | 256 GPUs on BULL RUN | Nodes short / start estimate computed |
| TC-012 | Incident room | Open seeded incident | Timeline, blast radius, signals, comms visible |
| TC-013 | Resolve incident | Enter note → resolve | Status resolved; postmortem draft; timeline entry |
| TC-014 | Runbook gate | Free user opens locked runbook | Summary only; no steps/CLI in payload |
| TC-015 | Shift start | Start Badge In | Fleet reseeds; shift strip visible; script runs |
| TC-016 | Shift complete | View 5 clusters, inspect node, ack | 100/100; handoff saved |
| TC-017 | Handoff | `/log` after completion | Handoff text, score, date, copy button |
| TC-018 | Paywall | Free user opens XID 79 | Paywall; no brief/script in HTML |
| TC-019 | Pro unlock | Dev unlock | Plan cookie; locked shift opens |
| TC-020 | Checkout | Stripe test card | Success page; entitlement active |
| TC-021 | Sign out | Settings → sign out | Cookies cleared; `/` redirect |
| TC-022 | Palette | Ctrl/⌘K → "fleet" → Enter | Navigates to `/fleet` |
| TC-023 | Chord | `g` then `c` | Navigates to `/control` |
| TC-024 | Mobile | 390px all routes | No horizontal overflow; bottom nav |
| TC-025 | 404 | `/nodes/nope` | Custom not-found page |
| TC-026 | Universal search node | ⌘K → `n041` → Enter | Fleet opens with node drawer |
| TC-027 | Universal search job | ⌘K → job name → Enter | Jobs opens with job selected |
| TC-028 | Risk radar | Control → Risk radar | Top risk card with score/reasons/action |
| TC-029 | At-risk filter | `/fleet?risk=1` | Only elevated-risk nodes |
| TC-030 | Shift brief | Control → Shift brief → Copy | Drawer opens; Slack text includes risks/incidents/queue |

### Security tests

| ID | Case | Expected |
|---|---|---|
| SEC-01 | Fetch locked shift directly | Server returns paywall; script JSON absent |
| SEC-02 | Tamper session cookie | HMAC verification fails; treated as anonymous |
| SEC-03 | Tamper plan cookie | Signature fails; free tier |
| SEC-04 | Stripe webhook bad signature | 400; no state change |
| SEC-05 | Demo unlock in production | 403 |
| SEC-06 | Open redirect on demo unlock | `next` is resolved as a path; no external redirect |
| SEC-07 | XSS in user-provided comms | React escapes; no HTML injection |
| SEC-08 | Secrets in client bundle | `grep` build for `STRIPE_SECRET`, `AUTH_GOOGLE_SECRET` |
| SEC-09 | Rate limiting | Auth/checkout attempts throttled (post-v1) |

### Accessibility tests

| ID | Case | Expected |
|---|---|---|
| A11Y-01 | Keyboard-only Badge In | Every action reachable; focus visible |
| A11Y-02 | Chart alternatives | Telemetry data table matches chart |
| A11Y-03 | Tour | Escape closes; focus moves into dialog |
| A11Y-04 | Color independence | Status has icon/label, not color only |
| A11Y-05 | 200% zoom | No clipping; reflow works |
| A11Y-06 | Reduced motion | Pulses/transitions disabled |
| A11Y-07 | Dialog focus trap | Tab wraps; Escape closes; focus returns |
| A11Y-08 | Chart hover | Crosshair + tooltip value |
| THEME-01 | Toggle + persistence | Light applies, reloads light, toggle back |

### Performance tests

| ID | Case | Budget |
|---|---|---|
| PERF-01 | 600 ticks | p95 < 4ms (actual ~1.3ms) |
| PERF-02 | `/control` LCP | < 2.0s |
| PERF-03 | `/fleet` scroll | 60fps |
| PERF-04 | Route JS | < 250KB gz |
| PERF-05 | 30-min memory | < 180MB |
