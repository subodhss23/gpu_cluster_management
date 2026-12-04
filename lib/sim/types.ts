export type SiteId = "potomac" | "tahoe" | "liffey";
export type ClusterId =
  | "potomac-bullrun"
  | "potomac-occoquan"
  | "potomac-staging"
  | "tahoe-donner"
  | "tahoe-rubicon"
  | "liffey-shannon";

export type NodeState =
  | "allocated"
  | "idle"
  | "draining"
  | "repair"
  | "burnin"
  | "offline";

export type GpuState = "ok" | "warn" | "critical" | "offline";

export type JobState =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "preempted"
  | "cancelled"
  | "requeued";

export type JobPhase = "warmup" | "compute" | "checkpoint" | "comm" | "idle";

export type PartitionId =
  | "train-priority"
  | "train-standard"
  | "inference-prod"
  | "research"
  | "staging";

export type ReasonCode =
  | "Resources"
  | "Priority"
  | "QOSMaxGRES"
  | "ReqNodeNotAvail"
  | "Dependency"
  | "Reservation"
  | "AssocGrpGRES";

export type IncidentStatus = "open" | "acknowledged" | "mitigated" | "resolved";
export type Severity = "SEV1" | "SEV2" | "SEV3" | "SEV4";
export type Chaos = "calm" | "normal" | "bad-week" | "hell-week";

export interface Site {
  id: SiteId;
  name: string;
  region: string;
  city: string;
  powerContractMW: number;
  pue: number;
  carbonIntensity: number;
  cooling: "air" | "liquid";
}

export interface Cluster {
  id: ClusterId;
  siteId: SiteId;
  code: string;
  hardware: "H100" | "H200" | "A100" | "GB200" | "MIXED";
  gpusPerNode: number;
  nodeCount: number;
  gpuCount: number;
  cooling: "air" | "liquid";
  purpose: string;
  fabricGbps: number;
  tdpW: number;
  hbmGB: number;
}

export interface Team {
  id: string;
  name: string;
  mission: string;
  color: string;
  quotaGpus: number;
  priority: number;
  ratePerGpuHour: number;
  onCall: { primary: string; secondary: string };
}

export interface Node {
  id: string;
  clusterId: ClusterId;
  rackId: string;
  pod: number;
  cpu: string;
  ramGB: number;
  bmcIp: string;
  firmware: { driver: string; nvswitch: string; bmc: string; ib: string };
  state: NodeState;
  stateSince: number;
  inletC: number;
  powerKW: number;
  fanRpm: number;
  ibErrors: number;
  notes?: string;
}

export interface Gpu {
  id: string;
  nodeId: string;
  clusterId: ClusterId;
  index: number;
  model: string;
  tdpW: number;
  hbmGB: number;
  state: GpuState;
  eccSbe: number;
  eccDbe: number;
  rowRemapPending: boolean;
  rowRemapFailure: boolean;
  xidLast?: number;
  xidCount24h: number;
  nvlinkCrc: number;
  pcieReplay: number;
  tempC: number;
  memTempC: number;
  powerW: number;
  utilPct: number;
  memUsedPct: number;
  smClockMhz: number;
  throttle?: "sw-power" | "hw-slowdown" | "thermal";
  jobId?: string;
}

export interface Allocation {
  nodeId: string;
  gpuIndices: number[];
}

export interface Job {
  id: string;
  name: string;
  teamId: string;
  clusterId: ClusterId;
  partition: PartitionId;
  state: JobState;
  gpus: number;
  gpusPerNode: number;
  priority: number;
  preemptible: boolean;
  submittedAt: number;
  startedAt?: number;
  endedAt?: number;
  walltimeMin: number;
  checkpointIntervalMin: number;
  lastCheckpointAt?: number;
  restartCount: number;
  phase: JobPhase;
  phaseEndsAt: number;
  progressPct: number;
  goodput: number;
  mfu: number;
  allocation: Allocation[];
  reason?: ReasonCode;
  failure?: { kind: "app" | "node" | "preempted" | "timeout"; detail: string };
  exitCode?: number;
  nodeCount: number;
}

export interface Alert {
  id: string;
  t: number;
  severity: Severity;
  title: string;
  entityKind: "gpu" | "node" | "link" | "job" | "cluster";
  entityId: string;
  signal: string;
  groupKey: string;
  acked: boolean;
  incidentId?: string;
  detail?: string;
}

export interface TimelineEntry {
  t: number;
  kind: "auto" | "note" | "action" | "comms";
  text: string;
  actor: string;
}

export interface Incident {
  id: string;
  sev: 1 | 2 | 3 | 4;
  title: string;
  status: IncidentStatus;
  openedAt: number;
  resolvedAt?: number;
  owner: string;
  alertIds: string[];
  affected: { nodes: string[]; jobs: string[]; teams: string[]; gpus: number };
  timeline: TimelineEntry[];
  rootCause?: string;
  postmortem?: string;
}

export interface FabricLink {
  id: string;
  clusterId: ClusterId;
  kind: "spine-leaf" | "leaf-node";
  rail: number;
  up: boolean;
  ber: number;
  crcDelta: number;
  flaps: number;
  nodeIds: string[];
}

export interface SimEvent {
  id: string;
  t: number;
  type: string;
  severity: "info" | "warn" | "crit";
  message: string;
  entityKind: string;
  entityId: string;
}

export interface ActionEntry {
  t: number;
  kind: string;
  target: string;
  label: string;
  penalty: number;
}

export interface HistoryPoint {
  t: number;
  util: number;
  powerMW: number;
  queue: number;
  ettr: number;
}

export interface Kpis {
  healthPct: number;
  allocatableGpus: number;
  totalGpus: number;
  runningJobs: number;
  pendingJobs: number;
  queueP95Min: number;
  ettr: number;
  openIncidents: number;
  powerMW: number;
  pue: number;
  costToday: number;
  utilization: number;
  freeGpus: number;
}

export interface ScriptEvent {
  atSimMin: number;
  type:
    | "inject-xid"
    | "inject-alert"
    | "raise-inlet"
    | "submit-job"
    | "open-incident"
    | "comms-request"
    | "checkpoint-storm"
    | "note";
  payload: Record<string, unknown>;
}

export interface Objective {
  id: string;
  label: string;
  weight: number;
  checkId: string;
  params: Record<string, string | number | boolean>;
}

export interface Shift {
  id: string;
  tier: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  orderInTier: number;
  title: string;
  hook: string;
  minutes: number;
  free: boolean;
  prerequisites: string[];
  brief: string;
  seed: number;
  script: ScriptEvent[];
  objectives: Objective[];
  success: { minScore: number; requiredObjectives: string[] };
  hints: string[];
  debrief: string;
  skills: string[];
  runbooks: string[];
}

export interface ShiftRun {
  def: Shift;
  startClockMs: number;
  objectives: Record<string, boolean>;
  hintsUsed: number;
  paused: boolean;
  pausedMs: number;
  completed: boolean;
  passed?: boolean;
  score?: number;
  breakdown?: {
    objectives: number;
    time: number;
    blast: number;
    sequence: number;
    handoff: number;
  };
  scriptIndex: number;
}

export interface SimState {
  version: number;
  seed: number;
  clockMs: number;
  speed: 1 | 4 | 12;
  tickCount: number;
  chaos: Chaos;
  sites: Site[];
  clusters: Cluster[];
  teams: Team[];
  nodes: Node[];
  gpus: Gpu[];
  jobs: Job[];
  alerts: Alert[];
  incidents: Incident[];
  links: FabricLink[];
  events: SimEvent[];
  actionLog: ActionEntry[];
  history: HistoryPoint[];
  clusterHistory: Record<string, HistoryPoint[]>;
  kpis: Kpis;
  shift?: ShiftRun;
  powerCaps: Record<string, number>;
  viewedClusters: string[];
  startedAt: number;
}
