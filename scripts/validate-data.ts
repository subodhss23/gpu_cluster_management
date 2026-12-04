import { CLUSTERS, TEAMS, createNodesAndGpus, createLinks } from "../lib/data/world";
import { SHIFTS } from "../lib/data/shifts";
import { RUNBOOKS } from "../lib/data/runbooks";
import { KNOWN_CHECKS } from "../lib/sim/objectives";

const errors: string[] = [];
const warn: string[] = [];

const totalGpus = CLUSTERS.reduce((a, c) => a + c.gpuCount, 0);
const totalNodes = CLUSTERS.reduce((a, c) => a + c.nodeCount, 0);
if (totalGpus !== 2240) errors.push(`fleet GPU count ${totalGpus} !== 2240`);
if (totalNodes !== 280) errors.push(`fleet node count ${totalNodes} !== 280`);

const { nodes, gpus } = createNodesAndGpus(20310314);
if (nodes.length !== 280) errors.push(`generated nodes ${nodes.length} !== 280`);
if (gpus.length !== 2240) errors.push(`generated gpus ${gpus.length} !== 2240`);
const ids = new Set(gpus.map((g) => g.id));
if (ids.size !== 2240) errors.push("duplicate GPU ids");

const consumerQuota = TEAMS.filter((t) => t.id !== "lattice").reduce((a, t) => a + t.quotaGpus, 0);
if (consumerQuota !== 2496) errors.push(`consumer quota ${consumerQuota} !== 2496`);

const links = createLinks();
if (links.length !== 50) warn.push(`fabric links ${links.length} (expected 50)`);

const freeShifts = SHIFTS.filter((s) => s.free);
if (SHIFTS.length !== 12) errors.push(`launch shifts ${SHIFTS.length} !== 12`);
if (freeShifts.length !== 5) errors.push(`free shifts ${freeShifts.length} !== 5`);
if (new Set(SHIFTS.map((s) => s.id)).size !== SHIFTS.length) errors.push("duplicate shift ids");

const runbookSlugs = new Set(RUNBOOKS.map((r) => r.slug));
const freeRunbooks = RUNBOOKS.filter((r) => r.free);
if (RUNBOOKS.length !== 18) errors.push(`runbooks ${RUNBOOKS.length} !== 18`);
if (freeRunbooks.length !== 6) errors.push(`free runbooks ${freeRunbooks.length} !== 6`);

for (const shift of SHIFTS) {
  if (shift.objectives.length < 3) errors.push(`${shift.id}: fewer than 3 objectives`);
  for (const obj of shift.objectives) {
    if (!KNOWN_CHECKS.has(obj.checkId)) errors.push(`${shift.id}: unknown checkId ${obj.checkId}`);
  }
  for (const slug of shift.runbooks) {
    if (!runbookSlugs.has(slug)) errors.push(`${shift.id}: missing runbook ${slug}`);
  }
  const weight = shift.objectives.reduce((a, o) => a + o.weight, 0);
  if (weight !== 60) errors.push(`${shift.id}: objective weights ${weight} !== 60`);
  for (const required of shift.success.requiredObjectives) {
    if (!shift.objectives.some((o) => o.id === required)) errors.push(`${shift.id}: required objective ${required} missing`);
  }
}

for (const rb of RUNBOOKS) {
  if (!rb.steps.length && rb.free) warn.push(`free runbook ${rb.slug} has no steps`);
  if (!rb.summary) errors.push(`runbook ${rb.slug} missing summary`);
}

console.log(`fleet: ${totalGpus} GPUs / ${totalNodes} nodes`);
console.log(`teams: ${TEAMS.length} · consumer quota ${consumerQuota} (${(consumerQuota / totalGpus).toFixed(2)}x)`);
console.log(`shifts: ${SHIFTS.length} (${freeShifts.length} free) · runbooks: ${RUNBOOKS.length} (${freeRunbooks.length} free)`);
for (const w of warn) console.log(`warn: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  process.exit(1);
}
console.log("data valid");
