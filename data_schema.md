# GOODPUT — Data Schema

**Version:** 1.0
**Date:** 2026-12-02
**Status:** Approved for build
**Database:** PostgreSQL 16 (`goodput`) on the shared server
**Related:** `technical_design.md`, `prd.md`

---

## 1. Conventions

- **Static world** (sites, clusters, nodes, teams, runbooks, shifts) lives in TypeScript seed modules under `lib/data/`. It is versioned in git, typed, and deterministic. It is *not* in Postgres.
- **Runtime sim** lives in browser memory (`SimState`) and is never written to Postgres. Only snapshots for resume stay in `localStorage`.
- **Durable user data** (identity, org, entitlement, progress, run logs, certifications) lives in Postgres.
- IDs: human-readable slugs for content (`t1-drain-dont-panic`), UUID v4 for users/orgs/rows, and stable ids like `bullrun-n041`, `bullrun-n041-g3`, `atlas-meridian4-pretrain-405b`.
- Timestamps: `timestamptz`, UTC. Sim time is a separate `bigint` epoch-ms field (`sim_time_ms`) and never confused with wall clock.
- JSON columns are `jsonb`, capped in application code, and versioned with `schema_version` where they persist across releases.

---

## 2. Static world types

### 2.1 Geography and hardware

```ts
type SiteId = 'potomac' | 'tahoe' | 'liffey';
type ClusterId =
  | 'potomac-bullrun' | 'potomac-occoquan' | 'potomac-staging'
  | 'tahoe-donner'   | 'tahoe-rubicon'
  | 'liffey-shannon';

interface Site {
  id: SiteId;
  name: string;              // 'POTOMAC'
  region: string;            // 'us-east-1'
  city: string;              // 'Ashburn, VA'
  powerContractMW: number;   // 18
  pue: number;               // 1.18 air
  carbonIntensity: number;   // kgCO2e per kWh
  cooling: 'air' | 'liquid';
}

interface Cluster {
  id: ClusterId;
  siteId: SiteId;
  code: string;              // 'BULL RUN'
  hardware: 'H100' | 'H200' | 'A100' | 'GB200' | 'MIXED';
  gpusPerNode: 8;
  nodeCount: number;
  gpuCount: number;
  fabric: { type: 'IB'; gbps: 400 | 200; rails: 8; topology: 'rail-optimized' };
  cooling: 'air' | 'liquid';
  purpose: string;
  quorumPodSize: number;     // 8 nodes
  firmwareProfile: string;   // 'h100-550.90'
}

interface Rack {
  id: string;                // 'bullrun-r07'
  clusterId: ClusterId;
  row: number;
  position: number;
  nodeIds: string[];         // 4 or 8
  powerLimitKW: number;
}

interface Node {
  id: string;                // 'bullrun-n041'
  clusterId: ClusterId;
  rackId: string;
  pod: number;               // 0..n
  rail: number;              // node-level placement metadata
  gpuIds: string[];          // 8
  cpu: string;               // '2× Xeon Platinum 8480C'
  ramGB: number;
  bmcIp: string;             // synthetic, 10.x
  firmware: { driver: string; nvswitch: string; bmc: string; ib: string };
  state: NodeState;
  stateSince: number;        // sim epoch ms
  ownerJobId?: string;
  health: HealthCheck[];
}

type NodeState = 'allocated' | 'idle' | 'draining' | 'repair' | 'burnin' | 'offline';

interface Gpu {
  id: string;                // 'bullrun-n041-g3'
  nodeId: string;
  clusterId: ClusterId;
  index: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  model: 'H100-SXM-80GB' | 'H200-SXM-141GB' | 'A100-SXM-80GB' | 'B200';
  tdpW: number;              // 700, 700, 400, 1200
  hbmGB: number;
  state: GpuState;           // 'ok' | 'warn' | 'critical' | 'offline'
  ecc: { sbe: number; dbe: number; rowRemapPending: boolean; rowRemapFailure: boolean };
  xid: { last?: number; at?: number; count24h: number };
  nvlink: { crc: number; throughputGbps: number };
  pcieReplay: number;
  tempC: number;             // current
  memTempC: number;
  powerW: number;
  utilPct: number;           // 0..100
  memUsedPct: number;
  smClockMhz: number;
  throttle?: 'sw-power' | 'hw-slowdown' | 'thermal';
}

interface HealthCheck {
  name: string;              // 'gpu-xid-scan'
  at: number;                // sim ms
  result: 'pass' | 'warn' | 'fail';
  detail?: string;
}
```

### 2.2 Organisation

```ts
interface Team {
  id: string;                // 'atlas'
  name: string;              // 'ATLAS'
  mission: string;
  color: string;             // token name, not hex in data
  quotaGpus: number;
  priority: number;          // 300..900
  ratePerGpuHour: number;    // chargeback
  onCall: { primary: string; secondary: string };
}

interface Quota {
  teamId: string;
  gpus: number;
  burstGpus: number;         // above quota, preemptible
  maxJobGpus: number;
  maxWalltimeHours: number;
}
```

### 2.3 Jobs and scheduling

```ts
type JobState = 'pending' | 'running' | 'completed' | 'failed' | 'preempted' | 'cancelled' | 'requeued';
type JobPhase = 'warmup' | 'compute' | 'checkpoint' | 'comm' | 'idle';
type ReasonCode = 'Resources' | 'Priority' | 'QOSMaxGRES' | 'ReqNodeNotAvail'
  | 'Dependency' | 'Reservation' | 'AssocGrpGRES';

interface Job {
  id: string;                // 'atlas-meridian4-pretrain-405b'
  name: string;
  teamId: string;
  partition: PartitionId;
  state: JobState;
  gpus: number;
  gpusPerNode: number;
  nodes: string[];
  allocation: { nodeId: string; gpuIndices: number[] }[];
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
  goodput: number;           // 0..1
  mfu: number;               // 0..1
  reason?: ReasonCode;
  failure?: { kind: 'app' | 'node' | 'preempted' | 'timeout'; detail: string };
  exitCode?: number;
}

type PartitionId = 'train-priority' | 'train-standard' | 'inference-prod' | 'research' | 'staging';
```

### 2.4 Events, alerts, incidents, fabric

```ts
interface SimEvent {
  id: string;
  t: number;
  type: SimEventType;
  severity: 'info' | 'warn' | 'crit';
  entity: { kind: 'gpu' | 'node' | 'link' | 'job' | 'cluster'; id: string };
  message: string;
  payload: Record<string, unknown>;
}

type SimEventType =
  | 'job.submitted' | 'job.started' | 'job.completed' | 'job.failed'
  | 'job.preempted' | 'job.requeued' | 'job.checkpoint'
  | 'node.drained' | 'node.cordoned' | 'node.returned' | 'node.health'
  | 'gpu.xid' | 'gpu.ecc' | 'gpu.rowremap' | 'gpu.reset'
  | 'link.flap' | 'link.ber' | 'thermal.warn' | 'power.cap'
  | 'incident.opened' | 'incident.resolved' | 'checkpoint.storm'
  | 'firmware.drift' | 'action.taken';

interface Alert {
  id: string;
  t: number;
  severity: 'SEV1' | 'SEV2' | 'SEV3' | 'SEV4';
  title: string;
  entity: { kind: 'gpu' | 'node' | 'link' | 'job' | 'cluster'; id: string };
  signal: string;            // 'XID 79', 'IB BER', 'HBM temp'
  groupKey: string;
  acked: boolean;
  incidentId?: string;
}

interface Incident {
  id: string;                // 'INC-2031-0314-01'
  sev: 1 | 2 | 3 | 4;
  title: string;
  status: 'open' | 'acknowledged' | 'mitigated' | 'resolved';
  openedAt: number;
  resolvedAt?: number;
  owner: string;
  alertIds: string[];
  affected: { nodes: string[]; jobs: string[]; teams: string[]; gpus: number };
  timeline: { t: number; kind: 'auto' | 'note' | 'action' | 'comms'; text: string; actor: string }[];
  rootCause?: string;
  postmortem?: string;
}

interface FabricLink {
  id: string;                // 'bullrun-leaf07-rail3'
  clusterId: ClusterId;
  kind: 'spine-leaf' | 'leaf-node';
  rail: number;
  up: boolean;
  ber: number;               // exponent, e.g. -12
  crcDelta: number;
  flaps: number;
  nodeIds: string[];
}
```

### 2.5 Telemetry catalog

```ts
interface MetricDef {
  key: string;               // 'DCGM_FI_DEV_GPU_TEMP'
  label: string;             // 'GPU temperature'
  unit: 'C' | 'W' | '%' | 'MHz' | 'count' | 'GB' | 'Gbps';
  domain: 'gpu' | 'node' | 'cluster' | 'fleet' | 'fabric' | 'storage';
  range: [number, number];
  warn: number;
  crit: number;
  description: string;
  badLooksLike: string;
}
```

| Key | Unit | Warn | Crit |
|---|---|---|---|
| `DCGM_FI_DEV_GPU_TEMP` | °C | 80 | 90 |
| `DCGM_FI_DEV_MEM_TEMP` | °C | 85 | 92 |
| `DCGM_FI_DEV_POWER_USAGE` | W | 650 | 700 |
| `DCGM_FI_DEV_GPU_UTIL` | % | — | — |
| `DCGM_FI_DEV_FB_USED` | % | 92 | 97 |
| `DCGM_FI_DEV_SM_CLOCK` | MHz | — | — |
| `DCGM_FI_DEV_XID_ERRORS` | count | 1 | 79 |
| `DCGM_FI_DEV_ECC_SBE_VOL_TOTAL` | count | 10 | 100 |
| `DCGM_FI_DEV_ECC_DBE_VOL_TOTAL` | count | 1 | 1 |
| `DCGM_FI_DEV_NVLINK_CRC_DATA_ERROR_TOTAL` | count | 1 | 10 |
| `DCGM_FI_DEV_PCIE_REPLAY_COUNTER` | count | 5 | 20 |
| `DCGM_FI_DEV_ROW_REMAP_PENDING` | bool | — | 1 |
| `DCGM_FI_DEV_ROW_REMAP_FAILURE` | bool | — | 1 |
| `DCGM_FI_DEV_THROTTLE_REASONS` | bitmask | — | 1 |
| `node_inlet_temp_c` | °C | 27 | 32 |
| `node_power_w` | W | 9500 | 10500 |
| `link_ber` | exponent | -10 | -8 |
| `cluster_queue_wait_p95_s` | s | 1200 | 3600 |

---

## 3. Content types

### 3.1 Shift

```ts
interface Shift {
  id: string;                 // 't1-drain-dont-panic'
  tier: 0|1|2|3|4|5|6|7;
  orderInTier: number;
  title: string;
  hook: string;
  minutes: number;
  free: boolean;
  prerequisites: string[];
  brief: string;              // markdown, in-world
  seed: number;
  startState: Partial<SimState>;  // cluster/node/job overrides
  script: ScriptEvent[];
  objectives: Objective[];
  success: { minScore: number; requiredObjectives: string[] };
  hints: { text: string; afterSimMin: number }[];
  debrief: string;
  skills: string[];
  runbooks: string[];         // slugs
}

interface Objective {
  id: string;
  label: string;
  weight: number;
  checkId: string;            // registered predicate, not serialized code
  params: Record<string, string | number | boolean>;
}

interface ScriptEvent {
  atSimMin: number;
  type: 'inject-xid' | 'flap-link' | 'raise-inlet' | 'submit-job'
      | 'open-incident' | 'comms-request' | 'checkpoint-storm' | 'note';
  payload: Record<string, unknown>;
  branchIf?: string;          // objective id or condition id
}
```

Scripts reference `checkId`s registered in `lib/sim/objectives.ts`. Content never ships executable predicates — it ships ids + params, which keeps content reviewable and safe.

### 3.2 Runbook

```ts
interface Runbook {
  slug: string;               // 'xid-79'
  title: string;
  domain: 'gpu' | 'fabric' | 'storage' | 'scheduler' | 'facility';
  severity: 'SEV1' | 'SEV2' | 'SEV3';
  summary: string;
  symptoms: string[];
  confirm: { label: string; cli?: string; expected?: string }[];
  blastRadius: string;
  steps: { title: string; detail: string; action?: ActionKind }[];
  rollback: string[];
  escalate: { team: string; via: string; sla: string };
  relatedXids: number[];
  free: boolean;
  updatedAt: string;
}
```

---

## 4. PostgreSQL schema

Database: `goodput`. Charset UTF-8. All timestamps `timestamptz`.

```sql
-- ---------- identity (Auth.js compatible) ----------
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub    text UNIQUE,
  email         text NOT NULL UNIQUE,
  name          text,
  avatar_url    text,
  email_verified_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE accounts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider          text NOT NULL,
  provider_account_id text NOT NULL,
  refresh_token     text,
  access_token      text,
  expires_at        bigint,
  token_type        text,
  scope             text,
  id_token          text,
  session_state     text,
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token text NOT NULL UNIQUE,
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires       timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE verification_tokens (
  identifier text NOT NULL,
  token      text NOT NULL UNIQUE,
  expires    timestamptz NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- ---------- orgs ----------
CREATE TABLE orgs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  slug       text NOT NULL UNIQUE,
  plan       text NOT NULL DEFAULT 'free'
             CHECK (plan IN ('free','pro','team','enterprise')),
  seats      int  NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id    uuid NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  role      text NOT NULL DEFAULT 'learner'
            CHECK (role IN ('learner','manager','admin')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, org_id)
);

-- ---------- entitlement ----------
CREATE TABLE entitlements (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid REFERENCES users(id) ON DELETE CASCADE,
  org_id                 uuid REFERENCES orgs(id) ON DELETE CASCADE,
  plan                   text NOT NULL CHECK (plan IN ('free','pro','team','enterprise')),
  status                 text NOT NULL CHECK (status IN ('active','past_due','canceled','trialing')),
  stripe_customer_id     text,
  stripe_subscription_id text,
  seats                  int,
  current_period_end     timestamptz,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR org_id IS NOT NULL)
);
CREATE UNIQUE INDEX entitlements_user_active_idx
  ON entitlements(user_id) WHERE org_id IS NULL;
CREATE INDEX entitlements_org_idx ON entitlements(org_id);
CREATE INDEX entitlements_sub_idx ON entitlements(stripe_subscription_id);

CREATE TABLE billing_events (
  id           text PRIMARY KEY,          -- Stripe event id
  type         text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  payload      jsonb NOT NULL
);

-- ---------- learning ----------
CREATE TABLE shift_progress (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shift_id     text NOT NULL,
  status       text NOT NULL CHECK (status IN ('started','completed','failed')),
  best_score   int  NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100),
  attempts     int  NOT NULL DEFAULT 0,
  minutes      int  NOT NULL DEFAULT 0,
  last_result  jsonb,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, shift_id)
);
CREATE INDEX shift_progress_status_idx ON shift_progress(user_id, status);

CREATE TABLE shift_runs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shift_id     text NOT NULL,
  seed         bigint NOT NULL,
  started_at   timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  score        int,
  outcome      text CHECK (outcome IN ('completed','failed','abandoned')),
  duration_s   int,
  result       jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX shift_runs_user_idx ON shift_runs(user_id, started_at DESC);

CREATE TABLE action_log (
  id        bigserial PRIMARY KEY,
  run_id    uuid NOT NULL REFERENCES shift_runs(id) ON DELETE CASCADE,
  sim_time_ms bigint NOT NULL,
  action    text NOT NULL,
  target    text,
  payload   jsonb NOT NULL DEFAULT '{}'::jsonb,
  outcome   text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX action_log_run_idx ON action_log(run_id, id);

CREATE TABLE certifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level      text NOT NULL CHECK (level IN ('operator','diagnostician','incident-commander')),
  score      int  NOT NULL,
  verify_id  text NOT NULL UNIQUE,
  issued_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, level)
);

CREATE TABLE runbook_views (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  runbook_slug text NOT NULL,
  views        int  NOT NULL DEFAULT 1,
  last_viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, runbook_slug)
);

CREATE TABLE schema_migrations (
  version    int PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

-- updated_at helper
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_touch BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER entitlements_touch BEFORE UPDATE ON entitlements
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
```

### 4.1 Query patterns

- Entitlement for a user: `SELECT plan, status, current_period_end FROM entitlements WHERE user_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`.
- Org members' progress (team analytics): join `memberships` → `shift_progress`; aggregate by shift.
- Resume: `SELECT * FROM shift_progress WHERE user_id = $1 ORDER BY updated_at DESC`.
- Verify certificate: `SELECT ... FROM certifications WHERE verify_id = $1`.

### 4.2 Migrations

Numbered files `db/migrations/001_init.sql`, `002_…`. `npm run db:migrate` applies pending versions in a transaction and records them. App boot reads `MAX(version)` and logs a warning if the code expects newer. Rollback is not automated; each migration must be additive or backward-compatible for one release.

### 4.3 Seeding

`npm run db:seed` creates a demo org and a demo user (`demo@goodput.local`, no login) with completed progress for screenshots. Idempotent via `ON CONFLICT`. Never run automatically in production.

---

## 5. Runtime `SimState`

```ts
interface SimState {
  schemaVersion: 1;
  seed: number;
  clockMs: number;            // sim epoch
  speed: 1 | 4 | 12;
  chaos: 'calm' | 'normal' | 'bad-week' | 'hell-week';
  sites: Site[];
  clusters: Cluster[];
  racks: Rack[];
  nodes: Record<string, Node>;
  gpus: Record<string, Gpu>;
  teams: Team[];
  quotas: Record<string, Quota>;
  jobs: Record<string, Job>;
  queues: Record<PartitionId, string[]>;   // job ids, ordered
  reservations: Reservation[];
  links: Record<string, FabricLink>;
  alerts: Alert[];
  incidents: Record<string, Incident>;
  events: SimEvent[];         // last 200
  metrics: MetricRingBuffers; // not serialized
  actionLog: ActionLogEntry[];
  shift?: ShiftRuntimeState;
  rng: { [stream: string]: number };
}
```

`snapshot()` excludes `metrics` and truncates `events` to 200. Size budget: ≤ 1.5 MB JSON.

---

## 6. Retention and privacy

- `shift_runs.result` and `action_log.payload` retained 24 months; then delete by `completed_at`.
- `billing_events` retained 7 years (financial).
- No telemetry history in Postgres.
- PII: email, name, avatar. Data export endpoint (v1.1) returns JSON; deletion cascades via `users`.
- Analytics excludes email/name; `distinct_id` is UUID.
- Stripe IDs are stored only on `entitlements`.

---

## 7. Seed file contracts

```
lib/data/
  sites.ts
  clusters.ts
  racks.ts          // generated at build time from cluster specs
  nodes.ts          // 280 records, deterministic ids
  teams.ts
  quotas.ts
  runbooks.ts
  shifts/
    index.ts
    t0-badge-in.ts
    …
  metric-catalog.ts
```

Validation: `npm run validate:data` checks:
- GPU count per cluster equals `nodeCount × 8`.
- Every node's rack exists; every rack's cluster exists.
- Consumer quota sum = 2,496; capacity is 2,240 → 256 GPUs (1.11×) intentional oversubscription.
- All shift objectives reference registered `checkId`s.
- All runbook slugs referenced by shifts exist.
- All XIDs cited exist in the XID catalog.
- All script event types are known.

Build fails if validation fails.

---

## 8. Example seed row

```json
{
  "id": "bullrun-n041",
  "clusterId": "potomac-bullrun",
  "rackId": "bullrun-r11",
  "pod": 5,
  "rail": 1,
  "gpuIds": ["bullrun-n041-g0", "…"],
  "cpu": "2× Xeon Platinum 8480C",
  "ramGB": 2048,
  "bmcIp": "10.31.7.41",
  "firmware": { "driver": "550.90.07", "nvswitch": "1.6.0", "bmc": "3.02.11", "ib": "32.2000" },
  "state": "allocated",
  "ownerJobId": "atlas-meridian4-pretrain-405b"
}
```

```json
{
  "id": "bullrun-n041-g3",
  "nodeId": "bullrun-n041",
  "clusterId": "potomac-bullrun",
  "index": 3,
  "model": "H100-SXM-80GB",
  "tdpW": 700,
  "hbmGB": 80,
  "state": "warn",
  "ecc": { "sbe": 12, "dbe": 0, "rowRemapPending": false, "rowRemapFailure": false },
  "xid": { "last": 63, "count24h": 2 },
  "nvlink": { "crc": 0, "throughputGbps": 450 },
  "pcieReplay": 3,
  "tempC": 78.4,
  "memTempC": 71.2,
  "powerW": 611,
  "utilPct": 92,
  "memUsedPct": 88,
  "smClockMhz": 1755
}
```
