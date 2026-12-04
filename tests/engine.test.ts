import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { SimEngine } from "../lib/sim/engine";
import { getShift } from "../lib/data/shifts";
import { assessNodeRisk } from "../lib/sim/risk";

function hashState(e: SimEngine): string {
  const sample = {
    clock: e.state.clockMs,
    tick: e.state.tickCount,
    jobs: e.state.jobs.map((j) => [j.id, j.state, j.progressPct, j.restartCount]),
    nodes: e.state.nodes.map((n) => [n.id, n.state]),
    gpus: e.state.gpus.map((g) => [g.id, g.tempC, g.powerW, g.utilPct, g.jobId ?? ""]),
  };
  return createHash("sha256").update(JSON.stringify(sample)).digest("hex");
}

test("world has the promised fleet size", () => {
  const e = new SimEngine(20310314);
  assert.equal(e.state.gpus.length, 2240);
  assert.equal(e.state.nodes.length, 280);
  assert.equal(e.state.clusters.length, 6);
});

test("seed allocations are disjoint and match running jobs", () => {
  const e = new SimEngine(20310314);
  const owned = e.state.gpus.filter((g) => g.jobId).length;
  assert.equal(owned, 1920);
  const running = e.state.jobs.filter((j) => j.state === "running");
  for (const job of running) {
    assert.equal(job.allocation.reduce((a, x) => a + x.gpuIndices.length, 0), job.gpus);
  }
  const seen = new Set<string>();
  for (const job of running) {
    for (const a of job.allocation) for (const i of a.gpuIndices) {
      const id = `${a.nodeId}-g${i}`;
      assert.equal(seen.has(id), false, `GPU allocated twice: ${id}`);
      seen.add(id);
    }
  }
});

test("simulation is deterministic for a seed", () => {
  const a = new SimEngine(424242);
  const b = new SimEngine(424242);
  for (let i = 0; i < 10; i++) {
    a.tick();
    b.tick();
  }
  assert.equal(hashState(a), hashState(b));
});

test("different seeds diverge", () => {
  const a = new SimEngine(1);
  const b = new SimEngine(2);
  for (let i = 0; i < 10; i++) {
    a.tick();
    b.tick();
  }
  assert.notEqual(hashState(a), hashState(b));
});

test("draining a node requeues its job and removes it from rotation", () => {
  const e = new SimEngine(20310314);
  const job = e.state.jobs.find((j) => j.allocation.some((a) => a.nodeId === "bullrun-n041"));
  assert.ok(job, "expected a job on bullrun-n041");
  e.drainNode("bullrun-n041");
  const node = e.state.nodes.find((n) => n.id === "bullrun-n041");
  assert.equal(node?.state, "repair");
  assert.ok(job.restartCount >= 1);
  assert.equal(job.state, "pending");
  assert.equal(e.state.gpus.filter((g) => g.nodeId === "bullrun-n041" && g.jobId).length, 0);
});

test("Badge In shift can be completed", () => {
  const e = new SimEngine(101);
  const shift = getShift("t0-badge-in");
  assert.ok(shift);
  e.startShift(shift!);
  e.tick();
  for (const id of ["potomac-bullrun", "potomac-occoquan", "tahoe-donner", "tahoe-rubicon", "liffey-shannon"]) {
    e.viewCluster(id);
  }
  e.viewNode("donner-n001");
  const alert = e.state.alerts.find((a) => !a.acked);
  assert.ok(alert);
  e.ackAlert(alert!.id);
  e.tick();
  assert.equal(e.state.shift?.completed, true);
  assert.ok((e.state.shift?.score ?? 0) >= 60);
  assert.match(e.generateHandoff(), /Shift handoff/);
});

test("power cap is applied and visible", () => {
  const e = new SimEngine(20310314);
  e.setPowerCap("potomac-bullrun", 500);
  assert.equal(e.state.powerCaps["potomac-bullrun"], 500);
  e.tick();
  const gpu = e.state.gpus.find((g) => g.clusterId === "potomac-bullrun" && g.jobId);
  assert.ok(gpu);
  assert.ok(gpu!.powerW <= 520);
});


test("200 ticks preserve allocation invariants and finite metrics", () => {
  const e = new SimEngine(777);
  for (let i = 0; i < 200; i++) e.tick();
  const running = e.state.jobs.filter((j) => j.state === "running");
  const seen = new Set<string>();
  for (const job of running) {
    assert.equal(job.allocation.reduce((a, x) => a + x.gpuIndices.length, 0), job.gpus);
    for (const a of job.allocation) {
      for (const i of a.gpuIndices) {
        const id = `${a.nodeId}-g${i}`;
        assert.equal(seen.has(id), false, `GPU allocated twice: ${id}`);
        seen.add(id);
      }
    }
  }
  assert.equal(e.state.gpus.length, 2240);
  for (const g of e.state.gpus) {
    assert.ok(Number.isFinite(g.tempC) && Number.isFinite(g.powerW) && Number.isFinite(g.utilPct));
  }
  assert.ok(e.state.kpis.queueP95Min >= 0);
  assert.ok(e.state.kpis.ettr > 0 && e.state.kpis.ettr <= 1);
});

test("risk heuristic is finite, bounded, and explainable", () => {
  const e = new SimEngine(31337);
  for (let i = 0; i < 20; i++) e.tick();
  for (const node of e.state.nodes) {
    const gpus = e.state.gpus.filter((g) => g.nodeId === node.id);
    const risk = assessNodeRisk(node, gpus);
    assert.ok(risk.score >= 0 && risk.score <= 100);
    assert.ok(risk.reasons.length >= 1);
    assert.ok(risk.action.length > 0);
  }
});
