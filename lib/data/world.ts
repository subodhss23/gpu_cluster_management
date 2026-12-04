import type {
  Cluster,
  ClusterId,
  FabricLink,
  Gpu,
  Job,
  Node,
  Site,
  Team,
} from "@/lib/sim/types";
import { Rng, hashString } from "@/lib/sim/rng";

export const SITES: Site[] = [
  {
    id: "potomac",
    name: "POTOMAC",
    region: "us-east-1",
    city: "Ashburn, VA",
    powerContractMW: 6.0,
    pue: 1.18,
    carbonIntensity: 0.32,
    cooling: "air",
  },
  {
    id: "tahoe",
    name: "TAHOE",
    region: "us-west-2",
    city: "Reno, NV",
    powerContractMW: 6.5,
    pue: 1.18,
    carbonIntensity: 0.28,
    cooling: "air",
  },
  {
    id: "liffey",
    name: "LIFFEY",
    region: "eu-west-1",
    city: "Dublin, IE",
    powerContractMW: 2.5,
    pue: 1.06,
    carbonIntensity: 0.22,
    cooling: "liquid",
  },
];

interface ClusterSpec {
  id: ClusterId;
  siteId: "potomac" | "tahoe" | "liffey";
  code: string;
  prefix: string;
  hardware: Cluster["hardware"];
  nodeCount: number;
  cooling: "air" | "liquid";
  purpose: string;
  tdpW: number;
  hbmGB: number;
  fabricGbps: number;
  gpuModel: string;
  cpu: string;
  ramGB: number;
}

export const CLUSTER_SPECS: ClusterSpec[] = [
  {
    id: "potomac-bullrun",
    siteId: "potomac",
    code: "BULL RUN",
    prefix: "bullrun",
    hardware: "H100",
    nodeCount: 64,
    cooling: "air",
    purpose: "Frontier pretraining",
    tdpW: 700,
    hbmGB: 80,
    fabricGbps: 400,
    gpuModel: "H100-SXM-80GB",
    cpu: "2× Xeon Platinum 8480C",
    ramGB: 2048,
  },
  {
    id: "potomac-occoquan",
    siteId: "potomac",
    code: "OCCOQUAN",
    prefix: "occoquan",
    hardware: "GB200",
    nodeCount: 36,
    cooling: "liquid",
    purpose: "Frontier pretraining + RL",
    tdpW: 1200,
    hbmGB: 192,
    fabricGbps: 400,
    gpuModel: "B200",
    cpu: "2× Grace 72-core",
    ramGB: 960,
  },
  {
    id: "tahoe-donner",
    siteId: "tahoe",
    code: "DONNER",
    prefix: "donner",
    hardware: "H100",
    nodeCount: 96,
    cooling: "air",
    purpose: "Mixed training + evals",
    tdpW: 700,
    hbmGB: 80,
    fabricGbps: 400,
    gpuModel: "H100-SXM-80GB",
    cpu: "2× Xeon Platinum 8480C",
    ramGB: 2048,
  },
  {
    id: "tahoe-rubicon",
    siteId: "tahoe",
    code: "RUBICON",
    prefix: "rubicon",
    hardware: "A100",
    nodeCount: 48,
    cooling: "air",
    purpose: "Legacy training, dev, batch inference",
    tdpW: 400,
    hbmGB: 80,
    fabricGbps: 200,
    gpuModel: "A100-SXM-80GB",
    cpu: "2× EPYC 7742",
    ramGB: 2048,
  },
  {
    id: "liffey-shannon",
    siteId: "liffey",
    code: "SHANNON",
    prefix: "shannon",
    hardware: "H200",
    nodeCount: 32,
    cooling: "liquid",
    purpose: "EU training + inference",
    tdpW: 700,
    hbmGB: 141,
    fabricGbps: 400,
    gpuModel: "H200-SXM-141GB",
    cpu: "2× Xeon Platinum 8480C",
    ramGB: 2048,
  },
  {
    id: "potomac-staging",
    siteId: "potomac",
    code: "STAGING",
    prefix: "staging",
    hardware: "MIXED",
    nodeCount: 4,
    cooling: "air",
    purpose: "Burn-in, acceptance, spares",
    tdpW: 700,
    hbmGB: 80,
    fabricGbps: 200,
    gpuModel: "H100-SXM-80GB",
    cpu: "2× Xeon Gold 6338",
    ramGB: 1024,
  },
];

export const CLUSTERS: Cluster[] = CLUSTER_SPECS.map((s) => ({
  id: s.id,
  siteId: s.siteId,
  code: s.code,
  hardware: s.hardware,
  gpusPerNode: 8,
  nodeCount: s.nodeCount,
  gpuCount: s.nodeCount * 8,
  cooling: s.cooling,
  purpose: s.purpose,
  fabricGbps: s.fabricGbps,
  tdpW: s.tdpW,
  hbmGB: s.hbmGB,
}));

export const TEAMS: Team[] = [
  {
    id: "atlas",
    name: "ATLAS",
    mission: "Meridian-4 frontier pretraining",
    color: "sodium",
    quotaGpus: 1024,
    priority: 900,
    ratePerGpuHour: 2.4,
    onCall: { primary: "Priya Raghavan", secondary: "Dana Okonkwo" },
  },
  {
    id: "forge",
    name: "FORGE",
    mission: "Post-training, RLHF, RL",
    color: "cool",
    quotaGpus: 512,
    priority: 700,
    ratePerGpuHour: 2.4,
    onCall: { primary: "Marcus Bell", secondary: "Aiko Tanaka" },
  },
  {
    id: "prism",
    name: "PRISM",
    mission: "Video, image, and audio models",
    color: "info",
    quotaGpus: 384,
    priority: 600,
    ratePerGpuHour: 2.4,
    onCall: { primary: "Elena Vasquez", secondary: "Sam Okafor" },
  },
  {
    id: "relay",
    name: "RELAY",
    mission: "Inference serving and canaries",
    color: "ok",
    quotaGpus: 256,
    priority: 800,
    ratePerGpuHour: 2.1,
    onCall: { primary: "Jonas Weber", secondary: "Nadia Haddad" },
  },
  {
    id: "sentinel",
    name: "SENTINEL",
    mission: "Evals, safety, red-teaming",
    color: "violet",
    quotaGpus: 128,
    priority: 500,
    ratePerGpuHour: 2.1,
    onCall: { primary: "Ruth Kim", secondary: "Tomás Silva" },
  },
  {
    id: "oracle",
    name: "ORACLE",
    mission: "Exploratory research",
    color: "rose",
    quotaGpus: 192,
    priority: 300,
    ratePerGpuHour: 1.9,
    onCall: { primary: "Hannah Cole", secondary: "Wei Zhang" },
  },
  {
    id: "lattice",
    name: "LATTICE",
    mission: "The fleet itself — burn-in, RMA, tooling",
    color: "muted",
    quotaGpus: 32,
    priority: 100,
    ratePerGpuHour: 0,
    onCall: { primary: "Priya Raghavan", secondary: "Dana Okonkwo" },
  },
];

export function clusterPrefix(id: ClusterId): string {
  return CLUSTER_SPECS.find((c) => c.id === id)?.prefix ?? "node";
}

export function nodeIdFor(clusterId: ClusterId, index: number): string {
  return `${clusterPrefix(clusterId)}-n${String(index + 1).padStart(3, "0")}`;
}

export function gpuIdFor(nodeId: string, index: number): string {
  return `${nodeId}-g${index}`;
}

export function teamFor(id: string): Team {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}

export function createNodesAndGpus(seed: number): { nodes: Node[]; gpus: Gpu[] } {
  const rng = new Rng(seed).stream("world");
  const nodes: Node[] = [];
  const gpus: Gpu[] = [];

  for (const spec of CLUSTER_SPECS) {
    const siteIdx = SITES.findIndex((s) => s.id === spec.siteId);
    const clusterIdx = CLUSTER_SPECS.findIndex((c) => c.id === spec.id);
    for (let i = 0; i < spec.nodeCount; i++) {
      const id = nodeIdFor(spec.id, i);
      const inlet = rng.range(20.5, 23.5) + (spec.cooling === "liquid" ? -1.2 : 0);
      const drift = hashString(id) % 100 < 22;
      const node: Node = {
        id,
        clusterId: spec.id,
        rackId: `${spec.prefix}-r${String(Math.floor(i / 4) + 1).padStart(2, "0")}`,
        pod: Math.floor(i / 8),
        cpu: spec.cpu,
        ramGB: spec.ramGB,
        bmcIp: `10.${30 + siteIdx}.${20 + clusterIdx}.${(i % 240) + 1}`,
        firmware: {
          driver: drift ? "550.54.14" : "550.90.07",
          nvswitch: drift ? "1.5.2" : "1.6.0",
          bmc: "3.02.11",
          ib: "32.2000",
        },
        state: "idle",
        stateSince: Date.UTC(2031, 2, 1),
        inletC: Math.round(inlet * 10) / 10,
        powerKW: 1.4,
        fanRpm: 4200,
        ibErrors: 0,
      };
      nodes.push(node);

      for (let g = 0; g < 8; g++) {
        const idleTemp = inlet + rng.range(14, 19);
        gpus.push({
          id: gpuIdFor(id, g),
          nodeId: id,
          clusterId: spec.id,
          index: g,
          model: spec.gpuModel,
          tdpW: spec.tdpW,
          hbmGB: spec.hbmGB,
          state: "ok",
          eccSbe: rng.chance(0.08) ? rng.int(1, 9) : 0,
          eccDbe: 0,
          rowRemapPending: false,
          rowRemapFailure: false,
          xidCount24h: 0,
          nvlinkCrc: 0,
          pcieReplay: 0,
          tempC: Math.round(idleTemp * 10) / 10,
          memTempC: Math.round((idleTemp + 3) * 10) / 10,
          powerW: Math.round(rng.range(58, 92)),
          utilPct: Math.round(rng.range(1, 5)),
          memUsedPct: Math.round(rng.range(1, 6)),
          smClockMhz: 345,
        });
      }
    }
  }

  return { nodes, gpus };
}

export function createLinks(): FabricLink[] {
  const links: FabricLink[] = [];
  for (const spec of CLUSTER_SPECS) {
    if (spec.id === "potomac-staging") continue;
    const ids = Array.from({ length: spec.nodeCount }, (_, i) => nodeIdFor(spec.id, i));
    for (let rail = 0; rail < 8; rail++) {
      links.push({
        id: `${spec.prefix}-rail-${rail}`,
        clusterId: spec.id,
        kind: "leaf-node",
        rail,
        up: true,
        ber: rail === 3 ? -12.1 : -13.4,
        crcDelta: 0,
        flaps: 0,
        nodeIds: ids,
      });
    }
    for (let s = 0; s < 2; s++) {
      links.push({
        id: `${spec.prefix}-spine-${s + 1}`,
        clusterId: spec.id,
        kind: "spine-leaf",
        rail: -1,
        up: true,
        ber: -13.8,
        crcDelta: 0,
        flaps: 0,
        nodeIds: ids,
      });
    }
  }
  return links;
}

interface JobSeed {
  id: string;
  name: string;
  teamId: string;
  clusterId: ClusterId;
  partition: Job["partition"];
  gpus: number;
  priority: number;
  preemptible: boolean;
  state: "running" | "pending";
  elapsedMin: number;
  remainingMin: number;
  progressPct: number;
  walltimeMin: number;
  submittedMinAgo: number;
  checkpointIntervalMin: number;
  phase: Job["phase"];
}

const JOB_SEEDS: JobSeed[] = [
  // BULL RUN — 480 / 512
  { id: "atlas-meridian4-pretrain-405b", name: "atlas-meridian4-pretrain-405b", teamId: "atlas", clusterId: "potomac-bullrun", partition: "train-priority", gpus: 256, priority: 900, preemptible: false, state: "running", elapsedMin: 2880, remainingMin: 1320, progressPct: 68, walltimeMin: 4200, submittedMinAgo: 2900, checkpointIntervalMin: 30, phase: "compute" },
  { id: "forge-rlhf-meridian4-mini", name: "forge-rlhf-meridian4-mini", teamId: "forge", clusterId: "potomac-bullrun", partition: "train-priority", gpus: 96, priority: 700, preemptible: false, state: "running", elapsedMin: 410, remainingMin: 310, progressPct: 57, walltimeMin: 720, submittedMinAgo: 420, checkpointIntervalMin: 20, phase: "compute" },
  { id: "prism-video-encoder-v3", name: "prism-video-encoder-v3", teamId: "prism", clusterId: "potomac-bullrun", partition: "train-standard", gpus: 64, priority: 600, preemptible: true, state: "running", elapsedMin: 180, remainingMin: 120, progressPct: 60, walltimeMin: 300, submittedMinAgo: 190, checkpointIntervalMin: 15, phase: "compute" },
  { id: "sentinel-eval-nightly", name: "sentinel-eval-nightly", teamId: "sentinel", clusterId: "potomac-bullrun", partition: "train-standard", gpus: 32, priority: 500, preemptible: true, state: "running", elapsedMin: 70, remainingMin: 45, progressPct: 61, walltimeMin: 115, submittedMinAgo: 74, checkpointIntervalMin: 10, phase: "compute" },
  { id: "oracle-scratch-7", name: "oracle-scratch-7", teamId: "oracle", clusterId: "potomac-bullrun", partition: "research", gpus: 32, priority: 300, preemptible: true, state: "running", elapsedMin: 40, remainingMin: 50, progressPct: 44, walltimeMin: 90, submittedMinAgo: 44, checkpointIntervalMin: 10, phase: "compute" },

  // OCCOQUAN — 280 / 288
  { id: "atlas-405b-rl", name: "atlas-meridian4-rl-405b", teamId: "atlas", clusterId: "potomac-occoquan", partition: "train-priority", gpus: 192, priority: 900, preemptible: false, state: "running", elapsedMin: 960, remainingMin: 480, progressPct: 66, walltimeMin: 1440, submittedMinAgo: 980, checkpointIntervalMin: 30, phase: "compute" },
  { id: "forge-dpo-sweep", name: "forge-dpo-sweep", teamId: "forge", clusterId: "potomac-occoquan", partition: "train-standard", gpus: 48, priority: 700, preemptible: false, state: "running", elapsedMin: 132, remainingMin: 108, progressPct: 55, walltimeMin: 240, submittedMinAgo: 140, checkpointIntervalMin: 15, phase: "compute" },
  { id: "prism-audio-pretrain", name: "prism-audio-pretrain", teamId: "prism", clusterId: "potomac-occoquan", partition: "train-standard", gpus: 40, priority: 600, preemptible: true, state: "running", elapsedMin: 70, remainingMin: 530, progressPct: 12, walltimeMin: 600, submittedMinAgo: 74, checkpointIntervalMin: 20, phase: "compute" },

  // DONNER — 672 / 768
  { id: "prism-video-encoder-v3b", name: "prism-video-encoder-v3b", teamId: "prism", clusterId: "tahoe-donner", partition: "train-standard", gpus: 384, priority: 600, preemptible: true, state: "running", elapsedMin: 230, remainingMin: 250, progressPct: 48, walltimeMin: 480, submittedMinAgo: 240, checkpointIntervalMin: 15, phase: "compute" },
  { id: "forge-rlhf-r3", name: "forge-rlhf-r3", teamId: "forge", clusterId: "tahoe-donner", partition: "train-priority", gpus: 128, priority: 700, preemptible: false, state: "running", elapsedMin: 240, remainingMin: 120, progressPct: 66, walltimeMin: 360, submittedMinAgo: 250, checkpointIntervalMin: 20, phase: "compute" },
  { id: "oracle-scratch-11", name: "oracle-scratch-11", teamId: "oracle", clusterId: "tahoe-donner", partition: "research", gpus: 64, priority: 300, preemptible: true, state: "running", elapsedMin: 30, remainingMin: 90, progressPct: 25, walltimeMin: 120, submittedMinAgo: 35, checkpointIntervalMin: 10, phase: "compute" },
  { id: "sentinel-eval-sweep", name: "sentinel-eval-sweep", teamId: "sentinel", clusterId: "tahoe-donner", partition: "train-standard", gpus: 64, priority: 500, preemptible: true, state: "running", elapsedMin: 48, remainingMin: 12, progressPct: 80, walltimeMin: 60, submittedMinAgo: 52, checkpointIntervalMin: 10, phase: "compute" },
  { id: "relay-meridian4-mini-canary", name: "relay-meridian4-mini-canary", teamId: "relay", clusterId: "tahoe-donner", partition: "inference-prod", gpus: 32, priority: 800, preemptible: false, state: "running", elapsedMin: 12, remainingMin: 18, progressPct: 40, walltimeMin: 30, submittedMinAgo: 14, checkpointIntervalMin: 5, phase: "compute" },

  // RUBICON — 256 / 384
  { id: "atlas-legacy-ablation", name: "atlas-legacy-ablation", teamId: "atlas", clusterId: "tahoe-rubicon", partition: "train-standard", gpus: 128, priority: 800, preemptible: false, state: "running", elapsedMin: 140, remainingMin: 100, progressPct: 58, walltimeMin: 240, submittedMinAgo: 150, checkpointIntervalMin: 20, phase: "compute" },
  { id: "oracle-scratch-3", name: "oracle-scratch-3", teamId: "oracle", clusterId: "tahoe-rubicon", partition: "research", gpus: 64, priority: 300, preemptible: true, state: "running", elapsedMin: 64, remainingMin: 116, progressPct: 35, walltimeMin: 180, submittedMinAgo: 70, checkpointIntervalMin: 10, phase: "compute" },
  { id: "relay-batch-inference", name: "relay-batch-inference", teamId: "relay", clusterId: "tahoe-rubicon", partition: "inference-prod", gpus: 48, priority: 800, preemptible: false, state: "running", elapsedMin: 55, remainingMin: 35, progressPct: 61, walltimeMin: 90, submittedMinAgo: 58, checkpointIntervalMin: 10, phase: "compute" },
  { id: "sentinel-eval-legacy", name: "sentinel-eval-legacy", teamId: "sentinel", clusterId: "tahoe-rubicon", partition: "train-standard", gpus: 16, priority: 500, preemptible: true, state: "running", elapsedMin: 30, remainingMin: 10, progressPct: 77, walltimeMin: 40, submittedMinAgo: 33, checkpointIntervalMin: 10, phase: "compute" },

  // SHANNON — 208 / 256
  { id: "forge-rlhf-eu", name: "forge-rlhf-eu", teamId: "forge", clusterId: "liffey-shannon", partition: "train-priority", gpus: 96, priority: 700, preemptible: false, state: "running", elapsedMin: 260, remainingMin: 220, progressPct: 52, walltimeMin: 480, submittedMinAgo: 270, checkpointIntervalMin: 20, phase: "compute" },
  { id: "prism-video-eu", name: "prism-video-eu", teamId: "prism", clusterId: "liffey-shannon", partition: "train-standard", gpus: 64, priority: 600, preemptible: true, state: "running", elapsedMin: 84, remainingMin: 216, progressPct: 28, walltimeMin: 300, submittedMinAgo: 90, checkpointIntervalMin: 15, phase: "compute" },
  { id: "relay-eu-serving", name: "relay-eu-serving", teamId: "relay", clusterId: "liffey-shannon", partition: "inference-prod", gpus: 32, priority: 800, preemptible: false, state: "running", elapsedMin: 26, remainingMin: 34, progressPct: 44, walltimeMin: 60, submittedMinAgo: 28, checkpointIntervalMin: 10, phase: "compute" },
  { id: "sentinel-eval-eu", name: "sentinel-eval-eu", teamId: "sentinel", clusterId: "liffey-shannon", partition: "train-standard", gpus: 16, priority: 500, preemptible: true, state: "running", elapsedMin: 28, remainingMin: 17, progressPct: 63, walltimeMin: 45, submittedMinAgo: 31, checkpointIntervalMin: 10, phase: "compute" },

  // STAGING — 24 / 32
  { id: "burnin-rack-7", name: "burnin-rack-7", teamId: "lattice", clusterId: "potomac-staging", partition: "staging", gpus: 24, priority: 100, preemptible: true, state: "running", elapsedMin: 110, remainingMin: 10, progressPct: 10, walltimeMin: 120, submittedMinAgo: 112, checkpointIntervalMin: 30, phase: "compute" },

  // PENDING
  { id: "atlas-meridian4-pretrain-1t", name: "atlas-meridian4-pretrain-1t", teamId: "atlas", clusterId: "potomac-bullrun", partition: "train-priority", gpus: 256, priority: 900, preemptible: false, state: "pending", elapsedMin: 0, remainingMin: 2880, progressPct: 0, walltimeMin: 2880, submittedMinAgo: 9, checkpointIntervalMin: 30, phase: "warmup" },
  { id: "forge-rlhf-next", name: "forge-rlhf-next", teamId: "forge", clusterId: "potomac-bullrun", partition: "train-priority", gpus: 128, priority: 700, preemptible: false, state: "pending", elapsedMin: 0, remainingMin: 720, progressPct: 0, walltimeMin: 720, submittedMinAgo: 14, checkpointIntervalMin: 20, phase: "warmup" },
  { id: "prism-video-v4", name: "prism-video-v4", teamId: "prism", clusterId: "tahoe-donner", partition: "train-standard", gpus: 96, priority: 600, preemptible: true, state: "pending", elapsedMin: 0, remainingMin: 480, progressPct: 0, walltimeMin: 480, submittedMinAgo: 26, checkpointIntervalMin: 15, phase: "warmup" },
  { id: "oracle-scratch-19", name: "oracle-scratch-19", teamId: "oracle", clusterId: "tahoe-donner", partition: "research", gpus: 64, priority: 300, preemptible: true, state: "pending", elapsedMin: 0, remainingMin: 180, progressPct: 0, walltimeMin: 180, submittedMinAgo: 42, checkpointIntervalMin: 10, phase: "warmup" },
  { id: "sentinel-eval-backlog", name: "sentinel-eval-backlog", teamId: "sentinel", clusterId: "tahoe-donner", partition: "train-standard", gpus: 32, priority: 500, preemptible: true, state: "pending", elapsedMin: 0, remainingMin: 60, progressPct: 0, walltimeMin: 60, submittedMinAgo: 18, checkpointIntervalMin: 10, phase: "warmup" },
  { id: "relay-canary-next", name: "relay-canary-next", teamId: "relay", clusterId: "liffey-shannon", partition: "inference-prod", gpus: 16, priority: 800, preemptible: false, state: "pending", elapsedMin: 0, remainingMin: 30, progressPct: 0, walltimeMin: 30, submittedMinAgo: 6, checkpointIntervalMin: 5, phase: "warmup" },
  { id: "oracle-scratch-20", name: "oracle-scratch-20", teamId: "oracle", clusterId: "tahoe-rubicon", partition: "research", gpus: 8, priority: 300, preemptible: true, state: "pending", elapsedMin: 0, remainingMin: 90, progressPct: 0, walltimeMin: 90, submittedMinAgo: 52, checkpointIntervalMin: 10, phase: "warmup" },
  { id: "forge-dpo-eu", name: "forge-dpo-eu", teamId: "forge", clusterId: "liffey-shannon", partition: "train-standard", gpus: 48, priority: 700, preemptible: false, state: "pending", elapsedMin: 0, remainingMin: 240, progressPct: 0, walltimeMin: 240, submittedMinAgo: 31, checkpointIntervalMin: 15, phase: "warmup" },
];

export function createSeedJobs(clockMs: number): Job[] {
  const rng = new Rng(9001).stream("jobseed");
  return JOB_SEEDS.map((s) => {
    const submittedAt = clockMs - s.submittedMinAgo * 60_000;
    return {
      id: s.id,
      name: s.name,
      teamId: s.teamId,
      clusterId: s.clusterId,
      partition: s.partition,
      state: s.state,
      gpus: s.gpus,
      gpusPerNode: 8,
      priority: s.priority,
      preemptible: s.preemptible,
      submittedAt,
      startedAt: s.state === "running" ? clockMs - s.elapsedMin * 60_000 : undefined,
      walltimeMin: s.walltimeMin,
      checkpointIntervalMin: s.checkpointIntervalMin,
      lastCheckpointAt:
        s.state === "running"
          ? clockMs - Math.min(s.elapsedMin, rng.int(2, 24)) * 60_000
          : undefined,
      restartCount: 0,
      phase: s.phase,
      phaseEndsAt: clockMs + rng.int(6, 22) * 60_000,
      progressPct: s.progressPct,
      goodput: 0.82 + rng.range(0, 0.12),
      mfu: 0.38 + rng.range(0, 0.16),
      allocation: [],
      reason: s.state === "pending" ? "Resources" : undefined,
      nodeCount: Math.ceil(s.gpus / 8),
    };
  });
}

export const JOB_TEMPLATES = [
  { teamId: "sentinel", name: "sentinel-eval", gpus: 8, partition: "train-standard", walltimeMin: 30, priority: 500 },
  { teamId: "sentinel", name: "sentinel-eval", gpus: 16, partition: "train-standard", walltimeMin: 45, priority: 500 },
  { teamId: "oracle", name: "oracle-scratch", gpus: 8, partition: "research", walltimeMin: 60, priority: 300 },
  { teamId: "oracle", name: "oracle-scratch", gpus: 32, partition: "research", walltimeMin: 90, priority: 300 },
  { teamId: "forge", name: "forge-sweep", gpus: 32, partition: "train-standard", walltimeMin: 120, priority: 700 },
  { teamId: "prism", name: "prism-dataloader", gpus: 16, partition: "train-standard", walltimeMin: 90, priority: 600 },
  { teamId: "relay", name: "relay-canary", gpus: 16, partition: "inference-prod", walltimeMin: 30, priority: 800 },
] as const;
