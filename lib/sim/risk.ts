import type { Gpu, Node } from "@/lib/sim/types";

export type RiskLevel = "low" | "watch" | "elevated" | "critical";

export interface NodeRisk {
  nodeId: string;
  clusterId: string;
  score: number;
  level: RiskLevel;
  reasons: string[];
  action: string;
  hottestC: number;
  affectedGpus: number;
}

/**
 * A deterministic, explainable risk heuristic. It is deliberately not a
 * black box: every point has a reason the operator can read and verify.
 */
export function assessNodeRisk(node: Node, gpus: Gpu[]): NodeRisk {
  let score = 0;
  const reasons: string[] = [];
  const hot = gpus.reduce((m, g) => Math.max(m, g.tempC), 0);
  let affected = 0;
  let action = "Monitor";

  if (node.state === "offline") {
    score += 80;
    reasons.push("Node is offline");
    action = "RMA / facility";
  } else if (node.state === "repair") {
    score += 45;
    reasons.push("Node is in repair");
    action = "Verify repair";
  } else if (node.state === "draining") {
    score += 10;
    reasons.push("Node is cordoned");
    action = "Finish maintenance";
  }

  if (node.inletC >= 29) {
    score += 10;
    reasons.push(`Inlet ${node.inletC.toFixed(1)}°C`);
    action = action === "Monitor" ? "Facility check" : action;
  }

  for (const g of gpus) {
    let gpuScore = 0;
    if (g.xidLast === 63) {
      gpuScore += 15;
      reasons.push(`${g.id.split("-").pop()} XID 63 row remap`);
    }
    if (g.xidLast === 79) {
      gpuScore += 45;
      reasons.push(`${g.id.split("-").pop()} XID 79`);
      action = "Drain node";
    } else if (g.xidLast === 48 || g.eccDbe > 0) {
      gpuScore += 40;
      reasons.push(`${g.id.split("-").pop()} uncorrectable ECC`);
      action = "Reset / RMA";
    } else if (g.xidLast === 74 || g.nvlinkCrc > 0) {
      gpuScore += 18;
      reasons.push(`${g.id.split("-").pop()} NVLink errors`);
      if (action === "Monitor") action = "Reset GPU";
    } else if (g.rowRemapFailure) {
      gpuScore += 50;
      reasons.push(`${g.id.split("-").pop()} row remap failure`);
      action = "RMA";
    } else if (g.rowRemapPending) {
      gpuScore += 22;
      reasons.push(`${g.id.split("-").pop()} row remap pending`);
      if (action === "Monitor") action = "Verify row remap";
    } else if (g.pcieReplay >= 10) {
      gpuScore += 20;
      reasons.push(`${g.id.split("-").pop()} PCIe replay ${g.pcieReplay}`);
      if (action === "Monitor") action = "Inspect PCIe";
    } else if (g.eccSbe >= 30) {
      gpuScore += 10;
      reasons.push(`${g.id.split("-").pop()} ECC SBE ${g.eccSbe}`);
    }

    if (g.tempC >= 90) {
      gpuScore += 18;
      reasons.push(`${g.id.split("-").pop()} ${g.tempC.toFixed(1)}°C`);
      if (action === "Monitor") action = "Thermal triage";
    } else if (g.tempC >= 85) {
      gpuScore += 8;
      reasons.push(`${g.id.split("-").pop()} hot`);
    }

    if (gpuScore > 0) affected++;
    score += Math.min(gpuScore, 60);
  }

  if (node.firmware.driver !== "550.90.07") {
    score += 4;
    reasons.push("Firmware drift");
  }

  score = Math.min(100, score);
  const level: RiskLevel = score >= 70 ? "critical" : score >= 40 ? "elevated" : score >= 18 ? "watch" : "low";
  if (level === "low") {
    reasons.length = 0;
    reasons.push("No elevated signal");
    action = "Monitor";
  }

  return {
    nodeId: node.id,
    clusterId: node.clusterId,
    score,
    level,
    reasons: [...new Set(reasons)].slice(0, 3),
    action,
    hottestC: hot,
    affectedGpus: affected,
  };
}

export function fleetRisks(nodes: Node[], gpusByNode: Map<string, Gpu[]>): NodeRisk[] {
  return nodes
    .map((n) => assessNodeRisk(n, gpusByNode.get(n.id) ?? []))
    .filter((r) => r.level !== "low")
    .sort((a, b) => b.score - a.score || a.nodeId.localeCompare(b.nodeId));
}
