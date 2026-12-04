export interface RunbookStep {
  title: string;
  detail: string;
  action?: string;
}

export interface Runbook {
  slug: string;
  title: string;
  domain: "gpu" | "fabric" | "storage" | "scheduler" | "facility";
  severity: "SEV1" | "SEV2" | "SEV3";
  summary: string;
  symptoms: string[];
  confirm: { label: string; cli?: string; expected?: string }[];
  blastRadius: string;
  steps: RunbookStep[];
  rollback: string[];
  escalate: { team: string; via: string; sla: string };
  relatedXids: number[];
  free: boolean;
  updatedAt: string;
}

export const RUNBOOKS: Runbook[] = [
  {
    slug: "xid-79",
    title: "XID 79 — GPU fell off the bus",
    domain: "gpu",
    severity: "SEV1",
    summary:
      "The GPU is no longer reliably addressable over PCIe. This is usually a slot, riser, or switch problem wearing a GPU costume. Drain the node; do not keep restarting the job on it.",
    symptoms: [
      "XID 79 in the GPU event log",
      "PCIe replay counter climbing on the same node",
      "Jobs on the node fail or hang in collectives",
      "Sometimes paired with an IPMI critical interrupt",
    ],
    confirm: [
      { label: "Check the XID and the replay counter together", cli: "nvidia-smi -q -d XID,PCI", expected: "XID 79 + replay > 0" },
      { label: "Confirm the GPU is missing from the bus", cli: "lspci | grep -i nvidia", expected: "7 of 8 GPUs present" },
      { label: "Check the BMC for a critical interrupt", cli: "ipmitool sel list | tail -20", expected: "PCIe / slot event" },
    ],
    blastRadius:
      "One node (8 GPUs). Any gang job using it must requeue; on a 256-GPU job that can cost 20–40 minutes of progress.",
    steps: [
      { title: "Acknowledge the alert", detail: "Stop the pager before you start debugging." },
      { title: "Cordon the node", detail: "No new work lands while you investigate.", action: "cordon" },
      { title: "Drain the node", detail: "Requeue the job. The scheduler will place it on healthy hardware.", action: "drain" },
      { title: "Verify the requeue", detail: "Check the job's restart count and that it is running on a different node." },
      { title: "Open an RMA if the GPU does not reappear after a cold reseat", detail: "Do not return the node to service on a hunch.", action: "rma" },
    ],
    rollback: ["If the GPU reappears and the replay counter is flat for 30 minutes, return the node to service."],
    escalate: { team: "Hardware on-call (LATTICE)", via: "PagerDuty · hardware", sla: "15 min" },
    relatedXids: [79],
    free: true,
    updatedAt: "2031-02-18",
  },
  {
    slug: "xid-48",
    title: "XID 48 — double-bit ECC",
    domain: "gpu",
    severity: "SEV2",
    summary:
      "An uncorrectable memory error. Reset once and watch; a second event, or a reset that does not clear it, means the card leaves the fleet.",
    symptoms: ["XID 48", "ECC DBE counter increments", "Possible job crash or corrupted collective"],
    confirm: [
      { label: "Read the ECC counters", cli: "nvidia-smi -q -d ECC", expected: "Double-bit errors > 0" },
      { label: "Check the job log for a memory fault", cli: "dmesg -T | grep -i xid", expected: "Xid 48" },
    ],
    blastRadius: "One GPU. If it is part of a gang job, the whole job requeues.",
    steps: [
      { title: "Acknowledge and cordon", detail: "Protect the fleet from a repeat failure." },
      { title: "Reset the GPU", detail: "One reset is diagnostic. If the DBE returns, stop.", action: "reset" },
      { title: "Drain the node if the DBE persists", detail: "The card is degraded; it should not take production work.", action: "drain" },
      { title: "Open the RMA", detail: "Attach the ECC counters and XID history.", action: "rma" },
    ],
    rollback: ["If the reset clears the DBE and 24 hours pass with zero events, return to service."],
    escalate: { team: "Hardware on-call (LATTICE)", via: "PagerDuty · hardware", sla: "30 min" },
    relatedXids: [48, 94, 95],
    free: true,
    updatedAt: "2031-02-18",
  },
  {
    slug: "xid-74",
    title: "XID 74 — NVLink error",
    domain: "gpu",
    severity: "SEV2",
    summary:
      "A GPU-to-GPU link is corrupting traffic. Collectives degrade or hang. Check the NVLink counters and the peer GPUs before blaming the fabric.",
    symptoms: ["XID 74", "NVLink CRC errors", "All-reduce busbw below baseline", "NCCL hangs on one rank"],
    confirm: [
      { label: "Read NVLink error counters", cli: "nvidia-smi nvlink -e", expected: "CRC errors on one link" },
      { label: "Check the NVSwitch domain", cli: "nvidia-smi nvlink -s", expected: "Link down or degraded" },
    ],
    blastRadius: "One node's NVLink domain (up to 8 GPUs). A gang job using the node will slow down or hang.",
    steps: [
      { title: "Cordon the node", detail: "Stop new work from landing on a degraded domain.", action: "cordon" },
      { title: "Capture NVLink counters", detail: "Attach them to the ticket before resetting anything." },
      { title: "Reset the GPU pair", detail: "Transient CRC errors can clear; persistent ones cannot.", action: "reset" },
      { title: "Drain and RMA if the CRC returns", detail: "NVSwitch or cable issue; hardware needs hands.", action: "rma" },
    ],
    rollback: ["Return to service only after 30 minutes of clean NVLink counters under load."],
    escalate: { team: "Hardware on-call (LATTICE)", via: "PagerDuty · hardware", sla: "30 min" },
    relatedXids: [74],
    free: false,
    updatedAt: "2031-02-20",
  },
  {
    slug: "row-remap",
    title: "Row remap — contained vs failed",
    domain: "gpu",
    severity: "SEV3",
    summary:
      "XID 63 means HBM retired bad rows. Pending is normal wear. A failed remap (XID 64) is a dead card and an immediate removal.",
    symptoms: ["XID 63 or 64", "Row remap pending/failure flags", "Occasional correctable ECC"],
    confirm: [
      { label: "Check remap state", cli: "nvidia-smi -q | grep -A4 'Remapped Rows'", expected: "Pending: Yes / Failure: No" },
      { label: "Check for a second event", cli: "nvidia-smi -q -d XID", expected: "No repeat within 24h" },
    ],
    blastRadius: "One GPU. Contained remaps do not require eviction.",
    steps: [
      { title: "Acknowledge the alert", detail: "Record it; do not drain on a contained remap." },
      { title: "Verify containment", detail: "Pending yes, failure no = monitor. Failure yes = remove." },
      { title: "Watch for 24 hours", detail: "A second XID 63 within 24h is a trend; escalate." },
      { title: "Open the incident note", detail: "Write what you checked so the next shift does not repeat it." },
    ],
    rollback: ["No rollback required for contained remaps."],
    escalate: { team: "Hardware on-call (LATTICE)", via: "Slack · #hw-ops", sla: "4 h" },
    relatedXids: [63, 64],
    free: false,
    updatedAt: "2031-02-22",
  },
  {
    slug: "ecc-sbe-storm",
    title: "ECC SBE storm",
    domain: "gpu",
    severity: "SEV3",
    summary:
      "Correctable ECC errors are normal until the rate changes. A storm means the memory is degrading faster than the error budget allows.",
    symptoms: ["SBE counter climbing quickly", "Multiple GPUs on one node", "No XID yet"],
    confirm: [
      { label: "Compare SBE rate across the rack", cli: "dcgmi dmon -e 350,351 -d 100", expected: "One node clearly above peers" },
      { label: "Check HBM temperature", cli: "nvidia-smi -q -d TEMPERATURE", expected: "Mem temp within 5°C of throttle" },
    ],
    blastRadius: "One node, potentially a rack if thermal. Not an immediate outage.",
    steps: [
      { title: "Check thermal first", detail: "Heat raises ECC rates. Fix the inlet before replacing the card." },
      { title: "Track the rate over 30 minutes", detail: "One spike is noise; a slope is a trend." },
      { title: "Drain if the rate keeps climbing", detail: "Do not wait for the uncorrectable error.", action: "drain" },
    ],
    rollback: ["Return to service if the rate returns to baseline after cooling."],
    escalate: { team: "Hardware on-call (LATTICE)", via: "Slack · #hw-ops", sla: "4 h" },
    relatedXids: [48, 63, 92],
    free: false,
    updatedAt: "2031-02-24",
  },
  {
    slug: "thermal-excursion",
    title: "Thermal excursion",
    domain: "gpu",
    severity: "SEV2",
    summary:
      "GPU or HBM temperature above the safe band. Check the inlet, the fan tray, and the workload before capping the cluster.",
    symptoms: ["HBM > 88°C", "Inlet > 28°C", "Fan RPM pinned", "Throttle reason thermal"],
    confirm: [
      { label: "Read inlet and fan", cli: "ipmitool sdr | grep -i inlet", expected: "Inlet > 28°C or fan pinned" },
      { label: "Read HBM temps", cli: "nvidia-smi --query-gpu=memory.temperature --format=csv", expected: "> 88°C on one or more" },
    ],
    blastRadius: "One node, one rack, or the whole cluster if the facility cooling is down.",
    steps: [
      { title: "Identify the hottest rack", detail: "Use the rack heatmap; do not cap the whole fleet for one rack." },
      { title: "Cap power on the affected cluster", detail: "600 W/GPU buys margin without killing throughput.", action: "power-cap" },
      { title: "Drain nodes with pinned fans", detail: "A fan fault needs hands, not a reboot.", action: "drain" },
      { title: "Open a facility ticket", detail: "Inlet temperature is not a GPU problem." },
    ],
    rollback: ["Remove the cap once inlet returns below 26°C for 30 minutes."],
    escalate: { team: "Facility on-call", via: "PagerDuty · facilities", sla: "15 min" },
    relatedXids: [],
    free: true,
    updatedAt: "2031-02-25",
  },
  {
    slug: "firmware-drift",
    title: "Firmware drift",
    domain: "gpu",
    severity: "SEV3",
    summary:
      "A subset of nodes is one driver, NVSwitch, or BMC release behind the fleet baseline. That is a canary problem, not a cluster-wide rollout.",
    symptoms: ["Driver version mismatch in the node inventory", "GSP timeouts under sustained load", "Inconsistent NVLink counters"],
    confirm: [
      { label: "List the versions across the fleet", cli: "dcgmi discovery -l | grep -i version", expected: "One cohort behind" },
      { label: "Check the known regressions for the old release", cli: "grep -i gsp /var/log/messages | tail", expected: "GSP timeout signature" },
    ],
    blastRadius: "One cohort (typically 10–20 nodes). A bad rollout can take the whole cluster, which is why you canary.",
    steps: [
      { title: "Cordon the drifted cohort", detail: "Stop new work from landing on nodes you may need to reboot.", action: "cordon" },
      { title: "Pick two canaries", detail: "Update them first and run a 2-hour burn-in." },
      { title: "Verify the regression is gone", detail: "Check GSP timeouts and NCCL before touching the rest." },
      { title: "Schedule the window", detail: "Do not roll a cluster on a Tuesday afternoon." },
    ],
    rollback: ["Roll the canaries back to the previous driver and re-run the health check."],
    escalate: { team: "Platform on-call (LATTICE)", via: "Slack · #fleet", sla: "4 h" },
    relatedXids: [119],
    free: false,
    updatedAt: "2031-03-10",
  },
  {
    slug: "ib-link-flap",
    title: "IB link flap",
    domain: "fabric",
    severity: "SEV2",
    summary:
      "A backend link is bouncing. Every node on the rail sees CRC errors and collectives slow down or time out. Find the rail, not the job.",
    symptoms: ["Link down/up events", "BER above -10", "CRC delta climbing", "NCCL timeouts across many nodes"],
    confirm: [
      { label: "Check the link state", cli: "ibstat", expected: "State: Down or Polling" },
      { label: "Check error counters", cli: "perfquery -x", expected: "Symbol errors / link downed" },
      { label: "Check UFM for the rail", cli: "ufm show link <id>", expected: "Flap count > 0" },
    ],
    blastRadius: "All nodes on the rail (up to 96). Any multi-node job spanning them will degrade.",
    steps: [
      { title: "Acknowledge the fabric alert", detail: "Group by rail; do not open 96 incidents." },
      { title: "Identify affected jobs", detail: "The topology overlay shows the ranks behind the leaf." },
      { title: "Cordon the worst-affected nodes", detail: "Contain the blast radius while the switch team works.", action: "cordon" },
      { title: "Escalate to network on-call", detail: "You cannot fix a leaf from the GPU console." },
    ],
    rollback: ["Return nodes to service after 30 minutes of clean BER."],
    escalate: { team: "Network on-call", via: "PagerDuty · network", sla: "10 min" },
    relatedXids: [74],
    free: true,
    updatedAt: "2031-02-27",
  },
  {
    slug: "ber-degradation",
    title: "BER degradation",
    domain: "fabric",
    severity: "SEV3",
    summary:
      "The link is up but the bit error rate is drifting. This is the early warning before a flap; treat it as a maintenance signal, not an outage.",
    symptoms: ["BER above -11", "CRC errors slowly increasing", "No link down yet"],
    confirm: [
      { label: "Compare rails", cli: "ufm show fabric", expected: "One rail clearly worse" },
      { label: "Check the optic temperature", cli: "mlxlink -d <dev> -m", expected: "Temp near the high end" },
    ],
    blastRadius: "One rail, potentially hundreds of GPUs over time.",
    steps: [
      { title: "Open a fabric ticket", detail: "Schedule a port swap in the next window." },
      { title: "Watch the CRC slope", detail: "Flat is fine. A slope means the optic is going." },
      { title: "Do not drain the cluster", detail: "This is a warning, not an outage." },
    ],
    rollback: ["No action required if BER returns to baseline."],
    escalate: { team: "Network on-call", via: "Slack · #fabric", sla: "4 h" },
    relatedXids: [],
    free: false,
    updatedAt: "2031-02-28",
  },
  {
    slug: "rail-failure",
    title: "Rail failure",
    domain: "fabric",
    severity: "SEV1",
    summary:
      "A whole rail is down. Every node loses one GPU's worth of cross-node bandwidth; large collectives stall. This is a fabric incident, not a GPU incident.",
    symptoms: ["Rail link down", "All nodes show GPU N degraded", "NCCL hangs at scale", "Multiple job failures"],
    confirm: [
      { label: "Confirm the rail, not a node", cli: "ufm show rail <n>", expected: "All links down" },
      { label: "Check the leaf switch", cli: "ssh leaf-<n> 'show interface status'", expected: "Ports down" },
    ],
    blastRadius: "Whole cluster. Expect large-job failures and queue churn.",
    steps: [
      { title: "Declare a fabric incident", detail: "SEV1. Page network on-call." },
      { title: "Stop large job admissions on the cluster", detail: "Do not let a 1,024-GPU job start into a broken rail." },
      { title: "Drain the most affected nodes", detail: "Contain the churn.", action: "cordon" },
      { title: "Communicate to job owners", detail: "They will see timeouts and blame their code." },
    ],
    rollback: ["Resume admissions after the rail is up and NCCL passes."],
    escalate: { team: "Network on-call", via: "PagerDuty · network", sla: "5 min" },
    relatedXids: [74],
    free: false,
    updatedAt: "2031-03-01",
  },
  {
    slug: "nccl-timeout",
    title: "NCCL timeout triage",
    domain: "fabric",
    severity: "SEV2",
    summary:
      "NCCL timeouts are a symptom, not a diagnosis. Check storage, then fabric, then the user's code. The rank that times out is usually not the rank at fault.",
    symptoms: ["Collective timeout after N minutes", "One rank hangs", "Job exits with NCCL error"],
    confirm: [
      { label: "Check the slowest rank's node", cli: "nvidia-smi --query-gpu=utilization.gpu --format=csv", expected: "One GPU idle while peers wait" },
      { label: "Check storage throughput", cli: "slatefs stat --cluster <id>", expected: "Saturation during checkpoint" },
      { label: "Check the rail BER", cli: "ufm show rail <n>", expected: "CRC errors" },
    ],
    blastRadius: "One job, potentially hundreds of GPUs idle while it hangs.",
    steps: [
      { title: "Find the first timeout, not the last", detail: "The first rank to report is often healthy." },
      { title: "Rule out storage", detail: "Checkpoint storms look exactly like NCCL failures." },
      { title: "Rule out the fabric", detail: "Check rail BER and link flaps." },
      { title: "Only then look at user code", detail: "A dataloader stall can time out a collective." },
    ],
    rollback: ["Requeue the job after the underlying cause is cleared."],
    escalate: { team: "ML platform on-call", via: "Slack · #training-help", sla: "30 min" },
    relatedXids: [74],
    free: true,
    updatedAt: "2031-03-02",
  },
  {
    slug: "checkpoint-storm",
    title: "Checkpoint storm",
    domain: "storage",
    severity: "SEV3",
    summary:
      "Simultaneous checkpoint writes saturate SlateFS. Jobs slow down and collectives time out. Stagger the checkpoints; do not preempt.",
    symptoms: ["SlateFS throughput at ceiling", "Write latency spikes", "NCCL timeouts at :00 and :30"],
    confirm: [
      { label: "Check SlateFS throughput", cli: "slatefs stat --cluster potomac-bullrun", expected: "> 35 GB/s write" },
      { label: "Check which jobs are checkpointing", cli: "squeue -t RUNNING -o '%j %i'", expected: "Multiple large jobs at once" },
    ],
    blastRadius: "Every job on the cluster, for the duration of the write burst.",
    steps: [
      { title: "Identify the concurrent checkpoints", detail: "Usually 2–4 large jobs on the same minute." },
      { title: "Stagger the next interval", detail: "Move one job 10 minutes; the burst drops immediately." },
      { title: "Do not preempt", detail: "It frees GPUs, not the filesystem." },
    ],
    rollback: ["No rollback; the storm clears when the writes finish."],
    escalate: { team: "Storage on-call", via: "Slack · #storage", sla: "30 min" },
    relatedXids: [],
    free: false,
    updatedAt: "2031-03-03",
  },
  {
    slug: "slatefs-degradation",
    title: "SlateFS degradation",
    domain: "storage",
    severity: "SEV2",
    summary:
      "The parallel filesystem is serving reads or writes below baseline. Check the metadata servers and the RoCE fabric before blaming the training job.",
    symptoms: ["Read/write latency up", "Metadata ops slow", "Jobs stuck in dataloader"],
    confirm: [
      { label: "Check MDS health", cli: "slatefs mds status", expected: "One MDS degraded" },
      { label: "Check RoCE errors", cli: "ethtool -S <if> | grep -i error", expected: "Discards / retransmits" },
    ],
    blastRadius: "Every job on the cluster; training throughput drops across the board.",
    steps: [
      { title: "Check the storage fabric", detail: "RoCE loss looks like a slow filesystem." },
      { title: "Fail over the MDS if degraded", detail: "Storage on-call owns this; you own communication." },
      { title: "Pause large checkpoints", detail: "Reduce the write load while the backend recovers." },
    ],
    rollback: ["Resume normal checkpoint cadence when latency returns to baseline."],
    escalate: { team: "Storage on-call", via: "PagerDuty · storage", sla: "15 min" },
    relatedXids: [],
    free: false,
    updatedAt: "2031-03-04",
  },
  {
    slug: "stuck-drain",
    title: "Stuck drain",
    domain: "scheduler",
    severity: "SEV3",
    summary:
      "A node is draining but its job never leaves. Usually a gang job waiting on the rest of its allocation, or a checkpoint that never completes.",
    symptoms: ["Node in draining for > 15 min", "Job state running but no progress", "Queue cannot use the node"],
    confirm: [
      { label: "Check the job state", cli: "squeue -w <node> -o '%j %T %r'", expected: "Job waiting on resources / dependency" },
      { label: "Check checkpoint age", cli: "sacct -j <job> -o JobID,State,Elapsed", expected: "Checkpoint overdue" },
    ],
    blastRadius: "One node and one job. If the gang cannot requeue, the whole job is blocked.",
    steps: [
      { title: "Inspect the job, not the node", detail: "The node is fine; the scheduler is waiting." },
      { title: "Wait for the checkpoint if it is close", detail: "A forced kill loses more work." },
      { title: "Cancel and requeue if it is hung", detail: "A stuck checkpoint is worse than a restart.", action: "requeue" },
    ],
    rollback: ["Return the node to idle after the job leaves."],
    escalate: { team: "Scheduler on-call", via: "Slack · #scheduler", sla: "30 min" },
    relatedXids: [],
    free: true,
    updatedAt: "2031-03-05",
  },
  {
    slug: "queue-starvation",
    title: "Queue starvation",
    domain: "scheduler",
    severity: "SEV3",
    summary:
      "Low-priority jobs never start because large jobs keep preempting or reserving capacity. Fairshare should correct it; if it doesn't, check quotas.",
    symptoms: ["Research queue wait > 4h", "Preemption count high", "One team above its quota"],
    confirm: [
      { label: "Check fairshare", cli: "sshare -l", expected: "One account with a large deficit" },
      { label: "Check preemptions", cli: "sacct -S today -o JobID,State | grep PREEMPTED", expected: "Many low-priority jobs" },
    ],
    blastRadius: "One team's throughput; no hardware impact.",
    steps: [
      { title: "Check the quota, not the queue", detail: "Starvation is usually an allocation problem." },
      { title: "Raise the issue with the owning team", detail: "The scheduler is doing what it was told." },
      { title: "Do not raise priority globally", detail: "That just moves the starvation." },
    ],
    rollback: ["No rollback; the queue rebalances as jobs finish."],
    escalate: { team: "Capacity planning", via: "Slack · #capacity", sla: "1 business day" },
    relatedXids: [],
    free: false,
    updatedAt: "2031-03-06",
  },
  {
    slug: "preemption-storm",
    title: "Preemption storm",
    domain: "scheduler",
    severity: "SEV2",
    summary:
      "A large job keeps failing and requeueing, preempting hundreds of smaller jobs each time. Break the crash loop before the churn eats the fleet.",
    symptoms: ["One job with restart count > 5", "Hundreds of preemptions per hour", "Cluster goodput dropping"],
    confirm: [
      { label: "Find the job with the most restarts", cli: "squeue -o '%j %r %R' | sort -k2 -nr | head", expected: "Same job, many restarts" },
      { label: "Check the failure attribution", cli: "sacct -j <job> -o JobID,State,ExitCode", expected: "NODE_FAIL or TIMEOUT" },
    ],
    blastRadius: "Whole cluster: the requeue/preempt cycle can churn thousands of GPUs.",
    steps: [
      { title: "Hold the crashing job", detail: "Stop the loop before diagnosing." },
      { title: "Check the node health history", detail: "Repeated NODE_FAIL means bad hardware is still in rotation." },
      { title: "Fix the node, then release the job", detail: "Requeueing into the same bad node is a loop." },
    ],
    rollback: ["Release the job after the bad node is out of rotation."],
    escalate: { team: "Scheduler on-call", via: "PagerDuty · scheduler", sla: "15 min" },
    relatedXids: [79],
    free: false,
    updatedAt: "2031-03-07",
  },
  {
    slug: "crash-loop",
    title: "Crash loop",
    domain: "scheduler",
    severity: "SEV2",
    summary:
      "A job restarts, fails at the same place, and restarts again. It is either a bad node or a bad checkpoint. Distinguish before you requeue a third time.",
    symptoms: ["Restart count climbing", "Same exit code", "Same node or same step"],
    confirm: [
      { label: "Compare nodes across restarts", cli: "sacct -j <job> -o JobID,NodeList,State", expected: "Same node every time" },
      { label: "Check checkpoint integrity", cli: "slatefs ls -l <ckpt>", expected: "Truncated or old" },
    ],
    blastRadius: "One job, but it can occupy a large allocation while looping.",
    steps: [
      { title: "Hold the job", detail: "Stop the churn." },
      { title: "Check whether the node changed", detail: "Same node = hardware. Different node = code or checkpoint." },
      { title: "Drain the node or roll back the checkpoint", detail: "Pick one, verify, then release." },
    ],
    rollback: ["Release the job after the fix; watch the first 10 minutes."],
    escalate: { team: "ML platform on-call", via: "Slack · #training-help", sla: "30 min" },
    relatedXids: [79, 48],
    free: false,
    updatedAt: "2031-03-08",
  },
  {
    slug: "liquid-leak",
    title: "Liquid leak",
    domain: "facility",
    severity: "SEV1",
    summary:
      "A leak sensor tripped on a liquid-cooled rack. Power and water do not mix; evacuate the rack and let facilities take the lead.",
    symptoms: ["Leak sensor trip", "Coolant pressure drop", "Supply/return temperature divergence"],
    confirm: [
      { label: "Confirm the sensor", cli: "dcim sensors --rack <id>", expected: "Leak: wet" },
      { label: "Check the CDU", cli: "cdu status", expected: "Pressure below setpoint" },
    ],
    blastRadius: "One rack immediately; the whole hall if the CDU is involved.",
    steps: [
      { title: "Evacuate the rack", detail: "Drain and power down. Do not troubleshoot with your hands." },
      { title: "Page facilities", detail: "This is their incident; you own the compute side." },
      { title: "Move the jobs", detail: "Requeue onto air-cooled capacity if available." },
      { title: "Do not re-energize", detail: "Facilities signs off before power returns." },
    ],
    rollback: ["Only after facilities confirms dry and the CDU is stable."],
    escalate: { team: "Facility on-call", via: "PagerDuty · facilities", sla: "5 min" },
    relatedXids: [],
    free: false,
    updatedAt: "2031-03-09",
  },
];

export function getRunbook(slug: string): Runbook | undefined {
  return RUNBOOKS.find((r) => r.slug === slug);
}
