import type { Objective, ShiftRun, SimState } from "@/lib/sim/types";
import { CLUSTERS } from "@/lib/data/world";

export const KNOWN_CHECKS = new Set([
  "viewed-clusters",
  "view-cluster",
  "inspect-node",
  "inspect-count",
  "node-state",
  "drain-node",
  "cordon-node",
  "drain-count",
  "cordon-count",
  "ack-signal",
  "ack-count",
  "cancel-job",
  "requeue-job",
  "submit-job",
  "power-cap",
  "resolve-incident",
  "resolve-count",
  "comms",
  "rma",
  "reset-gpu",
  "queue-wait-under",
  "free-gpus",
  "no-preempt",
  "open-alerts",
  "incident-opened",
  "power-under",
  "time-under",
  "gpu-state",
  "ack-incident",
]);

export interface CheckCtx {
  state: SimState;
  now: number;
  shift: ShiftRun;
}

function hasAction(ctx: CheckCtx, kind: string, target?: string): boolean {
  return ctx.state.actionLog.some((a) => a.kind === kind && (!target || a.target === target));
}

/**
 * Objective predicates are pure and cheap. Content refers to them by id and
 * params — never by executable code — so shifts stay reviewable and safe.
 */
export function checkObjective(obj: Objective, ctx: CheckCtx): boolean {
  const p = obj.params;
  const state = ctx.state;

  switch (obj.checkId) {
    case "viewed-clusters": {
      const required = CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => c.id);
      return required.every((id) => state.viewedClusters.includes(id));
    }
    case "view-cluster":
      return state.viewedClusters.includes(String(p.clusterId ?? ""));
    case "inspect-node":
      return hasAction(ctx, "view_node", String(p.nodeId ?? ""));
    case "inspect-count":
      return ctx.state.actionLog.filter((a) => a.kind === "view_node").length >= Number(p.count ?? 1);
    case "node-state": {
      const node = state.nodes.find((n) => n.id === p.nodeId);
      if (!node) return false;
      return String(p.states ?? "").split(",").includes(node.state);
    }
    case "drain-node": {
      const node = state.nodes.find((n) => n.id === p.nodeId);
      return node?.state === "repair";
    }
    case "cordon-node": {
      const node = state.nodes.find((n) => n.id === p.nodeId);
      return node?.state === "draining";
    }
    case "drain-count":
      return state.nodes.filter((n) => n.state === "repair").length >= Number(p.count ?? 1);
    case "cordon-count":
      return state.nodes.filter((n) => n.state === "draining").length >= Number(p.count ?? 1);
    case "ack-signal": {
      const signal = String(p.signal ?? "");
      return state.alerts.some((a) => a.acked && a.signal.toLowerCase().includes(signal.toLowerCase()));
    }
    case "ack-count":
      return state.alerts.filter((a) => a.acked).length >= Number(p.count ?? 1);
    case "cancel-job":
      return hasAction(ctx, "cancel_job", String(p.jobId ?? ""));
    case "requeue-job": {
      if (hasAction(ctx, "requeue_job")) return true;
      const job = state.jobs.find((j) => j.id === p.jobId);
      return Boolean(job && job.restartCount > 0);
    }
    case "submit-job":
      return hasAction(ctx, "submit_job");
    case "power-cap":
      return Object.keys(state.powerCaps).length >= Number(p.count ?? 1);
    case "resolve-incident":
      return state.incidents.some((i) => i.status === "resolved");
    case "resolve-count":
      return state.incidents.filter((i) => i.status === "resolved").length >= Number(p.count ?? 1);
    case "comms":
      return hasAction(ctx, "comms");
    case "rma":
      return hasAction(ctx, "rma");
    case "reset-gpu":
      return hasAction(ctx, "reset_gpu");
    case "queue-wait-under":
      return state.kpis.queueP95Min <= Number(p.minutes ?? 20);
    case "free-gpus":
      return state.kpis.freeGpus >= Number(p.count ?? 64);
    case "no-preempt":
      return !hasAction(ctx, "preempt_job");
    case "open-alerts":
      return state.alerts.filter((a) => !a.acked).length >= Number(p.count ?? 1);
    case "incident-opened":
      return state.incidents.length >= Number(p.count ?? 1);
    case "power-under":
      return state.kpis.powerMW <= Number(p.mw ?? 3.4);
    case "time-under":
      return (ctx.now - ctx.shift.startClockMs) / 60_000 <= Number(p.minutes ?? 25);
    case "gpu-state": {
      const gpu = state.gpus.find((g) => g.id === p.gpuId);
      if (!gpu) return false;
      return String(p.states ?? "").split(",").includes(gpu.state);
    }
    case "ack-incident": {
      const inc = state.incidents.find((i) => i.id === p.incidentId);
      return Boolean(inc && inc.status !== "open");
    }
    default:
      return false;
  }
}
