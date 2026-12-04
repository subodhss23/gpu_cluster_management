import type { Shift } from "@/lib/sim/types";

const xid79: Shift = {
  id: "t2-xid-79",
  tier: 2,
  orderInTier: 1,
  title: "XID 79: Fell Off the Bus",
  hook: "A GPU stopped answering. PCIe is lying to you. Probably.",
  minutes: 25,
  free: false,
  prerequisites: ["t1-drain-dont-panic"],
  brief: `**Ticket #4519 · BULL RUN · bullrun-n041**
GPU 3 has thrown XID 79 twice in the last hour. The job on the node is \`atlas-meridian4-pretrain-405b\` — 256 GPUs, checkpoint every 30 minutes. The user says "just restart the GPU."

It is not the GPU. The PCIe replay counter on the same node is climbing every few seconds. That is a slot or riser problem wearing a GPU costume.

Find the node. Acknowledge the alert. Drain it. The job will requeue on healthy hardware; don't preempt anything else to "help."`,
  seed: 7901,
  script: [
    { atSimMin: 1, type: "inject-xid", payload: { gpuId: "bullrun-n041-g3", code: 79 } },
  ],
  objectives: [
    { id: "inspect", label: "Inspect bullrun-n041 and its PCIe counters", weight: 15, checkId: "inspect-node", params: { nodeId: "bullrun-n041" } },
    { id: "ack", label: "Acknowledge the XID 79 alert", weight: 20, checkId: "ack-signal", params: { signal: "XID 79" } },
    { id: "drain", label: "Drain the node so the job requeues", weight: 25, checkId: "drain-node", params: { nodeId: "bullrun-n041" } },
  ],
  success: { minScore: 70, requiredObjectives: ["ack", "drain"] },
  hints: [
    "Start on Fleet. Search for the node ID, open it, and look at the Events tab before touching anything.",
    "XID 79 is usually a PCIe symptom, not a GPU death. The replay counter on the node is the tell.",
    "Draining a node with a running job requeues it. Check the job's restart count after — that's the system acknowledging your action.",
  ],
  debrief: `XID 79 means the GPU fell off the PCIe bus. On its own it looks like a dead card; paired with a rising replay counter it's almost always the slot, riser, or switch. You drained the node, the gang job requeued, and nobody preempted a production run to do it.

The real-world version of this is a 30-second decision followed by a 4-hour RMA.`,
  skills: ["PCIe diagnosis", "XID taxonomy", "safe drain"],
  runbooks: ["xid-79"],
};

const xid48: Shift = {
  id: "t2-xid-48",
  tier: 2,
  orderInTier: 2,
  title: "XID 48: The Double-Bit",
  hook: "One bad bit is noise. Two is a memory chip asking for retirement.",
  minutes: 25,
  free: false,
  prerequisites: ["t2-xid-79"],
  brief: `**Ticket #4523 · BULL RUN · bullrun-n042**
GPU 5 just logged XID 48: a double-bit ECC error. The training job on the node is still running and the user is asking whether they can ignore it.

A single DBE is not automatically fatal, but it is never free. The card needs a reset before you trust it again, and a second event means the memory is degraded and the GPU should leave the fleet.

Ack the alert. Reset the GPU. If the error persists (it will — this is that scenario), open the RMA and get the node out of rotation.`,
  seed: 4801,
  script: [
    { atSimMin: 1, type: "inject-xid", payload: { gpuId: "bullrun-n042-g5", code: 48 } },
  ],
  objectives: [
    { id: "ack", label: "Acknowledge the XID 48 alert", weight: 20, checkId: "ack-signal", params: { signal: "XID 48" } },
    { id: "reset", label: "Attempt a GPU reset (and see it persist)", weight: 15, checkId: "reset-gpu", params: {} },
    { id: "rma", label: "Open the RMA for bullrun-n042", weight: 25, checkId: "rma", params: {} },
  ],
  success: { minScore: 70, requiredObjectives: ["ack", "rma"] },
  hints: [
    "The alert detail says 'persistent DBE' — that's the simulator telling you the reset is diagnostic, not a fix.",
    "Open the node, then the GPU row. The reset action is per-GPU, the RMA is per-node.",
    "An RMA means the node stops taking work. The job on it should already be requeued.",
  ],
  debrief: `DBE is uncorrectable memory corruption. One event: reset and watch. A second event, or a reset that doesn't clear it: the card is out. You escalated instead of pretending a reset fixed it — which is the difference between an operator and someone who causes a repeat failure next week.`,
  skills: ["ECC", "RMA workflow", "hardware escalation"],
  runbooks: ["xid-48", "ecc-sbe-storm"],
};

const rowRemap: Shift = {
  id: "t2-row-remap",
  tier: 2,
  orderInTier: 3,
  title: "Row Remap, Row Remap",
  hook: "HBM is retiring bad rows. The question is whether it's contained.",
  minutes: 20,
  free: false,
  prerequisites: ["t2-xid-48"],
  brief: `**Ticket #4531 · SHANNON · shannon-n012**
XID 63 fired on GPU 4 at 01:12. Row remapping is how HBM isolates failing cells; a *contained* remap is normal wear. A *failed* remap is a dead card.

Incident INC-2031-0314-01 is already acknowledged and sitting open. Read the evidence, confirm the remap is contained, and resolve the incident with a note that says what you checked.

This is the least dramatic shift in Tier 2. It is also the one that teaches you not to overreact.`,
  seed: 6301,
  script: [],
  objectives: [
    { id: "inspect", label: "Inspect shannon-n012 and its XID history", weight: 15, checkId: "inspect-node", params: { nodeId: "shannon-n012" } },
    { id: "ack", label: "Acknowledge the XID 63 alert", weight: 15, checkId: "ack-signal", params: { signal: "XID 63" } },
    { id: "resolve", label: "Resolve the incident with a note", weight: 30, checkId: "resolve-incident", params: {} },
  ],
  success: { minScore: 65, requiredObjectives: ["ack", "resolve"] },
  hints: [
    "The seeded incident is already acknowledged. Open Incidents, then the incident room.",
    "Check `rowRemapPending` vs `rowRemapFailure` on the GPU. Pending is a warning; failure is a removal.",
    "Resolving requires a note. Write what you verified — that note becomes the postmortem.",
  ],
  debrief: `Contained row remaps are maintenance, not incidents. The trap is treating every XID as a P1, which trains you to panic and trains everyone else to ignore you. You looked, you confirmed, you closed it with evidence. That's the job.`,
  skills: ["HBM health", "row remap", "incident hygiene"],
  runbooks: ["row-remap"],
};

const hotHbm: Shift = {
  id: "t2-hot-hbm",
  tier: 2,
  orderInTier: 4,
  title: "Hot HBM",
  hook: "The core is fine. The memory is cooking. Those are different thermometers.",
  minutes: 22,
  free: false,
  prerequisites: ["t0-ticket-4412"],
  brief: `**Ticket #4540 · BULL RUN · rack r05**
HBM temperature on bullrun-n017 is climbing past 88°C while the core sits at a comfortable 71°C. The rack inlet is running hot — the fan curve is chasing a load it didn't see coming.

Do not drain the node yet. Cap power on BULL RUN to get the memory under control, acknowledge the thermal alert, and note the node so the facility team picks up the inlet issue.

Power capping is a real trade: you lose a few percent throughput to keep the fleet inside its thermal envelope.`,
  seed: 8501,
  script: [
    { atSimMin: 1, type: "raise-inlet", payload: { nodeId: "bullrun-n017", delta: 9 } },
    { atSimMin: 2, type: "inject-alert", payload: { severity: "SEV2", title: "HBM temperature 89°C", entityKind: "gpu", entityId: "bullrun-n017-g6", signal: "Temperature", groupKey: "script-hot-hbm", detail: "Rack inlet is 31°C. Memory is at the throttle boundary." } },
  ],
  objectives: [
    { id: "inspect", label: "Inspect bullrun-n017 and its HBM temps", weight: 15, checkId: "inspect-node", params: { nodeId: "bullrun-n017" } },
    { id: "ack", label: "Acknowledge the thermal alert", weight: 20, checkId: "ack-signal", params: { signal: "Temperature" } },
    { id: "cap", label: "Set a power cap on BULL RUN", weight: 25, checkId: "power-cap", params: { count: 1 } },
  ],
  success: { minScore: 70, requiredObjectives: ["ack", "cap"] },
  hints: [
    "Power & Cooling has the cap control and the rack heatmap. The cap is per-cluster, in watts per GPU.",
    "A cap of ~600 W/GPU is enough to drop HBM temps without collapsing throughput.",
    "The inlet is the root cause. The cap is the mitigation. Say that in your handoff.",
  ],
  debrief: `HBM and core temps have different limits and different failure modes. A hot inlet raises everything, and the fan curve lags. You capped power to buy margin, acknowledged the alert, and left the root cause visible for facilities. That's the correct order: stabilize, then fix.`,
  skills: ["thermal management", "power capping", "facility handoff"],
  runbooks: ["thermal-excursion"],
};

export const SHIFTS: Shift[] = [
  {
    id: "t0-badge-in",
    tier: 0,
    orderInTier: 1,
    title: "Badge In",
    hook: "2,240 GPUs. Three sites. One pager. Start here.",
    minutes: 10,
    free: true,
    prerequisites: [],
    brief: `Welcome to Meridian AI compute ops. Badge M-88214, rotation shadowing Priya.

Before you touch anything, learn the board. There are five production clusters across three sites:

- **BULL RUN** (POTOMAC) — 512 H100s, frontier pretraining.
- **OCCOQUAN** (POTOMAC) — 288 GB200s, liquid-cooled, the expensive one.
- **DONNER** (TAHOE) — 768 H100s, the biggest.
- **RUBICON** (TAHOE) — 384 A100s, older, still earning.
- **SHANNON** (LIFFEY) — 256 H200s, EU residency.

Open each cluster in Fleet. Find one node with an alert. Acknowledge it. That's the whole shift.`,
    seed: 101,
    script: [
      { atSimMin: 1, type: "inject-alert", payload: { severity: "SEV4", title: "Welcome aboard · no action needed", entityKind: "cluster", entityId: "potomac-bullrun", signal: "Notice", groupKey: "welcome", detail: "This is a practice alert. Acknowledge it to complete orientation." } },
    ],
    objectives: [
      { id: "clusters", label: "Open all five production clusters", weight: 30, checkId: "viewed-clusters", params: {} },
      { id: "inspect", label: "Inspect a node in BULL RUN", weight: 15, checkId: "inspect-count", params: { count: 1 } },
      { id: "ack", label: "Acknowledge an alert", weight: 15, checkId: "ack-count", params: { count: 1 } },
    ],
    success: { minScore: 60, requiredObjectives: ["clusters", "ack"] },
    hints: [
      "Fleet is the second item in the sidebar. The cluster selector is at the top.",
      "Click a node tile to open the drawer; the Events tab has the health checks.",
      "The bell in the shift bar shows unacked alerts. You can ack from Mission Control too.",
    ],
    debrief: `You just learned the map: site → cluster → rack → node → GPU. Every screen in this product lives inside that hierarchy. Nothing else works until you can find a machine.`,
    skills: ["fleet literacy", "navigation"],
    runbooks: [],
  },
  {
    id: "t0-eight-led-rule",
    tier: 0,
    orderInTier: 2,
    title: "The 8-LED Rule",
    hook: "A node is eight decisions pretending to be one box.",
    minutes: 12,
    free: true,
    prerequisites: ["t0-badge-in"],
    brief: `A node tile is eight GPU LEDs and a state stripe. Learn to read it and you can triage a rack from across the room.

Your ticket: **#4408 · DONNER**. Fourteen nodes are on an older driver. One of them, \`donner-n001\`, is also showing a higher-than-normal inlet temperature. Open the node, look at the GPU row, and acknowledge the firmware drift alert.

Nothing is on fire. That's the point: most of this job is noticing before it is.`,
    seed: 102,
    script: [
      { atSimMin: 0.5, type: "raise-inlet", payload: { nodeId: "donner-n001", delta: 4 } },
    ],
    objectives: [
      { id: "inspect", label: "Inspect donner-n001", weight: 20, checkId: "inspect-node", params: { nodeId: "donner-n001" } },
      { id: "cluster", label: "Open DONNER in Fleet", weight: 15, checkId: "view-cluster", params: { clusterId: "tahoe-donner" } },
      { id: "ack", label: "Acknowledge the firmware drift alert", weight: 25, checkId: "ack-signal", params: { signal: "Firmware drift" } },
    ],
    success: { minScore: 60, requiredObjectives: ["inspect", "ack"] },
    hints: [
      "The firmware drift alert is seeded on DONNER. You can ack it from Mission Control or Incidents.",
      "In the node drawer, the GPUs tab shows each GPU's temp, util, power, and ECC.",
      "Compare the node's driver version to the fleet baseline in the brief: 550.90.07.",
    ],
    debrief: `Eight LEDs per node, 280 nodes. At a glance you can see a node is idle, allocated, draining, or in repair. The inlet temp is the leading indicator; GPU temps follow. This is the visual grammar the rest of the product uses.`,
    skills: ["node states", "firmware hygiene"],
    runbooks: ["firmware-drift"],
  },
  {
    id: "t0-ticket-4412",
    tier: 0,
    orderInTier: 3,
    title: "Ticket #4412: It's Always the Fan",
    hook: "The GPU is hot because the air is hot. Fix the air.",
    minutes: 15,
    free: true,
    prerequisites: ["t0-eight-led-rule"],
    brief: `**Ticket #4412 · POTOMAC · bullrun-n041**

> "The node is thermal throttling. Can you reboot GPU 3?"

The user thinks it's the GPU. The inlet on the node is 31°C and the fan RPM is pinned at 13,000. GPU 3 is the hottest because it's the first card behind the airflow, not because it's broken.

Open the node, acknowledge the thermal alert, and drain it so maintenance can look at the fan tray. Don't reset the GPU.`,
    seed: 103,
    script: [
      { atSimMin: 1, type: "raise-inlet", payload: { nodeId: "bullrun-n041", delta: 8 } },
      { atSimMin: 2, type: "inject-alert", payload: { severity: "SEV2", title: "Thermal excursion · bullrun-n041", entityKind: "node", entityId: "bullrun-n041", signal: "Temperature", groupKey: "script-4412", detail: "Inlet 31°C, GPU 3 at 89°C, fan pinned. Suspect fan tray." } },
    ],
    objectives: [
      { id: "inspect", label: "Inspect bullrun-n041", weight: 15, checkId: "inspect-node", params: { nodeId: "bullrun-n041" } },
      { id: "ack", label: "Acknowledge the thermal alert", weight: 20, checkId: "ack-signal", params: { signal: "Temperature" } },
      { id: "drain", label: "Drain the node for fan-tray maintenance", weight: 25, checkId: "drain-node", params: { nodeId: "bullrun-n041" } },
    ],
    success: { minScore: 65, requiredObjectives: ["ack", "drain"] },
    hints: [
      "Sensors tab shows inlet, outlet, and fan RPM. If the fan is pinned, the airflow is the problem.",
      "A drain requeues the job. That's expected; the node needs hands on it.",
      "Resetting the GPU would clear the symptom for ten minutes and leave the fan broken.",
    ],
    debrief: `A reboot would have "fixed" it for ten minutes. The inlet temp and pinned fan told the real story. You drained the node, the job moved, and the fan tray got replaced. That's how you avoid a repeat ticket.`,
    skills: ["thermal triage", "node maintenance"],
    runbooks: ["thermal-excursion"],
  },
  {
    id: "t1-drain-dont-panic",
    tier: 1,
    orderInTier: 1,
    title: "Drain, Don't Panic",
    hook: "A drain is a promise: the job leaves before the hardware does.",
    minutes: 20,
    free: true,
    prerequisites: ["t0-ticket-4412"],
    brief: `**Ticket #4431 · BULL RUN**

A GPU on \`bullrun-n033\` is throwing XID 79. The job on the node is \`atlas-meridian4-pretrain-405b\`, 256 GPUs, checkpoint every 30 minutes, 22 minutes since the last one.

Drain the node. The scheduler will requeue the gang. You will lose some progress — that's the cost of not running on a broken bus. The point is to make the cost deliberate: drain the node, don't unplug it.`,
    seed: 201,
    script: [
      { atSimMin: 1, type: "inject-xid", payload: { gpuId: "bullrun-n033-g3", code: 79 } },
    ],
    objectives: [
      { id: "ack", label: "Acknowledge the XID 79 alert", weight: 20, checkId: "ack-signal", params: { signal: "XID 79" } },
      { id: "drain", label: "Drain bullrun-n033", weight: 25, checkId: "drain-node", params: { nodeId: "bullrun-n033" } },
      { id: "requeue", label: "Confirm the job requeued", weight: 15, checkId: "requeue-job", params: {} },
    ],
    success: { minScore: 65, requiredObjectives: ["ack", "drain"] },
    hints: [
      "Acknowledge first, then open the node. The alert is the context.",
      "Drain is in the node drawer. It will show you the checkpoint age and lost work before you confirm.",
      "Check Jobs after the drain — the job should be pending with a higher restart count.",
    ],
    debrief: `Draining a node with a 256-GPU gang job on it is the most common "oh no" moment in this job. The correct move is boring: ack, drain, requeue, verify. The wrong move is to reset the GPU while the job is running and hope.`,
    skills: ["drain workflow", "checkpoint awareness"],
    runbooks: ["xid-79", "stuck-drain"],
  },
  {
    id: "t1-queue-yoga",
    tier: 1,
    orderInTier: 2,
    title: "Queue Yoga",
    hook: "The queue is a budget. You can't invent capacity, but you can stop wasting it.",
    minutes: 22,
    free: true,
    prerequisites: ["t1-drain-dont-panic"],
    brief: `**Ticket #4440 · TAHOE**

A high-priority FORGE job is waiting on 128 GPUs and the queue p95 is climbing. RUBICON is running a 64-GPU ORACLE scratch job that is explicitly preemptible and has been running for 64 minutes.

You have two levers: cancel the scratch job, or preempt it. Cancelling is cleaner when the job is disposable; preempting is for when you need the scheduler to make a point.

Free the 64 GPUs. Get the queue under control. Don't touch anything non-preemptible.`,
    seed: 202,
    script: [],
    objectives: [
      { id: "cancel", label: "Cancel oracle-scratch-3 (64 GPUs)", weight: 25, checkId: "cancel-job", params: { jobId: "oracle-scratch-3" } },
      { id: "free", label: "Get free GPUs to at least 80", weight: 20, checkId: "free-gpus", params: { count: 80 } },
      { id: "wait", label: "Keep queue p95 under 35 minutes", weight: 15, checkId: "queue-wait-under", params: { minutes: 35 } },
    ],
    success: { minScore: 65, requiredObjectives: ["cancel", "free"] },
    hints: [
      "Jobs & Queues lists running jobs with their team and preemptible flag.",
      "ORACLE scratch jobs are preemptible by policy. Look for the job ID in the table.",
      "Cancelling frees the GPUs immediately; the queue will refill on the next scheduler tick.",
    ],
    debrief: `Queue management is capacity accounting with consequences. You didn't create GPUs; you stopped spending them on work that didn't need to run. The 64 GPUs went back to the pool and the higher-priority job got closer to starting.`,
    skills: ["queue triage", "preemption policy"],
    runbooks: ["queue-starvation", "preemption-storm"],
  },
  {
    id: "t1-cordoned-eight",
    tier: 1,
    orderInTier: 3,
    title: "The Cordoned Eight",
    hook: "Maintenance windows are a scheduling problem, not a hardware problem.",
    minutes: 18,
    free: false,
    prerequisites: ["t1-drain-dont-panic"],
    brief: `**Change request CHG-2214 · DONNER**

The facility team needs to swap a leaf switch in DONNER pod 3. That means eight nodes need to be cordoned, not drained: stop new work, let the current jobs finish or move them deliberately.

Cordon four nodes and acknowledge the firmware drift alert while you're in there. Draining all eight at once would evict four production jobs; cordon is how you buy time.`,
    seed: 203,
    script: [],
    objectives: [
      { id: "cordon", label: "Cordon four nodes", weight: 30, checkId: "cordon-count", params: { count: 4 } },
      { id: "ack", label: "Acknowledge the firmware drift alert", weight: 15, checkId: "ack-signal", params: { signal: "Firmware drift" } },
      { id: "safe", label: "Do not preempt any job", weight: 15, checkId: "no-preempt", params: {} },
    ],
    success: { minScore: 65, requiredObjectives: ["cordon", "ack"] },
    hints: [
      "Cordon is a separate action from drain in the node drawer.",
      "You don't need specific node IDs — any four idle-or-allocated nodes in DONNER work.",
      "Cordoning an allocated node leaves the current job running. That's the point.",
    ],
    debrief: `Cordon stops new work; drain evacuates. Most maintenance starts with a cordon and ends with a drain once the window is confirmed. Doing it in the right order is how you avoid evicting a job you didn't need to.`,
    skills: ["maintenance planning", "cordon vs drain"],
    runbooks: ["stuck-drain"],
  },
  {
    id: "t1-checkpoint-charlie",
    tier: 1,
    orderInTier: 4,
    title: "Checkpoint Charlie",
    hook: "The training job is fine. The filesystem is having a moment.",
    minutes: 20,
    free: false,
    prerequisites: ["t1-drain-dont-panic"],
    brief: `**Ticket #4455 · BULL RUN**

At :00 the big jobs checkpoint. SlateFS is absorbing 38 GB/s of simultaneous writes and the collective on \`atlas-meridian4-pretrain-405b\` times out. The user reports "NCCL is broken."

NCCL is not broken. The storage path is saturated and the ranks are waiting. Acknowledge the checkpoint storm alert, inspect the node, and don't preempt anything to "clear" the queue.`,
    seed: 204,
    script: [
      { atSimMin: 2, type: "inject-alert", payload: { severity: "SEV3", title: "Checkpoint storm · SlateFS", entityKind: "cluster", entityId: "potomac-bullrun", signal: "Checkpoint storm", groupKey: "script-checkpoint", detail: "38 GB/s of concurrent checkpoint writes. Collective latency up 4×. This is storage, not fabric." } },
    ],
    objectives: [
      { id: "ack", label: "Acknowledge the checkpoint storm", weight: 20, checkId: "ack-signal", params: { signal: "Checkpoint" } },
      { id: "inspect", label: "Inspect the node carrying the job", weight: 15, checkId: "inspect-node", params: { nodeId: "bullrun-n033" } },
      { id: "safe", label: "Do not preempt anything", weight: 25, checkId: "no-preempt", params: {} },
    ],
    success: { minScore: 65, requiredObjectives: ["ack", "safe"] },
    hints: [
      "The alert signal is 'Checkpoint storm'. The runbook of the same name explains the pattern.",
      "NCCL timeouts are a symptom, not a diagnosis. Check the storage signal before the fabric.",
      "Preempting a job would free GPUs but not the filesystem. It would just add churn.",
    ],
    debrief: `Checkpoint storms are a scheduled traffic jam. The fix is stagger or throttle checkpoints, not preemption. You kept the fleet calm and treated the symptom as a symptom.`,
    skills: ["storage contention", "red-herring diagnosis"],
    runbooks: ["checkpoint-storm"],
  },
  {
    id: "t1-firmware-drift",
    tier: 1,
    orderInTier: 5,
    title: "Firmware Drift",
    hook: "Fourteen nodes are one release behind. That's either nothing or everything.",
    minutes: 18,
    free: false,
    prerequisites: ["t0-eight-led-rule"],
    brief: `**Ticket #4460 · DONNER**

Fourteen nodes are on driver 550.54.14. The fleet baseline is 550.90.07. There's a known GSP timeout regression in the older release that shows up under sustained load.

This is a canary problem. Cordon two drifted nodes, acknowledge the alert, and leave the rest for the next maintenance window. Do not roll the whole cluster on a Tuesday afternoon.`,
    seed: 205,
    script: [],
    objectives: [
      { id: "ack", label: "Acknowledge the firmware drift alert", weight: 20, checkId: "ack-signal", params: { signal: "Firmware drift" } },
      { id: "cordon", label: "Cordon two drifted nodes", weight: 25, checkId: "cordon-count", params: { count: 2 } },
      { id: "safe", label: "Do not preempt any job", weight: 15, checkId: "no-preempt", params: {} },
    ],
    success: { minScore: 65, requiredObjectives: ["ack", "cordon"] },
    hints: [
      "The node drawer shows the driver version under the node identity.",
      "Cordon any two DONNER nodes; the exact IDs don't matter for the exercise.",
      "A canary is a small blast radius on purpose. Don't drain the fleet.",
    ],
    debrief: `Version drift is boring until it isn't. A 14-node canary is how you find the regression before it reaches 96 nodes. You limited the blast radius and left a clean path to the full rollout.`,
    skills: ["firmware management", "canary rollout"],
    runbooks: ["firmware-drift"],
  },
  xid79,
  xid48,
  rowRemap,
  hotHbm,
];

export const FREE_SHIFT_IDS = SHIFTS.filter((s) => s.free).map((s) => s.id);

export function getShift(id: string): Shift | undefined {
  return SHIFTS.find((s) => s.id === id);
}

export const TIER_META: Record<number, { name: string; blurb: string }> = {
  0: { name: "Orientation", blurb: "Learn the board. Nothing is on fire." },
  1: { name: "Daily operations", blurb: "Triage, drain, queue, hand off." },
  2: { name: "Diagnosis", blurb: "Attribute a failure to a component." },
  3: { name: "Scheduling & capacity", blurb: "Run the queue and defend the wait." },
  4: { name: "Incident command", blurb: "Run a SEV1 without panicking." },
  5: { name: "Reliability", blurb: "Accept, canary, retire." },
  6: { name: "Efficiency", blurb: "Goodput, power, carbon." },
  7: { name: "Capstone", blurb: "All of it at once." },
};

export const LOCKED_TIERS = [
  { tier: 3, shifts: 6, titles: ["The 1,024-GPU Ask", "Fairshare Fight", "Preempt With Care", "Swiss Cheese", "What Frees at 14:00", "Reservation Station"] },
  { tier: 4, shifts: 5, titles: ["SEV1: The Pod That Ate the Fabric", "Blast Radius", "The Crash Loop", "Comms Under Fire", "Postmortem, No Blame"] },
  { tier: 5, shifts: 6, titles: ["Burn-In Day", "Acceptance Test", "The Canary Rack", "MTTF Math", "Redfish and the BMC", "Spare Pool Economics"] },
  { tier: 6, shifts: 5, titles: ["Power Cap Poker", "PUE Doesn't Lie", "Goodput vs Utilization", "Tokens per Joule", "The Carbon Budget"] },
  { tier: 7, shifts: 3, titles: ["Black Friday: 4,096 GPUs at Risk", "New Site, Day One", "The Handoff"] },
];
