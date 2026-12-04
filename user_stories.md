# GOODPUT — User Stories & Journeys

**Version:** 1.0
**Date:** 2026-12-02
**Related:** `prd.md`, `features_backlogs.md`, `marketing.md`

---

## 1. Personas

### P1 — The infra-curious engineer ("Maya")

- 6 years backend/platform. Runs Kubernetes. Has never owned a GPU fleet.
- Reads the Meta/OpenAI infra posts; understands the shape, not the details.
- Wants to move into AI infrastructure without bluffing her way through an interview.
- Trigger: an interview loop, a new GPU project at work, or a layoff.
- Pays for practice, not certificates. Will abandon anything that feels like a course.
- Success: can explain XID 79, drain a node safely, and defend a fairshare decision.

### P2 — The team lead ("Priya")

- Manages 12 infra/platform engineers at an AI company.
- Onboarding takes a quarter; seniors are the bottleneck; new hires learn on production.
- Trigger: a bad on-call week, a new cluster, a hiring wave.
- Buys seats for safety and consistency. Cares about progress reporting, not gamification.
- Success: a junior can run a shift unsupervised before touching production.

### P3 — The career switcher ("Dev")

- Bootcamp/CS grad, Linux-literate, no professional ops experience.
- Trigger: job search. Price-sensitive. Very motivated.
- Needs a portfolio and a certificate that is honest about what it covers.
- Success: 100 hours logged, three certifications, a handoff they can show a hiring manager.

### P4 — The platform/SRE inheritor ("Jonas")

- Senior SRE. His company just bought GPUs; Kubernetes now has weird devices in it.
- Trigger: a GPU node is "slow" and nobody knows why.
- Success: understands the GPU layer (DCGM, XID, NVLink, IB, thermals) enough to ask the right questions.

---

## 2. Journey maps

### J1 — First 10 minutes (visitor → demo)

| Step | Thought | Design response |
|---|---|---|
| Lands on `/` from HN/Google | "Is this another course?" | Live fleet panel, no stock photos, "No credit card, no email" |
| Reads hero | "This looks like my job." | Specific copy: 2,240 GPUs, XID 79, handoff |
| Clicks **Enter the demo fleet** | "Let me see it." | One POST, demo cookie, `/control` in < 1s |
| Sees tour | "Where do I start?" | Five steps, skippable, ends at Badge In |
| Starts Badge In | "Okay, show me." | Seeded shift, objectives, live fleet |

### J2 — First shift (Badge In)

1. Brief explains the five clusters and the task.
2. User opens Fleet, clicks cluster chips, opens a node, acknowledges an alert.
3. Objectives tick over; shift strip shows completion; score and handoff appear.
4. User copies the handoff and feels, for the first time, like they did the job.
5. Empty states and toasts reinforce what happened; no confetti.

### J3 — Paywall (shift 6)

1. User finishes the five free shifts.
2. Locked cards remain visible with objectives; the value is legible.
3. Clicking a locked shift shows the paywall: what Pro includes, $29, cancel anytime.
4. Checkout → Stripe → entitlement → the same shift opens.
5. No fake urgency, no countdown, no email wall.

### J4 — A diagnostic shift (XID 79)

1. Ticket lands in the shift brief: XID 79, a 256-GPU job, a user who wants a reboot.
2. Script fires the alert at 1 simulated minute.
3. User inspects the node, sees PCIe replay rising, acknowledges, drains.
4. Job requeues; score reflects the decision, not speed.
5. Debrief explains why the reboot would have been wrong.

### J5 — Team lead (pilot → seats)

1. Sees a colleague's handoff on Slack.
2. Opens the demo, tries a shift, checks the curriculum.
3. Requests a 5-seat pilot; assigns Badge In + Tier 1.
4. Watches completion and scores; buys seats if the juniors stop asking seniors basic questions.
5. Wants SSO/reporting later; not blocking the pilot.

---

## 3. Story map

```
ACQUIRE     Land ── Demo ── Tour ── First shift
LEARN       Read fleet ── Triage ── Act ── Debrief ── Handoff
OPERATE     Mission Control ── Fleet ── Jobs ── Capacity
SURVIVE     Incidents ── Fabric ── Power ── Runbooks
PROVE       Shift log ── Score ── Certificate
PAY         Paywall ── Checkout ── Entitlement
TEAM        Assign ── Track ── Report (future)
```

---

## 4. Epics and stories

### Epic A — Acquisition

**A1. Enter the demo without an account.**
*As a visitor, I want to enter a live fleet in one click so I can judge the product before giving an email.*
Acceptance:
- CTA is present above the fold and in the header.
- POST `/api/auth/demo` sets an httpOnly cookie and redirects to `/control`.
- No email, no credit card, no modal.
- Demo pill is visible in the shift bar.

**A2. See the product working before signing up.**
*As a skeptical engineer, I want to see real data moving on the landing page.*
Acceptance:
- Live panel uses the actual simulation visuals (utilization, node LEDs, ticker).
- It updates without a reload.
- No fake screenshots or stock imagery.

**A3. Understand the curriculum.**
*As a visitor, I want to know what I will learn before paying.*
Acceptance:
- Landing shows tiers, hours, shift count, and 5 free.
- `/academy` is gated but `/pricing` lists outcomes.
- Locked shift pages show objectives but not the brief/script.

### Epic B — Orientation

**B1. Learn the fleet hierarchy.**
*As a new operator, I want to open every cluster and inspect a node so the site → cluster → rack → node → GPU model sticks.*
Acceptance:
- Fleet supports cluster filtering and node search.
- Node drawer exposes overview/GPUs/sensors/events/history.
- Badge In objectives verify cluster views, a node inspection, and an ack.

**B2. Read node and GPU state.**
*As an operator, I want to see at a glance whether a node is idle, allocated, cordoned, repairing, or offline.*
Acceptance:
- Node tile has 8 GPU LEDs plus a state label.
- Color is not the only signal.
- Hover gives temp and allocation count.

### Epic C — Daily operations

**C1. Drain a node safely.**
*As an operator, I want a drain confirmation that tells me the job, checkpoint age, and lost work.*
Acceptance:
- Drain computes running jobs and lost minutes.
- Confirm dialog states blast radius.
- Job requeues; node enters repair; toast confirms.
- Shift objective verifies the state change.

**C2. Cordon instead of drain.**
*As an operator, I want to stop new work without evicting running jobs.*
Acceptance:
- Cordon sets the node to draining; existing jobs continue.
- Scheduler does not allocate new work there.
- Cordon-count objectives work.

**C3. Triage an alert.**
*As an operator, I want to acknowledge an alert and open the affected entity.*
Acceptance:
- Ack is optimistic with a toast.
- Alert links to the node/GPU/incident.
- Acknowledging an alert updates the incident status when linked.

### Epic D — Diagnosis

**D1. Attribute an XID to a component.**
*As a learner, I want the console to show XID, ECC, PCIe replay, NVLink CRC, and temps together so I can differentiate causes.*
Acceptance:
- GPU detail exposes all counters.
- Runbooks map symptoms to confirmation commands.
- XID 79 scenario correlates replay + XID.
- Score rewards the correct drain.

**D2. Distinguish a red herring.**
*As a learner, I want to see NCCL timeouts caused by storage, not fabric.*
Acceptance:
- Checkpoint storm alert + SlateFS throughput signal.
- Runbook explains the red herring.
- Objective rewards not preempting.

### Epic E — Scheduling and capacity

**E1. Understand why a job is waiting.**
*As an operator, I want a reason code and a plain-English explanation.*
Acceptance:
- Queue shows `Resources`, `Priority`, etc.
- Tooltip explains the shortfall and ETA.
- p95 wait is visible.

**E2. Free capacity deliberately.**
*As an operator, I want to cancel a preemptible job and see GPUs return.*
Acceptance:
- Cancel frees GPUs immediately.
- Free-GPU KPI updates.
- Queue-yoga objective verifies the action and headroom.

**E3. Plan for a 256-GPU job.**
*As a capacity owner, I want a what-if estimate before committing.*
Acceptance:
- Planner takes cluster + GPU count.
- Shows estimated start, nodes short, preemption candidates.
- Reservation creates a hold in the UI.

### Epic F — Incidents

**F1. Run an incident room.**
*As an on-call engineer, I want a timeline, blast radius, signals, comms, and a postmortem draft.*
Acceptance:
- Timeline is append-only and timestamped.
- Blast radius is computed from allocation.
- Resolve requires a note; postmortem is generated.
- Comms update appends to the timeline.

### Epic G — Learning

**G1. Start and finish a shift.**
*As a learner, I want the shift to seed the fleet, track objectives, and score me.*
Acceptance:
- Start resets to the shift seed.
- Script events fire on sim time.
- Objectives evaluate; all required → complete.
- Score breakdown and debrief displayed; handoff saved.

**G2. Get unstuck without being told the answer.**
*As a learner, I want a Socratic hint that costs points.*
Acceptance:
- Max 3 hints; −5 each.
- Hint text is authored per shift.
- Score reflects usage.

**G3. Prove the work.**
*As a learner, I want a handoff and shift log I can show.*
Acceptance:
- Handoff is generated from actions/state.
- Copy produces Slack-ready text.
- Shift log lists completed shifts and scores.

### Epic H — Money

**H1. Hit an honest paywall.**
*As a free user, I want to know exactly what is locked and what it costs.*
Acceptance:
- 5 free shifts; locked cards visible.
- Server refuses locked content.
- CTA goes to checkout; price and cancellation are plain.

**H2. Buy Pro.**
*As a user, I want checkout to be short and to unlock immediately.*
Acceptance:
- Stripe Checkout redirect.
- Success sync sets entitlement.
- Locked shift becomes available without a re-login.

### Epic I — Team (future)

**I1. Assign a path.** Manager selects Tier 0–1 for new hires and sees completion.
**I2. Report skill gaps.** Aggregate radar across the cohort.
**I3. SSO.** SAML/OIDC for enterprise; seat provisioning.

---

## 5. Edge cases and error stories

| Situation | Expected behavior |
|---|---|
| Google not configured | Sign-in shows an explanatory block; demo still works |
| Stripe not configured | Dev shows local unlock; production shows a configuration error, never a fake success |
| User refreshes mid-shift | Local progress intact; active sim state resets to seed (future: snapshot resume) |
| Clipboard blocked | Toast says copy failed; handoff remains selectable |
| Telemetry stale | Degraded banner; rest of console remains usable |
| Unknown shift/runbook | Custom 404 with links back |
| Mobile 390px | No horizontal overflow; nav sheet; tables scroll inside cards |
| User cancels a shift | No progress record; shift strip clears |
| User pauses | Sim freezes; strip explains; resume restores |
| Two tabs open | Each runs its own sim; progress last-write wins (documented) |
| Storage full | Progress write fails silently; session still playable |

---

## 6. Non-goals

- Training a model or writing kernels.
- Real SSH/Kubernetes/Prometheus connectivity.
- Replacing production runbooks.
- A generic cloud/K8s course.
- Multiplayer incidents (v2).

---

## 7. Success signals

- Activation: demo → first shift within 10 minutes ≥ 55%.
- Learning: median 2.5 shifts/week per active learner.
- Conversion: demo → paid within 14 days ≥ 6%.
- Retention: D7 ≥ 30%; Pro month-2 ≥ 45%.
- Quality: ≥ 70% of surveyed infra engineers rate realism ≥ 4/5.

---

## 8. Story-to-requirement map

| Story | PRD requirement |
|---|---|
| A1, A2 | FR-010, FR-011 |
| A3, H1 | FR-118 |
| B1, B2 | FR-030, FR-033 |
| C1–C3 | FR-035, FR-022 |
| D1, D2 | FR-034, FR-120–122 |
| E1–E3 | FR-040–045, FR-050–056 |
| F1 | FR-060–064 |
| G1–G3 | FR-110–117 |
| H2 | FR-130–134 |


## Epic 9 — Find, predict, communicate

**US-090 — Find the machine, not the screen.**
As an on-call engineer, I want `⌘K` to find a node by ID, a job by name, an incident, a runbook, or a shift, so that I do not lose the thread navigating.
*Acceptance:* results are grouped; entity matches outrank actions; selecting a node opens its drawer; selecting a job selects the row.

**US-091 — See the failure before it pages.**
As a fleet engineer, I want a ranked, explainable risk score for each node, so that I can drain the right machine before it becomes a SEV.
*Acceptance:* score 0–100, level, reasons, action; top five on Mission Control; Fleet at-risk filter; no black-box percentage.

**US-092 — Write the handoff in one click.**
As a shift lead, I want a generated brief with state, risks, incidents, queue head, and next actions, so that the next operator starts with context instead of archaeology.
*Acceptance:* generated from live state, copy-to-Slack, links back to entities, focus-trapped drawer.
