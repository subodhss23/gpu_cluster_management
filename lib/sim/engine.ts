import type {
  ActionEntry,
  Alert,
  Allocation,
  Chaos,
  Cluster,
  ClusterId,
  FabricLink,
  Gpu,
  HistoryPoint,
  Incident,
  Job,
  Kpis,
  Node,
  Severity,
  Shift,
  ShiftRun,
  SimEvent,
  SimState,
  Site,
  Team,
} from "@/lib/sim/types";
import {
  CLUSTERS,
  CLUSTER_SPECS,
  SITES,
  TEAMS,
  createLinks,
  createNodesAndGpus,
  createSeedJobs,
  nodeIdFor,
  teamFor,
} from "@/lib/data/world";
import { Rng, clamp, round } from "@/lib/sim/rng";
import { checkObjective } from "@/lib/sim/objectives";

export const TICK_MS = 1000;
export const SIM_SECONDS_PER_TICK = 30;
export const START_CLOCK_MS = Date.UTC(2031, 2, 14, 2, 41, 7);

const CHAOS_MULT: Record<Chaos, number> = {
  calm: 0.4,
  normal: 1,
  "bad-week": 3,
  "hell-week": 7,
};

function uid(prefix: string, n: number): string {
  return `${prefix}-${String(n).padStart(4, "0")}`;
}

function p95(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

export function createInitialState(seed: number): SimState {
  const clockMs = START_CLOCK_MS;
  const { nodes, gpus } = createNodesAndGpus(seed);
  const jobs = createSeedJobs(clockMs);
  const links = createLinks();
  const state: SimState = {
    version: 0,
    seed,
    clockMs,
    speed: 1,
    tickCount: 0,
    chaos: "normal",
    sites: SITES,
    clusters: CLUSTERS,
    teams: TEAMS,
    nodes,
    gpus,
    jobs,
    alerts: [],
    incidents: [],
    links,
    events: [],
    actionLog: [],
    history: [],
    clusterHistory: {},
    kpis: {
      healthPct: 100,
      allocatableGpus: 2240,
      totalGpus: 2240,
      runningJobs: 0,
      pendingJobs: 0,
      queueP95Min: 0,
      ettr: 0.89,
      openIncidents: 0,
      powerMW: 3.3,
      pue: 1.18,
      costToday: 0,
      utilization: 0,
      freeGpus: 2240,
    },
    powerCaps: {},
    viewedClusters: [],
    startedAt: clockMs,
  };
  return state;
}

export class SimEngine {
  state: SimState;
  private listeners = new Set<() => void>();
  private rng: Rng;
  private nodeById = new Map<string, Node>();
  private gpuById = new Map<string, Gpu>();
  private jobById = new Map<string, Job>();
  private teamById = new Map<string, Team>();
  private clusterById = new Map<string, Cluster>();
  private siteById = new Map<string, Site>();
  private linkById = new Map<string, FabricLink>();
  private baseInlet = new Map<string, number>();
  private linkRestoreAt = new Map<string, number>();
  private alertCooldown = new Map<string, number>();
  private alertSeq = 1;
  private incidentSeq = 1;
  private eventSeq = 1;
  private ambientSeq = 1;
  private paused = false;
  private tickErrors = 0;
  private started = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private onShiftComplete?: (run: ShiftRun) => void;

  constructor(seed: number) {
    this.state = createInitialState(seed);
    this.rng = new Rng(seed);
    this.rebuildIndexes();
    this.seedFleet();
  }

  // ---------------------------------------------------------------- lifecycle

  start(): void {
    if (this.started) return;
    this.started = true;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  stop(): void {
    this.started = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.emit();
  }

  isPaused(): boolean {
    return this.paused;
  }

  setOnShiftComplete(fn: (run: ShiftRun) => void): void {
    this.onShiftComplete = fn;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.state.version;

  private emit(): void {
    for (const l of this.listeners) l();
  }

  private bump(): void {
    this.state.version++;
    this.emit();
  }

  setSpeed(speed: 1 | 4 | 12): void {
    this.state.speed = speed;
    this.bump();
  }

  setChaos(chaos: Chaos): void {
    this.state.chaos = chaos;
    this.bump();
  }

  reset(seed = this.state.seed): void {
    this.paused = false;
    const shift = this.state.shift?.def;
    this.state = createInitialState(seed);
    this.rng = new Rng(seed);
    this.rebuildIndexes();
    this.seedFleet();
    if (shift) this.applyShift(shift);
    this.bump();
  }

  private rebuildIndexes(): void {
    this.nodeById = new Map(this.state.nodes.map((n) => [n.id, n]));
    this.gpuById = new Map(this.state.gpus.map((g) => [g.id, g]));
    this.jobById = new Map(this.state.jobs.map((j) => [j.id, j]));
    this.teamById = new Map(this.state.teams.map((t) => [t.id, t]));
    this.clusterById = new Map(this.state.clusters.map((c) => [c.id, c]));
    this.siteById = new Map(this.state.sites.map((s) => [s.id, s]));
    this.linkById = new Map(this.state.links.map((l) => [l.id, l]));
    this.baseInlet = new Map(this.state.nodes.map((n) => [n.id, n.inletC]));
    this.alertSeq = 1;
    this.incidentSeq = 1;
    this.eventSeq = 1;
    this.ambientSeq = 1;
    this.alertCooldown = new Map();
    this.linkRestoreAt = new Map();
  }

  private seedFleet(): void {
    const running = this.state.jobs
      .filter((j) => j.state === "running")
      .sort((a, b) => b.priority - a.priority || a.submittedAt - b.submittedAt);
    for (const job of running) this.allocate(job);

    // seeded history so the dashboard is not empty on first paint
    const baseByCluster: Record<string, number> = {
      "potomac-bullrun": 91,
      "potomac-occoquan": 96,
      "tahoe-donner": 84,
      "tahoe-rubicon": 62,
      "liffey-shannon": 78,
      "potomac-staging": 20,
    };
    for (let i = 179; i >= 0; i--) {
      const t = this.state.clockMs - i * 30_000;
      const util = 87 + Math.sin(i / 9) * 3 + Rng.noise(this.state.seed, "fleet-util", i) * 1.5;
      const point: HistoryPoint = {
        t,
        util: round(util, 1),
        powerMW: round(1.5 + util * 0.0025 + Rng.noise(this.state.seed, "fleet-pw", i) * 0.04, 2),
        queue: round(14 + Math.sin(i / 14) * 5 + Rng.noise(this.state.seed, "fleet-q", i) * 3, 1),
        ettr: round(0.89 + Rng.noise(this.state.seed, "fleet-ettr", i) * 0.015, 3),
      };
      this.state.history.push(point);
      for (const c of this.state.clusters) {
        const base = baseByCluster[c.id] ?? 50;
        if (!this.state.clusterHistory[c.id]) this.state.clusterHistory[c.id] = [];
        this.state.clusterHistory[c.id].push({
          t,
          util: round(clamp(base + Math.sin(i / 11 + c.nodeCount) * 4 + Rng.noise(this.state.seed, c.id + i, i) * 2, 0, 100), 1),
          powerMW: round((c.gpuCount * c.tdpW * 0.6) / 1_000_000 + 0.1, 2),
          queue: 0,
          ettr: point.ettr,
        });
      }
    }

    const alert1: Alert = {
      id: uid("alt", this.alertSeq++),
      t: this.state.clockMs - 22 * 60_000,
      severity: "SEV3",
      title: "XID 63 · row remap recorded",
      entityKind: "gpu",
      entityId: "shannon-n012-g4",
      signal: "XID 63",
      groupKey: "xid63-shannon-n012-g4",
      acked: false,
      incidentId: "INC-2031-0314-01",
      detail: "Row remapping event recorded on HBM. Node is schedulable; monitor for a second event.",
    };
    const alert2: Alert = {
      id: uid("alt", this.alertSeq++),
      t: this.state.clockMs - 46 * 60_000,
      severity: "SEV4",
      title: "Firmware drift · 14 nodes",
      entityKind: "cluster",
      entityId: "tahoe-donner",
      signal: "Firmware drift",
      groupKey: "fw-donner",
      acked: false,
      detail: "14 nodes are on driver 550.54.14 while the fleet baseline is 550.90.07. Canary before touching.",
    };
    const alert3: Alert = {
      id: uid("alt", this.alertSeq++),
      t: this.state.clockMs - 61 * 60_000,
      severity: "SEV4",
      title: "Queue p95 above target",
      entityKind: "cluster",
      entityId: "potomac-bullrun",
      signal: "Queue wait",
      groupKey: "queue-bullrun",
      acked: true,
      detail: "Priority queue p95 crossed 21 minutes. One 256-GPU job is waiting on resources.",
    };
    this.state.alerts = [alert1, alert2, alert3];

    const job = this.state.jobs.find((j) => j.name === "atlas-meridian4-pretrain-405b");
    const seededGpu = this.gpuById.get("shannon-n012-g4");
    if (seededGpu) {
      seededGpu.xidLast = 63;
      seededGpu.xidCount24h = 2;
      seededGpu.rowRemapPending = true;
      seededGpu.state = "warn";
    }

    this.state.incidents = [
      {
        id: "INC-2031-0314-01",
        sev: 3,
        title: "Row remap on shannon-n012",
        status: "acknowledged",
        openedAt: this.state.clockMs - 24 * 60_000,
        owner: "M-88214",
        alertIds: [alert1.id],
        affected: {
          nodes: ["shannon-n012"],
          jobs: job ? [job.id] : [],
          teams: job ? [job.teamId] : [],
          gpus: 8,
        },
        timeline: [
          { t: this.state.clockMs - 24 * 60_000, kind: "auto", text: "XID 63 recorded on shannon-n012-g4.", actor: "DCGM" },
          { t: this.state.clockMs - 20 * 60_000, kind: "note", text: "Row remap is contained. Node remains in rotation; watching for a second event.", actor: "M-88214" },
        ],
      },
    ];
    this.incidentSeq = 2;

    this.addEvent("node.health", "info", "Periodic health checks passed on 278/280 nodes.", "fleet", "fleet");
    this.addEvent("job.started", "info", "atlas-meridian4-pretrain-405b is running on 32 nodes.", "job", "atlas-meridian4-pretrain-405b");
    this.addEvent("link.ber", "warn", "SHANNON rail 3 BER trending up over the last hour.", "link", "shannon-rail-3");
    this.addEvent("firmware.drift", "warn", "14 nodes on DONNER are one driver release behind.", "cluster", "tahoe-donner");
    this.addEvent("job.submitted", "info", "atlas-meridian4-pretrain-1t submitted by ATLAS · 256 GPUs.", "job", "atlas-meridian4-pretrain-1t");

    // settle the thermal model so first paint shows steady-state temps, not a cold fleet
    for (let i = 0; i < 45; i++) this.updateMetrics(0);
    this.updateKpis();
    this.state.version = 1;
  }

  // ---------------------------------------------------------------- helpers

  private addEvent(type: string, severity: SimEvent["severity"], message: string, entityKind: string, entityId: string): void {
    this.state.events.unshift({
      id: uid("evt", this.eventSeq++),
      t: this.state.clockMs,
      type,
      severity,
      message,
      entityKind,
      entityId,
    });
    if (this.state.events.length > 200) this.state.events.length = 200;
  }

  private jobsOnNode(nodeId: string): Job[] {
    return this.state.jobs.filter(
      (j) => j.state === "running" && j.allocation.some((a) => a.nodeId === nodeId),
    );
  }

  private jobForGpu(gpuId: string): Job | undefined {
    const id = this.gpuById.get(gpuId)?.jobId;
    return id ? this.jobById.get(id) : undefined;
  }

  private freeNodes(clusterId: ClusterId, count: number): Node[] {
    const candidates = this.state.nodes.filter(
      (n) => n.clusterId === clusterId && n.state === "idle",
    );
    return candidates.slice(0, count);
  }

  private allocate(job: Job): boolean {
    const needed = Math.ceil(job.gpus / job.gpusPerNode);
    const nodes = this.freeNodes(job.clusterId, needed);
    if (nodes.length < needed) {
      job.state = "pending";
      job.reason = "Resources";
      return false;
    }
    const allocation: Allocation[] = [];
    for (const node of nodes) {
      const indices = Array.from({ length: Math.min(8, job.gpus - allocation.length * 8) }, (_, i) => i);
      allocation.push({ nodeId: node.id, gpuIndices: indices });
      node.state = "allocated";
      node.stateSince = this.state.clockMs;
      for (const idx of indices) {
        const gpu = this.gpuById.get(`${node.id}-g${idx}`);
        if (gpu) {
          gpu.jobId = job.id;
          gpu.state = gpu.state === "critical" ? "critical" : "ok";
        }
      }
    }
    job.allocation = allocation;
    job.nodeCount = nodes.length;
    job.state = "running";
    job.reason = undefined;
    if (!job.startedAt) {
      job.startedAt = this.state.clockMs;
      job.phase = "warmup";
      job.phaseEndsAt = this.state.clockMs + 5 * 60_000;
    }
    return true;
  }

  private freeJob(job: Job): void {
    for (const alloc of job.allocation) {
      for (const idx of alloc.gpuIndices) {
        const gpu = this.gpuById.get(`${alloc.nodeId}-g${idx}`);
        if (gpu && gpu.jobId === job.id) {
          gpu.jobId = undefined;
          gpu.utilPct = 1;
          gpu.powerW = 70;
        }
      }
      const node = this.nodeById.get(alloc.nodeId);
      if (node && this.jobsOnNodeExcept(node.id, job.id).length === 0) {
        if (node.state === "allocated") node.state = "idle";
        // draining, repair, offline and burn-in keep their state
      }
    }
    job.allocation = [];
  }

  private jobsOnNodeExcept(nodeId: string, jobId: string): Job[] {
    return this.state.jobs.filter(
      (j) =>
        j.id !== jobId &&
        j.state === "running" &&
        j.allocation.some((a) => a.nodeId === nodeId),
    );
  }

  // ---------------------------------------------------------------- tick

  tick(): void {
    if (this.paused) return;
    try {
      this.step();
    } catch (err) {
      this.handleTickError(err);
    }
  }

  private step(): void {
    this.state.clockMs += SIM_SECONDS_PER_TICK * 1000 * this.state.speed;
    this.state.tickCount++;

    this.runScript();
    this.maybeSubmitAmbient();
    this.updateJobs();
    this.allocatePending();
    this.restoreLinks();
    this.updateMetrics(this.state.speed);
    this.maybeFault();
    this.evaluateAlerts();
    this.updateKpis();
    this.updateHistory();
    this.evaluateShift();
    this.state.version++;
    this.emit();
  }

  private handleTickError(err: unknown): void {
    this.tickErrors++;
    console.error("[goodput:sim] tick failed", err);
    try {
      this.state.events.unshift({
        id: `evt-err-${this.tickErrors}`,
        t: this.state.clockMs,
        type: "sim.error",
        severity: "crit",
        message: "Simulation tick failed; last known state kept.",
        entityKind: "fleet",
        entityId: "fleet",
      });
      this.state.version++;
      this.emit();
    } catch {
      // last resort: stop rather than spin
    }
    if (this.tickErrors >= 3) {
      console.error("[goodput:sim] stopping after 3 consecutive tick failures");
      this.stop();
    }
  }

  private updateJobs(): void {
    for (const job of this.state.jobs) {
      if (job.state !== "running") continue;
      const elapsedMin = (this.state.clockMs - (job.startedAt ?? this.state.clockMs)) / 60_000;
      if (elapsedMin >= job.walltimeMin) {
        this.completeJob(job);
        continue;
      }
      if (this.state.clockMs >= job.phaseEndsAt) {
        const rng = this.rng.stream("jobs");
        if (job.phase === "compute") {
          const next = rng.chance(0.45) ? "checkpoint" : rng.chance(0.2) ? "comm" : "compute";
          job.phase = next;
          job.phaseEndsAt =
            this.state.clockMs +
            (next === "checkpoint" ? rng.int(1, 3) : next === "comm" ? rng.int(1, 2) : rng.int(8, 24)) * 60_000;
          if (next === "checkpoint") {
            job.lastCheckpointAt = this.state.clockMs;
            this.addEvent("job.checkpoint", "info", `${job.name} checkpoint written (${Math.round(job.progressPct)}%).`, "job", job.id);
          }
        } else {
          job.phase = "compute";
          job.phaseEndsAt = this.state.clockMs + rng.int(10, 26) * 60_000;
        }
      }
      const minutesThisTick = (SIM_SECONDS_PER_TICK * this.state.speed) / 60;
      job.progressPct = Math.min(
        100,
        job.progressPct + (minutesThisTick / job.walltimeMin) * 100 * (job.state === "running" ? 1 : 0),
      );
      if (job.progressPct >= 100) this.completeJob(job);
    }
  }

  private completeJob(job: Job): void {
    this.freeJob(job);
    job.state = "completed";
    job.endedAt = this.state.clockMs;
    job.progressPct = 100;
    this.addEvent("job.completed", "info", `${job.name} completed (${job.gpus} GPUs).`, "job", job.id);
  }

  private allocatePending(): void {
    const pending = this.state.jobs
      .filter((j) => j.state === "pending")
      .sort((a, b) => b.priority - a.priority || a.submittedAt - b.submittedAt);
    for (const job of pending) {
      const needed = Math.ceil(job.gpus / job.gpusPerNode);
      const free = this.freeNodes(job.clusterId, needed);
      if (free.length >= needed) {
        this.allocate(job);
        this.addEvent("job.started", "info", `${job.name} started on ${needed} nodes.`, "job", job.id);
      } else {
        job.reason = this.reasonFor(job);
      }
    }
  }

  private reasonFor(job: Job): Job["reason"] {
    const cluster = this.clusterById.get(job.clusterId);
    if (!cluster) return "Resources";
    const idle = this.state.nodes.filter(
      (n) => n.clusterId === job.clusterId && n.state === "idle",
    ).length;
    if (idle < Math.ceil(job.gpus / 8)) return "Resources";
    if (!job.preemptible && job.priority < 500) return "Priority";
    return "Resources";
  }

  private maybeSubmitAmbient(): void {
    if (this.state.shift) return;
    const running = this.state.jobs.filter((j) => j.state === "running").length;
    const pending = this.state.jobs.filter((j) => j.state === "pending").length;
    if (running > 34 || pending > 12) return;
    const rng = this.rng.stream("ambient");
    if (!rng.chance(0.22)) return;
    const templates = [
      { teamId: "sentinel", gpus: 8, partition: "train-standard" as const, walltimeMin: 30, priority: 500 },
      { teamId: "sentinel", gpus: 16, partition: "train-standard" as const, walltimeMin: 45, priority: 500 },
      { teamId: "oracle", gpus: 8, partition: "research" as const, walltimeMin: 60, priority: 300 },
      { teamId: "oracle", gpus: 32, partition: "research" as const, walltimeMin: 90, priority: 300 },
      { teamId: "forge", gpus: 32, partition: "train-standard" as const, walltimeMin: 120, priority: 700 },
      { teamId: "prism", gpus: 16, partition: "train-standard" as const, walltimeMin: 90, priority: 600 },
      { teamId: "relay", gpus: 16, partition: "inference-prod" as const, walltimeMin: 30, priority: 800 },
    ];
    const t = templates[Math.floor(rng.next() * templates.length)];
    const cluster = rng.pick(CLUSTERS.filter((c) => c.id !== "potomac-staging"));
    const team = teamFor(t.teamId);
    const job: Job = {
      id: `amb-${this.ambientSeq++}`,
      name: `${t.teamId}-${cluster.hardware.toLowerCase()}-${this.ambientSeq}`,
      teamId: t.teamId,
      clusterId: cluster.id,
      partition: t.partition,
      state: "pending",
      gpus: t.gpus,
      gpusPerNode: 8,
      priority: t.priority,
      preemptible: t.teamId === "oracle" || t.teamId === "sentinel",
      submittedAt: this.state.clockMs,
      walltimeMin: t.walltimeMin,
      checkpointIntervalMin: 10,
      restartCount: 0,
      phase: "warmup",
      phaseEndsAt: this.state.clockMs + 5 * 60_000,
      progressPct: 0,
      goodput: 0.8,
      mfu: 0.4,
      allocation: [],
      reason: "Resources",
      nodeCount: Math.ceil(t.gpus / 8),
    };
    this.state.jobs.push(job);
    this.jobById.set(job.id, job);
    this.addEvent("job.submitted", "info", `${job.name} submitted by ${team.name} · ${job.gpus} GPUs.`, "job", job.id);
    if (this.state.jobs.length > 120) {
      this.state.jobs = this.state.jobs.filter(
        (j) => j.state === "running" || j.state === "pending",
      );
      this.jobById = new Map(this.state.jobs.map((j) => [j.id, j]));
    }
  }

  private restoreLinks(): void {
    for (const [id, at] of this.linkRestoreAt) {
      if (this.state.clockMs >= at) {
        const link = this.linkById.get(id);
        if (link) {
          link.up = true;
          link.ber = -13.5;
          this.addEvent("link.up", "info", `${id} restored. BER back to baseline.`, "link", id);
        }
        this.linkRestoreAt.delete(id);
      }
    }
  }

  private updateMetrics(speed: number): void {
    const rng = this.rng.stream("metrics");
    const perCluster = new Map<string, number>();
    for (const node of this.state.nodes) {
      const cluster = this.clusterById.get(node.clusterId);
      if (!cluster) continue;
      const offline = node.state === "offline" || node.state === "repair";
      const base = this.baseInlet.get(node.id) ?? 22;
      node.inletC = round(node.inletC + (base - node.inletC) * 0.02, 1);
      let nodePower = 1.5;
      let utilSum = 0;
      for (let i = 0; i < 8; i++) {
        const gpu = this.gpuById.get(`${node.id}-g${i}`);
        if (!gpu) continue;
        const job = gpu.jobId ? this.jobById.get(gpu.jobId) : undefined;
        let util = 2 + rng.range(0, 3);
        if (job && job.state === "running" && !offline) {
          const phaseLoad =
            job.phase === "compute" ? 93 : job.phase === "comm" ? 42 : job.phase === "checkpoint" ? 14 : 55;
          const straggler = rng.chance(0.06) ? rng.range(8, 18) : 0;
          util = clamp(
            phaseLoad + rng.range(-3, 3) + Rng.noise(this.state.seed, gpu.id, this.state.tickCount) * 2 - straggler,
            0,
            100,
          );
        }
        const cap = this.state.powerCaps[node.clusterId];
        let power = 65 + (gpu.tdpW - 65) * Math.pow(util / 100, 1.3);
        if (cap) power = Math.min(power, cap);
        const factor = 0.065 * (700 / gpu.tdpW);
        const target = node.inletC + 8 + factor * power;
        gpu.tempC = round(gpu.tempC + (target - gpu.tempC) * 0.16 + rng.range(-0.25, 0.25), 1);
        gpu.memTempC = round(gpu.tempC + 3.6 + rng.range(-0.2, 0.2), 1);
        gpu.powerW = Math.round(power);
        gpu.utilPct = Math.round(util);
        gpu.memUsedPct = Math.round(clamp(util * 0.86 + rng.range(0, 8), 0, 99));
        const baseClock = gpu.model === "A100-SXM-80GB" ? 1410 : gpu.model === "B200" ? 1965 : 1980;
        gpu.smClockMhz =
          util < 10 ? 345 : gpu.tempC > 92 ? Math.round(baseClock * 0.72) : gpu.tempC > 87 ? Math.round(baseClock * 0.86) : baseClock - Math.round(rng.range(0, 25));
        gpu.throttle =
          cap && power >= cap - 1
            ? "sw-power"
            : gpu.tempC > 92
              ? "hw-slowdown"
              : gpu.tempC > 87
                ? "thermal"
                : undefined;
        if (gpu.tempC > 88 && gpu.state === "ok") gpu.state = "warn";
        if (gpu.tempC < 84 && gpu.state === "warn" && !gpu.xidLast && !gpu.rowRemapPending && gpu.eccDbe === 0) gpu.state = "ok";
        gpu.utilPct = offline ? 0 : gpu.utilPct;
        if (offline) {
          gpu.powerW = 62;
          gpu.tempC = round(gpu.tempC + (32 - gpu.tempC) * 0.02, 1);
          gpu.smClockMhz = 345;
        }
        nodePower += gpu.powerW / 1000;
        utilSum += gpu.utilPct;
      }
      node.powerKW = round(nodePower, 2);
      node.fanRpm = Math.round(clamp(3900 + (utilSum / 8) * 42 + node.inletC * 55, 3200, 13500));
      perCluster.set(node.clusterId, (perCluster.get(node.clusterId) ?? 0) + nodePower);
    }
    void speed;
  }

  private maybeFault(): void {
    if (this.state.shift) return;
    const mult = CHAOS_MULT[this.state.chaos];
    if (!this.rng.stream("faults").chance(0.0035 * mult)) return;
    const rng = this.rng.stream("faults");
    const clusters = CLUSTERS.filter((c) => c.id !== "potomac-staging");
    const cluster = rng.pick(clusters);
    const nodes = this.state.nodes.filter((n) => n.clusterId === cluster.id && n.state !== "offline");
    if (!nodes.length) return;
    const node = rng.pick(nodes);
    const gpu = this.gpuById.get(`${node.id}-g${rng.int(0, 7)}`);
    if (!gpu) return;
    const roll = rng.next();
    if (roll < 0.08) this.injectXid(gpu, 79);
    else if (roll < 0.16) this.injectXid(gpu, 48);
    else if (roll < 0.26) this.injectXid(gpu, 74);
    else if (roll < 0.36) this.injectXid(gpu, 63);
    else if (roll < 0.56) {
      gpu.eccSbe += rng.int(2, 9);
      gpu.state = "warn";
      this.pushAlert("SEV4", "ECC SBE increasing", "gpu", gpu.id, "ECC SBE", `gpu-ecc-${gpu.id}`, `Correctable ECC count is ${gpu.eccSbe}.`);
    } else if (roll < 0.72) {
      this.raiseInlet(node, 6);
    } else if (roll < 0.9) {
      const links = this.state.links.filter((l) => l.clusterId === cluster.id && l.up);
      if (links.length) {
        const link = rng.pick(links);
        this.flapLink(link, rng.int(6, 18));
      }
    } else if (roll < 0.96) {
      this.psuEvent(node);
    } else {
      gpu.rowRemapPending = true;
      gpu.state = "warn";
      this.pushAlert("SEV3", "Row remap pending", "gpu", gpu.id, "Row remap", `gpu-remap-${gpu.id}`, "XID 63. HBM row remap recorded; no immediate action required, watch for a failure.");
    }
  }

  injectXid(gpu: Gpu, code: number): void {
    gpu.xidLast = code;
    gpu.xidCount24h++;
    if (code === 63) {
      gpu.rowRemapPending = true;
      gpu.state = "warn";
      this.pushAlert("SEV3", "XID 63 · row remap recorded", "gpu", gpu.id, "XID 63", `xid63-${gpu.id}`, "Row remap recorded. Node is still schedulable.");
    } else if (code === 48) {
      gpu.eccDbe++;
      gpu.state = "critical";
      this.pushAlert("SEV2", "XID 48 · double-bit ECC", "gpu", gpu.id, "XID 48", `xid48-${gpu.id}`, "Uncorrectable memory error. Reset the GPU; a second event means RMA.");
    } else if (code === 74) {
      gpu.nvlinkCrc++;
      gpu.state = "warn";
      this.pushAlert("SEV2", "XID 74 · NVLink error", "gpu", gpu.id, "XID 74", `xid74-${gpu.id}`, "NVLink CRC error. Collectives on this node are degraded.");
    } else if (code === 79) {
      gpu.pcieReplay += 3;
      gpu.state = "critical";
      this.pushAlert("SEV1", "XID 79 · GPU fell off the bus", "gpu", gpu.id, "XID 79", `xid79-${gpu.id}`, "PCIe replay counter is climbing. The GPU is not reliably addressable.");
    }
    this.addEvent("gpu.xid", code === 79 ? "crit" : "warn", `XID ${code} on ${gpu.id}.`, "gpu", gpu.id);
  }

  raiseInlet(node: Node, delta: number): void {
    node.inletC = round(node.inletC + delta, 1);
    this.addEvent("thermal.warn", "warn", `Inlet temperature on ${node.id} jumped to ${node.inletC}°C.`, "node", node.id);
  }

  flapLink(link: FabricLink, restoreTicks: number): void {
    link.up = false;
    link.ber = -7.2;
    link.crcDelta += 42;
    link.flaps++;
    this.linkRestoreAt.set(link.id, this.state.clockMs + restoreTicks * SIM_SECONDS_PER_TICK * 1000);
    this.pushAlert("SEV2", `IB link flap · rail ${link.rail}`, "link", link.id, "IB link", `link-${link.id}`, `${link.nodeIds.length} nodes share this rail. Expect NCCL degradation or timeouts.`);
    this.addEvent("link.flap", "crit", `${link.id} went down.`, "link", link.id);
  }

  private psuEvent(node: Node): void {
    node.state = "offline";
    node.stateSince = this.state.clockMs;
    for (const job of this.jobsOnNode(node.id)) this.requeueInternal(job, "node");
    this.pushAlert("SEV1", "PSU failure · node offline", "node", node.id, "PSU", `psu-${node.id}`, "Node lost power. Jobs are being requeued on healthy hardware.");
    this.addEvent("node.offline", "crit", `${node.id} lost power.`, "node", node.id);
  }

  private pushAlert(
    severity: Severity,
    title: string,
    entityKind: Alert["entityKind"],
    entityId: string,
    signal: string,
    groupKey: string,
    detail: string,
  ): Alert | undefined {
    const last = this.alertCooldown.get(groupKey) ?? 0;
    if (this.state.clockMs - last < 15 * 60_000) return undefined;
    this.alertCooldown.set(groupKey, this.state.clockMs);
    const alert: Alert = {
      id: uid("alt", this.alertSeq++),
      t: this.state.clockMs,
      severity,
      title,
      entityKind,
      entityId,
      signal,
      groupKey,
      acked: false,
      detail,
    };
    this.state.alerts.unshift(alert);
    if (this.state.alerts.length > 80) this.state.alerts.length = 80;
    if (severity === "SEV1" || severity === "SEV2") {
      const open = this.state.incidents.filter((i) => i.status !== "resolved");
      if (open.length < 4) {
        const incident = this.createIncident(alert);
        alert.incidentId = incident.id;
      }
    }
    return alert;
  }

  private createIncident(alert: Alert): Incident {
    const sev = Number(alert.severity.slice(3)) as 1 | 2 | 3 | 4;
    const affected = this.blastRadius(alert);
    const incident: Incident = {
      id: `INC-2031-0314-${String(this.incidentSeq++).padStart(2, "0")}`,
      sev,
      title: alert.title.replace(/^XID \d+ · /, "").replace(/·.*$/, "").trim() + " · " + alert.entityId,
      status: "open",
      openedAt: this.state.clockMs,
      owner: "M-88214",
      alertIds: [alert.id],
      affected,
      timeline: [
        { t: this.state.clockMs, kind: "auto", text: `${alert.signal} on ${alert.entityId}. ${alert.detail ?? ""}`.trim(), actor: "DCGM" },
      ],
    };
    this.state.incidents.unshift(incident);
    this.addEvent("incident.opened", "crit", `${incident.id} opened: ${incident.title}.`, "incident", incident.id);
    return incident;
  }

  private blastRadius(alert: Alert): Incident["affected"] {
    const nodes: string[] = [];
    let jobs: string[] = [];
    let teams: string[] = [];
    let gpus = 0;
    if (alert.entityKind === "gpu") {
      const gpu = this.gpuById.get(alert.entityId);
      if (gpu) {
        nodes.push(gpu.nodeId);
        gpus = 1;
        const job = this.jobForGpu(gpu.id);
        if (job) {
          jobs = [job.id];
          teams = [job.teamId];
          gpus = job.gpus;
        }
      }
    } else if (alert.entityKind === "node") {
      nodes.push(alert.entityId);
      const job = this.jobsOnNode(alert.entityId)[0];
      if (job) {
        jobs = [job.id];
        teams = [job.teamId];
        gpus = job.gpus;
      } else {
        gpus = 8;
      }
    } else if (alert.entityKind === "link") {
      const link = this.linkById.get(alert.entityId);
      if (link) {
        nodes.push(...link.nodeIds.slice(0, 96));
        const running = this.state.jobs.filter(
          (j) => j.state === "running" && j.allocation.some((a) => link.nodeIds.includes(a.nodeId)),
        );
        jobs = running.slice(0, 8).map((j) => j.id);
        teams = [...new Set(running.map((j) => j.teamId))];
        gpus = running.reduce((sum, j) => sum + j.gpus, 0);
      }
    } else {
      const cluster = this.clusterById.get(alert.entityId);
      if (cluster) {
        nodes.push(...this.state.nodes.filter((n) => n.clusterId === cluster.id).map((n) => n.id));
        const running = this.state.jobs.filter((j) => j.clusterId === cluster.id && j.state === "running");
        jobs = running.slice(0, 8).map((j) => j.id);
        teams = [...new Set(running.map((j) => j.teamId))];
        gpus = running.reduce((sum, j) => sum + j.gpus, 0);
      }
    }
    return { nodes: nodes.slice(0, 24), jobs, teams, gpus };
  }

  private evaluateAlerts(): void {
    for (const gpu of this.state.gpus) {
      if (gpu.tempC >= 90) {
        this.pushAlert("SEV2", `HBM temperature ${gpu.tempC}°C`, "gpu", gpu.id, "Temperature", `temp-${gpu.id}`, "Sustained thermal load. Check the rack inlet and the fan curve before capping the cluster.");
      }
    }
    if (this.state.kpis.queueP95Min > 40) {
      this.pushAlert("SEV3", "Queue p95 above target", "cluster", "potomac-bullrun", "Queue wait", "queue-fleet", "Priority queue wait crossed 40 minutes. Capacity is the constraint.");
    }
    for (const site of this.state.sites) {
      const clusters = this.state.clusters.filter((c) => c.siteId === site.id);
      const it = this.state.nodes
        .filter((n) => clusters.some((c) => c.id === n.clusterId))
        .reduce((sum, n) => sum + n.powerKW, 0);
      const facility = (it * site.pue) / 1000;
      if (facility > site.powerContractMW * 0.95) {
        this.pushAlert("SEV2", `Site power at ${facility.toFixed(1)} MW`, "cluster", clusters[0]?.id ?? "potomac-bullrun", "Power", `power-${site.id}`, `${site.name} is above 95% of its contracted ${site.powerContractMW} MW.`);
      }
    }
  }

  private updateKpis(): void {
    const totalGpus = this.state.gpus.length;
    const critical = this.state.gpus.filter((g) => g.state === "critical" || g.state === "offline").length;
    const warn = this.state.gpus.filter((g) => g.state === "warn").length;
    const bad = critical + warn * 0.25;
    const repairNodes = new Set(
      this.state.nodes.filter((n) => n.state === "repair" || n.state === "offline").map((n) => n.id),
    );
    const allocatable = this.state.gpus.filter((g) => !repairNodes.has(g.nodeId)).length;
    const free = this.state.gpus.filter((g) => !g.jobId && !repairNodes.has(g.nodeId)).length;
    const pending = this.state.jobs.filter((j) => j.state === "pending");
    const waits = pending.map((j) => (this.state.clockMs - j.submittedAt) / 60_000);
    const running = this.state.jobs.filter((j) => j.state === "running");
    const infected = this.state.incidents.filter((i) => i.status !== "resolved").length;
    const powerKW = this.state.nodes.reduce((sum, n) => sum + n.powerKW, 0);
    const pue = this.state.sites.find((s) => s.id === "potomac")?.pue ?? 1.18;
    const hours = (this.state.clockMs - Date.UTC(2031, 2, 14, 0, 0, 0)) / 3_600_000;
    const avgRate = 2.25;
    const cost = running.reduce((sum, j) => sum + j.gpus * avgRate, 0) * hours + (powerKW / 1000) * hours * 75;
    this.state.kpis = {
      healthPct: round(((totalGpus - bad) / totalGpus) * 100, 1),
      allocatableGpus: allocatable,
      totalGpus,
      runningJobs: running.length,
      pendingJobs: pending.length,
      queueP95Min: round(p95(waits), 1),
      ettr: round(clamp(0.9 - infected * 0.006 + Rng.noise(this.state.seed, "ettr", this.state.tickCount) * 0.008, 0.78, 0.95), 3),
      openIncidents: infected,
      powerMW: round(powerKW / 1000, 2),
      pue,
      costToday: Math.round(cost),
      utilization: round((running.reduce((sum, j) => sum + j.gpus, 0) / Math.max(1, allocatable)) * 100, 1),
      freeGpus: free,
    };
  }

  private updateHistory(): void {
    const k = this.state.kpis;
    this.state.history.push({
      t: this.state.clockMs,
      util: k.utilization,
      powerMW: k.powerMW,
      queue: k.queueP95Min,
      ettr: k.ettr,
    });
    if (this.state.history.length > 240) this.state.history.shift();
    for (const cluster of this.state.clusters) {
      const cNodes = this.state.nodes.filter((n) => n.clusterId === cluster.id);
      const cGpus = this.state.gpus.filter((g) => g.clusterId === cluster.id);
      const running = cGpus.filter((g) => g.jobId).length;
      const arr = this.state.clusterHistory[cluster.id] ?? (this.state.clusterHistory[cluster.id] = []);
      arr.push({
        t: this.state.clockMs,
        util: round((running / cluster.gpuCount) * 100, 1),
        powerMW: round(cNodes.reduce((s, n) => s + n.powerKW, 0) / 1000, 2),
        queue: 0,
        ettr: k.ettr,
      });
      if (arr.length > 240) arr.shift();
    }
  }

  // ---------------------------------------------------------------- actions

  private record(kind: string, target: string, label: string, penalty = 0): void {
    const entry: ActionEntry = { t: this.state.clockMs, kind, target, label, penalty };
    this.state.actionLog.unshift(entry);
    if (this.state.actionLog.length > 600) this.state.actionLog.length = 600;
    this.addEvent("action.taken", "info", label, "action", target);
  }

  viewNode(nodeId: string): void {
    if (!this.nodeById.has(nodeId)) return;
    if (!this.state.actionLog.some((a) => a.kind === "view_node" && a.target === nodeId)) {
      this.record("view_node", nodeId, `Inspected ${nodeId}.`);
    }
    this.bump();
  }

  viewCluster(clusterId: string): void {
    if (!this.state.viewedClusters.includes(clusterId)) {
      this.state.viewedClusters.push(clusterId);
      this.record("view_cluster", clusterId, `Opened ${clusterId}.`);
    }
    this.bump();
  }

  openRunbook(slug: string): void {
    if (!this.state.actionLog.some((a) => a.kind === "runbook" && a.target === slug)) {
      this.record("runbook", slug, `Opened runbook ${slug}.`);
    }
    this.bump();
  }

  cordonNode(nodeId: string): boolean {
    const node = this.nodeById.get(nodeId);
    if (!node || node.state === "offline" || node.state === "repair") return false;
    node.state = "draining";
    node.stateSince = this.state.clockMs;
    this.record("cordon_node", nodeId, `Cordoned ${nodeId}. No new work will land here.`);
    this.bump();
    return true;
  }

  drainNode(nodeId: string, waitForCheckpoint = true): boolean {
    const node = this.nodeById.get(nodeId);
    if (!node) return false;
    const jobs = this.jobsOnNode(nodeId);
    for (const job of jobs) {
      if (waitForCheckpoint && job.checkpointIntervalMin > 0) {
        job.lastCheckpointAt = this.state.clockMs;
      }
      this.requeueInternal(job, "node");
    }
    node.state = "repair";
    node.stateSince = this.state.clockMs;
    for (const gpuIdx of Array.from({ length: 8 }, (_, i) => i)) {
      const gpu = this.gpuById.get(`${nodeId}-g${gpuIdx}`);
      if (gpu && !gpu.jobId) {
        gpu.utilPct = 0;
        gpu.powerW = 65;
      }
    }
    this.record(
      "drain_node",
      nodeId,
      `Drained ${nodeId}${jobs.length ? ` · requeued ${jobs.length} job${jobs.length > 1 ? "s" : ""}` : ""}.`,
      jobs.some((j) => !j.preemptible) ? 2 : 0,
    );
    this.bump();
    return true;
  }

  returnNode(nodeId: string): boolean {
    const node = this.nodeById.get(nodeId);
    if (!node || node.state === "offline") return false;
    if (this.jobsOnNode(nodeId).length) return false;
    node.state = "idle";
    node.stateSince = this.state.clockMs;
    this.record("return_node", nodeId, `Returned ${nodeId} to service.`);
    this.bump();
    return true;
  }

  resetGpu(gpuId: string): boolean {
    const gpu = this.gpuById.get(gpuId);
    if (!gpu) return false;
    if (gpu.eccDbe > 0) {
      gpu.state = "critical";
      this.record("reset_gpu", gpuId, `Attempted reset on ${gpuId} — persistent DBE. Escalate to RMA.`, 1);
      this.bump();
      return true;
    }
    gpu.xidLast = undefined;
    gpu.pcieReplay = 0;
    gpu.state = "ok";
    this.record("reset_gpu", gpuId, `Reset ${gpuId}. Transient XID cleared.`);
    this.bump();
    return true;
  }

  requestRma(nodeId: string): boolean {
    const node = this.nodeById.get(nodeId);
    if (!node) return false;
    for (const job of this.jobsOnNode(nodeId)) this.requeueInternal(job, "node");
    node.state = "repair";
    node.stateSince = this.state.clockMs;
    this.record("rma", nodeId, `RMA opened for ${nodeId}. Hardware stays out of rotation.`);
    this.bump();
    return true;
  }

  requeueJob(jobId: string): boolean {
    const job = this.jobById.get(jobId);
    if (!job || (job.state !== "running" && job.state !== "pending")) return false;
    if (job.state === "running") this.freeJob(job);
    job.state = "pending";
    job.restartCount++;
    job.reason = "Resources";
    job.phase = "warmup";
    job.submittedAt = this.state.clockMs;
    this.record("requeue_job", jobId, `Requeued ${job.name}. Restart #${job.restartCount}.`);
    this.bump();
    return true;
  }

  private requeueInternal(job: Job, cause: "node" | "manual"): void {
    const lost = job.lastCheckpointAt
      ? Math.min(8, (this.state.clockMs - job.lastCheckpointAt) / 60_000 / Math.max(1, job.walltimeMin) * 100 * 6)
      : 6;
    this.freeJob(job);
    job.state = "pending";
    job.restartCount++;
    job.reason = "Resources";
    job.phase = "warmup";
    job.progressPct = Math.max(0, job.progressPct - lost);
    job.submittedAt = this.state.clockMs;
    job.failure = { kind: cause === "node" ? "node" : "preempted", detail: cause === "node" ? "Node health check failed" : "Requeued by operator" };
    this.addEvent(
      "job.requeued",
      "warn",
      `${job.name} requeued after ${cause === "node" ? "node failure" : "operator action"} (lost ${lost.toFixed(1)}%).`,
      "job",
      job.id,
    );
  }

  cancelJob(jobId: string): boolean {
    const job = this.jobById.get(jobId);
    if (!job || (job.state !== "running" && job.state !== "pending")) return false;
    if (job.state === "running") this.freeJob(job);
    job.state = "cancelled";
    job.endedAt = this.state.clockMs;
    this.record("cancel_job", jobId, `Cancelled ${job.name}.`);
    this.bump();
    return true;
  }

  preemptJob(jobId: string): boolean {
    const job = this.jobById.get(jobId);
    if (!job || job.state !== "running") return false;
    this.requeueInternal(job, "manual");
    this.record(
      "preempt_job",
      jobId,
      `Preempted ${job.name}${job.preemptible ? "" : " (non-preemptible — this will be noticed)"}.`,
      job.preemptible ? 0 : 5,
    );
    this.bump();
    return true;
  }

  ackAlert(alertId: string): boolean {
    const alert = this.state.alerts.find((a) => a.id === alertId);
    if (!alert) return false;
    alert.acked = true;
    if (alert.incidentId) {
      const inc = this.state.incidents.find((i) => i.id === alert.incidentId);
      if (inc && inc.status === "open") {
        inc.status = "acknowledged";
        inc.timeline.push({ t: this.state.clockMs, kind: "action", text: `Acknowledged ${alert.signal} on ${alert.entityId}.`, actor: "M-88214" });
      }
    }
    this.record("ack_alert", alertId, `Acknowledged: ${alert.title}.`);
    this.bump();
    return true;
  }

  setTeamQuota(teamId: string, gpus: number): void {
    const team = this.teamById.get(teamId);
    if (!team) return;
    team.quotaGpus = Math.max(0, Math.round(gpus));
    this.record("set_quota", teamId, `Set ${team.name} quota to ${team.quotaGpus} GPUs.`);
    this.bump();
  }

  setPowerCap(clusterId: string, watts: number): void {
    this.state.powerCaps[clusterId] = watts;
    this.record("power_cap", clusterId, `Capped ${clusterId} at ${watts} W/GPU.`);
    this.bump();
  }

  acknowledgeIncident(incidentId: string): boolean {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.status !== "open") return false;
    inc.status = "acknowledged";
    inc.timeline.push({ t: this.state.clockMs, kind: "action", text: "Incident acknowledged. Owner is on it.", actor: "M-88214" });
    this.record("ack_incident", incidentId, `Acknowledged ${inc.id}.`);
    this.bump();
    return true;
  }

  mitigateIncident(incidentId: string): boolean {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.status === "resolved") return false;
    inc.status = "mitigated";
    inc.timeline.push({ t: this.state.clockMs, kind: "note", text: "Impact mitigated. Monitoring for recurrence.", actor: "M-88214" });
    this.record("mitigate_incident", incidentId, `Mitigated ${inc.id}.`);
    this.bump();
    return true;
  }

  resolveIncident(incidentId: string, note: string): boolean {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc) return false;
    inc.status = "resolved";
    inc.resolvedAt = this.state.clockMs;
    inc.rootCause = note || "Mitigated by operator.";
    inc.timeline.push({ t: this.state.clockMs, kind: "note", text: note || "Incident resolved.", actor: "M-88214" });
    inc.postmortem = this.buildPostmortem(inc);
    this.record("resolve_incident", incidentId, `Resolved ${inc.id}: ${inc.title}.`);
    this.bump();
    return true;
  }

  sendComms(incidentId: string, text: string): void {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc) return;
    inc.timeline.push({ t: this.state.clockMs, kind: "comms", text, actor: "M-88214" });
    this.record("comms", incidentId, `Status update sent for ${inc.id}.`);
    this.bump();
  }

  submitJob(input: {
    name: string;
    teamId: string;
    clusterId: ClusterId;
    gpus: number;
    walltimeMin: number;
    preemptible: boolean;
  }): Job {
    const team = this.teamById.get(input.teamId) ?? TEAMS[0];
    const job: Job = {
      id: `job-${this.ambientSeq++}`,
      name: input.name || `${input.teamId}-job-${this.ambientSeq}`,
      teamId: input.teamId,
      clusterId: input.clusterId,
      partition: team.priority >= 800 ? "train-priority" : "train-standard",
      state: "pending",
      gpus: input.gpus,
      gpusPerNode: 8,
      priority: team.priority,
      preemptible: input.preemptible,
      submittedAt: this.state.clockMs,
      walltimeMin: input.walltimeMin,
      checkpointIntervalMin: 15,
      restartCount: 0,
      phase: "warmup",
      phaseEndsAt: this.state.clockMs + 5 * 60_000,
      progressPct: 0,
      goodput: 0.84,
      mfu: 0.42,
      allocation: [],
      reason: "Resources",
      nodeCount: Math.ceil(input.gpus / 8),
    };
    this.state.jobs.push(job);
    this.jobById.set(job.id, job);
    this.record("submit_job", job.id, `Submitted ${job.name} · ${job.gpus} GPUs.`);
    this.addEvent("job.submitted", "info", `${job.name} submitted by ${team.name}.`, "job", job.id);
    this.bump();
    return job;
  }

  // ---------------------------------------------------------------- shifts

  startShift(def: Shift): void {
    const preservedSpeed = this.state.speed;
    this.state = createInitialState(def.seed);
    this.state.speed = preservedSpeed;
    this.paused = false;
    this.rng = new Rng(def.seed);
    this.rebuildIndexes();
    this.seedFleet();
    this.applyShift(def);
    this.addEvent("shift.started", "info", `Shift started: ${def.title}.`, "shift", def.id);
    this.bump();
  }

  private applyShift(def: Shift): void {
    const shift: ShiftRun = {
      def,
      startClockMs: this.state.clockMs,
      objectives: Object.fromEntries(def.objectives.map((o) => [o.id, false])),
      hintsUsed: 0,
      paused: false,
      pausedMs: 0,
      completed: false,
      scriptIndex: 0,
    };
    this.state.shift = shift;
    this.state.chaos = "calm";
  }

  pauseShift(paused: boolean): void {
    if (!this.state.shift) return;
    this.state.shift.paused = paused;
    this.paused = paused;
    this.bump();
  }

  useHint(): number {
    if (!this.state.shift) return 0;
    if (this.state.shift.hintsUsed >= 3) return this.state.shift.hintsUsed;
    this.state.shift.hintsUsed++;
    this.bump();
    return this.state.shift.hintsUsed;
  }

  abandonShift(): void {
    this.state.shift = undefined;
    this.paused = false;
    this.bump();
  }

  endShift(): void {
    if (!this.state.shift || this.state.shift.completed) return;
    this.finishShift();
  }

  private runScript(): void {
    const shift = this.state.shift;
    if (!shift) return;
    const elapsed = (this.state.clockMs - shift.startClockMs) / 60_000;
    const events = [...shift.def.script].sort((a, b) => a.atSimMin - b.atSimMin);
    while (shift.scriptIndex < events.length && events[shift.scriptIndex].atSimMin <= elapsed) {
      const ev = events[shift.scriptIndex];
      shift.scriptIndex++;
      this.applyScriptEvent(ev.type, ev.payload);
    }
  }

  private applyScriptEvent(type: string, payload: Record<string, unknown>): void {
    if (type === "inject-xid") {
      const gpuId = String(payload.gpuId ?? "");
      const gpu = this.gpuById.get(gpuId);
      if (gpu) this.injectXid(gpu, Number(payload.code ?? 79));
    } else if (type === "inject-alert") {
      this.pushAlert(
        (payload.severity as Severity) ?? "SEV3",
        String(payload.title ?? "Scenario alert"),
        (payload.entityKind as Alert["entityKind"]) ?? "node",
        String(payload.entityId ?? ""),
        String(payload.signal ?? "Scenario"),
        String(payload.groupKey ?? `script-${this.state.tickCount}`),
        String(payload.detail ?? ""),
      );
    } else if (type === "raise-inlet") {
      const node = this.nodeById.get(String(payload.nodeId ?? ""));
      if (node) this.raiseInlet(node, Number(payload.delta ?? 7));
    } else if (type === "submit-job") {
      this.submitJob({
        name: String(payload.name ?? "scripted-job"),
        teamId: String(payload.teamId ?? "oracle"),
        clusterId: (payload.clusterId as ClusterId) ?? "tahoe-donner",
        gpus: Number(payload.gpus ?? 64),
        walltimeMin: Number(payload.walltimeMin ?? 60),
        preemptible: Boolean(payload.preemptible ?? true),
      });
    } else if (type === "open-incident") {
      const alert = this.state.alerts[0];
      if (alert) this.createIncident(alert);
    } else if (type === "note") {
      this.addEvent("shift.note", "info", String(payload.text ?? ""), "shift", this.state.shift?.def.id ?? "shift");
    }
  }

  private evaluateShift(): void {
    const shift = this.state.shift;
    if (!shift || shift.completed) return;
    for (const obj of shift.def.objectives) {
      if (shift.objectives[obj.id]) continue;
      const ok = checkObjective(obj, {
        state: this.state,
        now: this.state.clockMs,
        shift,
      });
      if (ok) {
        shift.objectives[obj.id] = true;
        this.addEvent("objective.complete", "info", `Objective met: ${obj.label}`, "shift", shift.def.id);
      }
    }
    const required = shift.def.success.requiredObjectives.length
      ? shift.def.success.requiredObjectives
      : shift.def.objectives.map((o) => o.id);
    if (required.every((id) => shift.objectives[id])) this.finishShift();
  }

  private finishShift(): void {
    const shift = this.state.shift;
    if (!shift) return;
    const totalWeight = shift.def.objectives.reduce((s, o) => s + o.weight, 0) || 1;
    const earned = shift.def.objectives
      .filter((o) => shift.objectives[o.id])
      .reduce((s, o) => s + o.weight, 0);
    const objectives = Math.round((earned / totalWeight) * 60);
    const elapsedMin = (this.state.clockMs - shift.startClockMs) / 60_000;
    const time = Math.round(clamp(1 - Math.max(0, elapsedMin - shift.def.minutes) / shift.def.minutes, 0, 1) * 10);
    const penalty = this.state.actionLog.reduce((s, a) => s + a.penalty, 0);
    const blast = Math.round(clamp(10 - penalty, 0, 10));
    const sequence = Math.round(clamp(15 - penalty * 1.5, 0, 15));
    const handoff = 5;
    const score = clamp(objectives + time + blast + sequence + handoff, 0, 100);
    shift.completed = true;
    shift.score = score;
    shift.breakdown = { objectives, time, blast, sequence, handoff };
    const required = shift.def.success.requiredObjectives.length
      ? shift.def.success.requiredObjectives
      : shift.def.objectives.map((o) => o.id);
    shift.passed = required.every((id) => shift.objectives[id]) && score >= shift.def.success.minScore;
    this.addEvent(
      "shift.completed",
      "info",
      `Shift complete: ${score}/100${shift.passed ? "" : " · below pass mark"}.`,
      "shift",
      shift.def.id,
    );
    this.paused = false;
    this.onShiftComplete?.(shift);
  }

  generateHandoff(): string {
    const shift = this.state.shift;
    const utc = new Date(this.state.clockMs).toISOString().replace("T", " ").slice(0, 16);
    const open = this.state.incidents.filter((i) => i.status !== "resolved");
    const actions = this.state.actionLog.slice(0, 10);
    const lines: string[] = [];
    lines.push(`*Shift handoff — ${utc} UTC — M-88214*`);
    lines.push("");
    lines.push(
      `Fleet at ${this.state.kpis.utilization}% util, ${this.state.kpis.freeGpus} GPUs free, ${this.state.kpis.pendingJobs} jobs queued (p95 ${this.state.kpis.queueP95Min} min).`,
    );
    if (shift) lines.push(`Shift: *${shift.def.title}* — ${shift.completed ? `score ${shift.score}/100` : "in progress"}.`);
    if (open.length) {
      lines.push("");
      lines.push(`*Open incidents (${open.length})*`);
      for (const i of open.slice(0, 4)) lines.push(`• ${i.id} SEV${i.sev} — ${i.title} (${i.status})`);
    } else {
      lines.push("");
      lines.push("No open incidents.");
    }
    if (actions.length) {
      lines.push("");
      lines.push("*Actions*");
      for (const a of actions) lines.push(`• ${a.label}`);
    }
    lines.push("");
    lines.push(`Watch: ${this.state.alerts.filter((a) => !a.acked).length} unacked alerts. ${this.state.kpis.powerMW} MW IT load.`);
    lines.push("");
    lines.push("Nothing needs you before 08:00. Probably.");
    return lines.join("\n");
  }

  private buildPostmortem(inc: Incident): string {
    return [
      `# ${inc.id} — ${inc.title}`,
      "",
      `**Severity:** SEV${inc.sev}`,
      `**Duration:** ${Math.round((this.state.clockMs - inc.openedAt) / 60_000)} min`,
      `**Owner:** ${inc.owner}`,
      "",
      "## Summary",
      inc.timeline[0]?.text ?? "Incident resolved.",
      "",
      "## Impact",
      `${inc.affected.gpus} GPUs, ${inc.affected.nodes.length} nodes, ${inc.affected.jobs.length} jobs affected.`,
      "",
      "## Timeline",
      ...inc.timeline.map((t) => `- ${new Date(t.t).toISOString().slice(11, 16)} UTC — ${t.text} (${t.actor})`),
      "",
      "## Root cause",
      inc.rootCause ?? "Under investigation.",
      "",
      "## Action items",
      "- Confirm the hardware is healthy before returning the node to rotation.",
      "- Add or tighten the health check that would have caught this earlier.",
    ].join("\n");
  }
}
