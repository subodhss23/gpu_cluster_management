"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  Copy,
  ArrowUpRight,
  Cpu,
  Grid3X3,
  Network,
  RotateCcw,
  Search,
  Table2,
  Thermometer,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/shell";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { Card, Chip, EmptyState } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { assessNodeRisk } from "@/lib/sim/risk";
import { CLUSTERS, teamFor } from "@/lib/data/world";
import type { ClusterId, Gpu, Job, Node, NodeState } from "@/lib/sim/types";
import { cn, fmtAgo, fmtClock } from "@/lib/utils";
import { tempTone } from "@/components/charts";

type View = "pods" | "nodes" | "table" | "topology";
type Filter = "all" | "allocated" | "idle" | "draining" | "repair" | "xid" | "hot" | "drift" | "risk";

const STATE_LABEL: Record<NodeState, string> = {
  allocated: "Allocated",
  idle: "Idle",
  draining: "Cordoned",
  repair: "Repair",
  burnin: "Burn-in",
  offline: "Offline",
};

const STATE_TONE: Record<NodeState, string> = {
  allocated: "chip-sodium",
  idle: "chip-muted",
  draining: "chip-info",
  repair: "chip-crit",
  burnin: "chip-violet",
  offline: "chip-crit",
};

function gpuTone(g: Gpu, node: Node): string {
  if (node.state === "offline" || node.state === "repair") return "led-off";
  if (g.state === "critical") return "led-crit";
  if (g.state === "warn") return "led-warn";
  if (node.state === "draining") return "led-drain";
  if (g.jobId) return "led-alloc";
  return "led-idle";
}

export default function FleetPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const params = useSearchParams();
  const [cluster, setCluster] = useState<ClusterId | "all">("all");
  const [view, setView] = useState<View>("pods");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "gpus" | "sensors" | "events" | "history">("overview");
  const [confirmDrain, setConfirmDrain] = useState(false);

  useEffect(() => {
    const q = params.get("cluster");
    if (q && CLUSTERS.some((c) => c.id === q)) setCluster(q as ClusterId);
    const node = params.get("node");
    if (node) {
      setFilter("all");
      setCluster("all");
      setSearch("");
      setSelectedId(node);
      setTab("overview");
      engine.viewNode(node);
    }
    if (params.get("risk") === "1") setFilter("risk");
  }, [params, engine]);

  useEffect(() => {
    if (cluster !== "all") engine.viewCluster(cluster);
  }, [cluster, engine]);

  const selected = selectedId ? state.nodes.find((n) => n.id === selectedId) ?? null : null;

  const gpusByNode = useMemo(() => {
    const map = new Map<string, Gpu[]>();
    for (const g of state.gpus) {
      const arr = map.get(g.nodeId);
      if (arr) arr.push(g);
      else map.set(g.nodeId, [g]);
    }
    return map;
  }, [state.version, state.gpus]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.nodes.filter((n) => {
      if (cluster !== "all" && n.clusterId !== cluster) return false;
      if (term && !n.id.includes(term) && !n.clusterId.includes(term)) return false;
      const gpus = gpusByNode.get(n.id) ?? [];
      if (filter === "xid" && !gpus.some((g) => g.xidLast)) return false;
      if (filter === "hot" && !gpus.some((g) => g.tempC >= 85)) return false;
      if (filter === "drift" && n.firmware.driver === "550.90.07") return false;
      if (filter === "risk" && assessNodeRisk(n, gpus).level === "low") return false;
      if (["allocated", "idle", "draining", "repair"].includes(filter) && n.state !== filter) return false;
      return true;
    });
  }, [state.nodes, gpusByNode, cluster, filter, search]);

  const podGroups = useMemo(() => {
    const order = new Map(CLUSTERS.map((c, i) => [c.id, i]));
    const map = new Map<string, Node[]>();
    for (const n of filtered) {
      const key = `${n.clusterId}:${n.pod}`;
      const list = map.get(key);
      if (list) list.push(n);
      else map.set(key, [n]);
    }
    return [...map.entries()]
      .map(([key, nodes]) => ({ key, nodes, clusterId: nodes[0].clusterId, pod: nodes[0].pod }))
      .sort((a, b) => (order.get(a.clusterId) ?? 0) - (order.get(b.clusterId) ?? 0) || a.pod - b.pod);
  }, [filtered]);

  const openNode = (id: string) => {
    setSelectedId(id);
    setTab("overview");
    engine.viewNode(id);
  };

  const doDrain = () => {
    if (!selected) return;
    engine.drainNode(selected.id);
    push({
      kind: "success",
      title: `${selected.id} drained`,
      body: "Jobs requeued. The node is in repair. The queue will re-place them.",
    });
    setConfirmDrain(false);
  };

  return (
    <>
      <PageHeader
        title="Fleet"
        description="280 nodes, 2,240 GPUs, five production clusters and a staging rack. Find the machine. Read its state. Act deliberately."
        meta={<span className="chip chip-muted">{filtered.length} NODES</span>}
        actions={
          <>
            <div className="flex items-center rounded border border-hairline bg-surface p-0.5">
              {([
                ["pods", Boxes],
                ["nodes", Grid3X3],
                ["table", Table2],
                ["topology", Network],
              ] as const).map(([v, Icon]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={cn("rounded-[2px] px-2 py-1", view === v ? "bg-raised text-sodium" : "text-faint hover:text-body")}
                  aria-pressed={view === v}
                  aria-label={v}
                  title={v}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded border border-hairline bg-surface px-2">
              <Search size={13} className="text-faint" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search node…"
                className="h-7 w-[140px] bg-transparent text-[12px] outline-none placeholder:text-faint"
                aria-label="Search nodes"
              />
            </div>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button onClick={() => setCluster("all")} className={cn("chip", cluster === "all" ? "chip-sodium" : "chip-muted")}>
          ALL CLUSTERS
        </button>
        {CLUSTERS.map((c) => (
          <button key={c.id} onClick={() => setCluster(c.id)} className={cn("chip", cluster === c.id ? "chip-sodium" : "chip-muted")}>
            {c.code}
          </button>
        ))}
        <span className="mx-2 h-4 w-px bg-hairline" />
        {([
          ["all", "Any state"],
          ["allocated", "Allocated"],
          ["idle", "Idle"],
          ["draining", "Cordoned"],
          ["repair", "Repair"],
          ["xid", "XID > 0"],
          ["hot", "≥ 85°C"],
          ["drift", "Firmware drift"],
          ["risk", "At risk"],
        ] as const).map(([f, label]) => (
          <button key={f} onClick={() => setFilter(f)} className={cn("chip", filter === f ? "chip-info" : "chip-muted")}>
            {label}
          </button>
        ))}
      </div>

      {view === "pods" && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {podGroups.map((group) => {
            const cluster = CLUSTERS.find((c) => c.id === group.clusterId);
            const gpus = group.nodes.flatMap((n) => gpusByNode.get(n.id) ?? []);
            const hottest = gpus.reduce((m, g) => Math.max(m, g.tempC), 0);
            const power = group.nodes.reduce((a, n) => a + n.powerKW, 0);
            const alloc = group.nodes.filter((n) => n.state === "allocated").length;
            return (
              <Card key={group.key} className="p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="mono text-[9px] text-faint">{cluster?.code ?? group.clusterId}</span>
                    <span className="text-[11px] font-medium">POD {String(group.pod).padStart(2, "0")}</span>
                    <span className="chip chip-muted">{group.nodes.length} nodes</span>
                  </div>
                  <div className="mono flex shrink-0 gap-2 text-[9px] text-faint">
                    <span className={hottest >= 88 ? "text-crit" : ""}>{hottest.toFixed(0)}°C</span>
                    <span>{power.toFixed(1)} kW</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {group.nodes.map((n) => (
                    <NodeTile key={n.id} node={n} gpus={gpusByNode.get(n.id) ?? []} onOpen={() => openNode(n.id)} />
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-hairline pt-1.5 text-[8px] uppercase tracking-wider text-faint">
                  <span>{alloc}/{group.nodes.length} allocated</span>
                  <span>pod {group.pod}</span>
                </div>
              </Card>
            );
          })}
          {podGroups.length === 0 && (
            <div className="col-span-full rounded border border-hairline bg-surface">
              <EmptyState
                title="No nodes match"
                body="Clear the filters or search a different cluster."
                action={<button className="btn btn-secondary btn-sm" onClick={() => { setFilter("all"); setSearch(""); setCluster("all"); }}>Clear filters</button>}
              />
            </div>
          )}
        </div>
      )}

      {view === "nodes" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8">
          {filtered.map((n) => (
            <NodeTile key={n.id} node={n} gpus={gpusByNode.get(n.id) ?? []} onOpen={() => openNode(n.id)} />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full rounded border border-hairline bg-surface">
              <EmptyState
                title="No nodes match"
                body="Clear the filters or search a different cluster."
                action={<button className="btn btn-secondary btn-sm" onClick={() => { setFilter("all"); setSearch(""); setCluster("all"); }}>Clear filters</button>}
              />
            </div>
          )}
        </div>
      )}

      {view === "table" && (
        <Card className="overflow-hidden">
          <div className="max-h-[calc(100dvh-260px)] overflow-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Node</th>
                  <th>Cluster</th>
                  <th>State</th>
                  <th className="text-right">GPUs</th>
                  <th className="text-right">Hottest</th>
                  <th className="text-right">Inlet</th>
                  <th className="text-right">Power</th>
                  <th>Driver</th>
                  <th>Job</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((n) => {
                  const gpus = gpusByNode.get(n.id) ?? [];
                  const hottest = gpus.reduce((m, g) => Math.max(m, g.tempC), 0);
                  const used = gpus.filter((g) => g.jobId).length;
                  const jobId = gpus.find((g) => g.jobId)?.jobId;
                  return (
                    <tr
                      key={n.id}
                      tabIndex={0}
                      className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--sodium)]"
                      onClick={() => openNode(n.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openNode(n.id);
                        }
                      }}
                    >
                      <td className="mono text-[11px]">{n.id}</td>
                      <td className="text-muted">{n.clusterId.split("-")[1]}</td>
                      <td><span className={`chip ${STATE_TONE[n.state]}`}>{STATE_LABEL[n.state]}</span></td>
                      <td className="num">{used}/8</td>
                      <td className={cn("num", hottest >= 88 && "text-crit", hottest >= 82 && hottest < 88 && "text-warn")}>{hottest.toFixed(1)}°C</td>
                      <td className="num">{n.inletC.toFixed(1)}°C</td>
                      <td className="num">{n.powerKW.toFixed(2)} kW</td>
                      <td className={cn("mono text-[10px]", n.firmware.driver !== "550.90.07" && "text-warn")}>{n.firmware.driver}</td>
                      <td className="max-w-[200px] truncate text-[10px] text-faint">{jobId ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {view === "topology" && (
        <Topology
          clusterId={(cluster === "all" ? CLUSTERS[0].id : cluster) as ClusterId}
          onSelect={openNode}
        />
      )}

      {selected && (
        <NodeDrawer
          node={selected}
          tab={tab}
          setTab={setTab}
          onClose={() => setSelectedId(null)}
          onDrain={() => setConfirmDrain(true)}
          gpus={gpusByNode.get(selected.id) ?? []}
          clock={state.clockMs}
          job={state.jobs.find((j) => j.state === "running" && j.allocation.some((a) => a.nodeId === selected.id))}
          alerts={state.alerts.filter((a) => a.entityId === selected.id || a.entityId.startsWith(selected.id))}
        />
      )}

      {confirmDrain && selected && (
        <ConfirmDrain
          node={selected}
          job={state.jobs.find((j) => j.state === "running" && j.allocation.some((a) => a.nodeId === selected.id))}
          clock={state.clockMs}
          onCancel={() => setConfirmDrain(false)}
          onConfirm={doDrain}
        />
      )}
    </>
  );
}

function NodeTile({ node, gpus, onOpen }: { node: Node; gpus: Gpu[]; onOpen: () => void }) {
  const hottest = gpus.reduce((m, g) => Math.max(m, g.tempC), 0);
  const allocated = gpus.filter((g) => g.jobId).length;
  const risk = assessNodeRisk(node, gpus);
  return (
    <button
      data-state={node.state}
      className="node-tile text-left"
      onClick={onOpen}
      aria-label={`${node.id}, ${STATE_LABEL[node.state]}, ${allocated} of 8 GPUs allocated, hottest ${hottest.toFixed(0)}°C`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="mono flex min-w-0 items-center gap-1 truncate text-[9px] text-faint" title={node.id}>
          {node.id.split("-").pop()}
          {risk.level !== "low" && (
            <span
              className={cn("h-1.5 w-1.5 shrink-0 rounded-full", risk.level === "critical" ? "bg-crit" : risk.level === "elevated" ? "bg-warn" : "bg-info")}
              title={`Risk: ${risk.level} — ${risk.reasons.join(", ")}`}
            />
          )}
        </span>
        <span className="mono text-[9px]" style={{ color: tempTone(hottest) }}>{hottest.toFixed(0)}°</span>
      </div>
      <div className="mt-1.5 grid grid-cols-4 gap-[3px]">
        {gpus.map((g) => (
          <span key={g.id} className={cn("led h-[6px] w-full rounded-[1px]", gpuTone(g, node))} />
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[8px] uppercase tracking-wider text-faint">{STATE_LABEL[node.state]}</span>
        <span className="mono text-[8px] text-faint">{allocated}/8</span>
      </div>
    </button>
  );
}

function NodeDrawer({
  node,
  tab,
  setTab,
  onClose,
  onDrain,
  gpus,
  job,
  alerts,
  clock,
}: {
  node: Node;
  clock: number;
  tab: "overview" | "gpus" | "sensors" | "events" | "history";
  setTab: (t: "overview" | "gpus" | "sensors" | "events" | "history") => void;
  onClose: () => void;
  onDrain: () => void;
  gpus: Gpu[];
  job?: Job;
  alerts: ReturnType<typeof useSimState>["alerts"];
}) {
  const { engine } = useSim();
  const { push } = useToast();
  const team = job ? teamFor(job.teamId) : null;
  const trapRef = useFocusTrap<HTMLElement>(true, onClose);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/45" onClick={onClose} aria-hidden />
      <aside
        ref={trapRef}
        tabIndex={-1}
        className="fixed inset-y-0 right-0 z-50 flex w-[560px] max-w-full flex-col border-l border-hairline-strong bg-raised shadow-2xl outline-none"
        role="dialog"
        aria-modal="true"
        aria-label={`Node ${node.id}`}
      >
        <header className="border-b border-hairline p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="mono text-[15px] font-medium">{node.id}</span>
                <span className={`chip ${STATE_TONE[node.state]}`}>{STATE_LABEL[node.state]}</span>
              </div>
              <div className="mt-1 text-[11px] text-faint">
                {node.clusterId} · {node.rackId} · pod {node.pod} · {node.cpu}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(node.id).then(
                    () => push({ kind: "success", title: "Node id copied", body: node.id }),
                    () => push({ kind: "error", title: "Copy failed" }),
                  );
                }}
                className="rounded p-1 text-faint hover:bg-overlay hover:text-body"
                aria-label="Copy node id"
                title="Copy node id"
              >
                <Copy size={14} />
              </button>
              <button onClick={onClose} className="rounded p-1 text-faint hover:bg-overlay hover:text-body" aria-label="Close node drawer">
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {node.state !== "repair" && node.state !== "offline" && (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    engine.cordonNode(node.id);
                    push({ kind: "info", title: `${node.id} cordoned`, body: "No new work lands here. Existing jobs stay." });
                  }}
                >
                  Cordon
                </button>
                <button className="btn btn-secondary btn-sm" onClick={onDrain}>
                  Drain
                </button>
              </>
            )}
            {(node.state === "repair" || node.state === "draining") && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (engine.returnNode(node.id)) push({ kind: "success", title: `${node.id} returned to service`, body: "Back in the rotation." });
                  else push({ kind: "error", title: "Can't return node", body: "It still has a running job." });
                }}
              >
                Return to service
              </button>
            )}
            <button
              className="btn btn-danger btn-sm"
              onClick={() => {
                engine.requestRma(node.id);
                push({ kind: "warn", title: `RMA opened for ${node.id}`, body: "Hardware stays out of rotation." });
              }}
            >
              RMA
            </button>
            {job && <span className="ml-auto text-[10px] text-faint">job: {job.name}</span>}
          </div>
        </header>

        <div className="flex border-b border-hairline px-2">
          {(["overview", "gpus", "sensors", "events", "history"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "border-b-2 px-3 py-2 text-[11px] capitalize transition-colors",
                tab === t ? "border-sodium text-body" : "border-transparent text-faint hover:text-muted",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="scroll-y flex-1 p-4">
          {tab === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { l: "Hottest GPU", v: `${Math.max(...gpus.map((g) => g.tempC)).toFixed(1)}°C`, icon: Thermometer },
                  { l: "Node power", v: `${node.powerKW.toFixed(2)} kW`, icon: Zap },
                  { l: "Inlet", v: `${node.inletC.toFixed(1)}°C`, icon: Cpu },
                ].map((s) => (
                  <div key={s.l} className="rounded border border-hairline bg-surface p-2.5">
                    <s.icon size={12} className="text-faint" />
                    <div className="mono mt-1 text-[14px]">{s.v}</div>
                    <div className="micro mt-0.5">{s.l}</div>
                  </div>
                ))}
              </div>

              <div>
                <div className="section-label">GPUs</div>
                <div className="space-y-1">
                  {gpus.map((g) => (
                    <div key={g.id} className="flex items-center gap-2 rounded border border-hairline bg-surface px-2 py-1.5">
                      <span className={cn("h-2 w-2 rounded-sm", g.state === "critical" ? "bg-crit" : g.state === "warn" ? "bg-warn" : g.jobId ? "bg-sodium" : "bg-[var(--cell-muted)]")} />
                      <span className="mono w-6 text-[10px] text-faint">g{g.index}</span>
                      <span className="mono w-14 text-[10px]">{g.tempC.toFixed(1)}°C</span>
                      <div className="h-1 flex-1 overflow-hidden rounded bg-hairline">
                        <div className="h-full bg-sodium" style={{ width: `${g.utilPct}%` }} />
                      </div>
                      <span className="mono w-8 text-right text-[10px] text-faint">{g.utilPct}%</span>
                      <span className="mono w-10 text-right text-[10px] text-faint">{g.powerW}W</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <InfoRow k="Firmware" v={`${node.firmware.driver} · NVSwitch ${node.firmware.nvswitch}`} warn={node.firmware.driver !== "550.90.07"} />
                <InfoRow k="BMC" v={node.firmware.bmc} />
                <InfoRow k="State since" v={fmtClock(node.stateSince)} />
                <InfoRow k="Owner" v={team ? `${team.name} · ${job?.name}` : "—"} />
              </div>

              {alerts.length > 0 && (
                <div>
                  <div className="section-label">Node alerts</div>
                  <div className="space-y-1.5">
                    {alerts.slice(0, 4).map((a) => (
                      <div key={a.id} className="rounded border border-hairline bg-surface px-3 py-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{a.title}</span>
                          <Chip tone={a.severity === "SEV1" ? "crit" : a.severity === "SEV2" ? "warn" : "info"}>{a.severity}</Chip>
                          {a.acked && <span className="text-[9px] text-faint">acked</span>}
                        </div>
                        <div className="mt-0.5 text-[10px] text-faint">{a.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "gpus" && (
            <div className="space-y-2">
              {gpus.map((g) => (
                <div key={g.id} className="rounded border border-hairline bg-surface p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="mono text-[11px]">{g.id}</span>
                      <span className={cn("chip", g.state === "critical" ? "chip-crit" : g.state === "warn" ? "chip-warn" : "chip-ok")}>{g.state}</span>
                      {g.jobId && <span className="text-[10px] text-faint">job: {g.jobId}</span>}
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        engine.resetGpu(g.id);
                        push({ kind: "info", title: `Reset ${g.id}`, body: g.eccDbe ? "Persistent DBE — escalate to RMA." : "Transient XID cleared." });
                      }}
                    >
                      <RotateCcw size={12} /> Reset
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-[10px]">
                    <Mini k="Temp" v={`${g.tempC.toFixed(1)}°C`} />
                    <Mini k="Mem" v={`${g.memTempC.toFixed(1)}°C`} />
                    <Mini k="Util" v={`${g.utilPct}%`} />
                    <Mini k="Power" v={`${g.powerW} W`} />
                    <Mini k="ECC SBE" v={String(g.eccSbe)} warn={g.eccSbe > 20} />
                    <Mini k="ECC DBE" v={String(g.eccDbe)} warn={g.eccDbe > 0} />
                    <Mini k="PCIe replay" v={String(g.pcieReplay)} warn={g.pcieReplay > 3} />
                    <Mini k="XID" v={g.xidLast ? `XID ${g.xidLast}` : "—"} warn={Boolean(g.xidLast)} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "sensors" && (
            <div className="space-y-2">
              {[
                { k: "Inlet temperature", v: `${node.inletC.toFixed(1)}°C`, note: "The leading indicator. Above 28°C is a facility problem." },
                { k: "Fan speed", v: `${node.fanRpm.toLocaleString()} RPM`, note: "Pinned at 13k+ means the fan is chasing a load it cannot cool." },
                { k: "Node power", v: `${node.powerKW.toFixed(2)} kW`, note: "GPUs + CPUs + NICs + overhead. Rack budget is 42 kW." },
                { k: "IB errors", v: String(node.ibErrors), note: "Link flaps and symbol errors on the rail." },
                { k: "BMC", v: node.firmware.bmc, note: `Out-of-band at ${node.bmcIp}. Redfish reachable.` },
              ].map((s) => (
                <div key={s.k} className="rounded border border-hairline bg-surface p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-medium">{s.k}</span>
                    <span className="mono text-[13px]">{s.v}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-faint">{s.note}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "events" && (
            <div className="space-y-2">
              {alerts.length === 0 && <EmptyState title="No node-specific alerts" body="Health checks are passing. Check the cluster fabric if collectives are slow." />}
              {alerts.map((a) => (
                <div key={a.id} className="rounded border border-hairline bg-surface p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium">{a.title}</span>
                    <Chip tone={a.severity === "SEV1" ? "crit" : a.severity === "SEV2" ? "warn" : "info"}>{a.severity}</Chip>
                    <span className="mono ml-auto text-[9px] text-faint">{fmtAgo(a.t, clock)}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-faint">{a.detail}</div>
                </div>
              ))}
              <div className="rounded border border-hairline bg-surface p-3 text-[10px] text-faint">
                Health checks run every 5 simulated minutes: GPU presence, XID scan, ECC counters, NVLink CRC, PCIe replay, IB link, mounts, fan, PSU.
              </div>
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-3 text-[11px]">
              <InfoRow k="Node created" v="2031-01-08 · racked in pod 3" />
              <InfoRow k="Last firmware change" v={`${node.firmware.driver} · 2031-02-11 by LATTICE`} />
              <InfoRow k="Last state change" v={`${STATE_LABEL[node.state]} · ${fmtClock(node.stateSince)}`} />
              <InfoRow k="Health checks" v="47 passed · 0 failed · 1 warning (thermal)" />
              <InfoRow k="RMAs" v="0" />
              <div className="rounded border border-hairline bg-surface p-3 text-[10px] text-faint">
                History is generated from the simulation. In a real fleet this is your CDM/graph source of truth.
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function ConfirmDrain({
  node,
  job,
  clock,
  onCancel,
  onConfirm,
}: {
  node: Node;
  job?: Job;
  clock: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const lost = job?.lastCheckpointAt ? Math.round((clock - job.lastCheckpointAt) / 60_000) : 0;
  const trapRef = useFocusTrap<HTMLDivElement>(true, onCancel);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Confirm drain">
      <div ref={trapRef} tabIndex={-1} className="w-[480px] max-w-full rounded-lg border border-hairline-strong bg-raised p-5 shadow-2xl outline-none">
        <div className="flex items-center gap-2">
          <AlertTriangle size={16} className="text-warn" />
          <h2 className="text-[15px] font-semibold">Drain {node.id}?</h2>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-muted">
          {job ? (
            <>
              This interrupts <span className="mono text-body">{job.name}</span> ({job.gpus} GPUs). Checkpoint age is{" "}
              <span className="mono text-body">{lost} min</span>. The job will requeue on healthy hardware; up to{" "}
              {Math.max(1, lost)} minutes of progress is lost.
            </>
          ) : (
            "No running job on this node. The node will leave rotation for repair."
          )}
        </p>
        <div className="mt-4 rounded border border-hairline bg-ink px-3 py-2 text-[10px] text-faint">
          Cordon stops new work. Drain evacuates. You&apos;re choosing drain.
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={onConfirm}>Drain node</button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded border border-hairline bg-surface px-3 py-2">
      <span className="text-[10px] uppercase tracking-wide text-faint">{k}</span>
      <span className={cn("mono max-w-[70%] text-right text-[10px]", warn ? "text-warn" : "text-body")}>{v}</span>
    </div>
  );
}

function Mini({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wide text-faint">{k}</div>
      <div className={cn("mono text-[11px]", warn ? "text-warn" : "text-body")}>{v}</div>
    </div>
  );
}

function Topology({ clusterId, onSelect }: { clusterId: ClusterId; onSelect: (id: string) => void }) {
  const state = useSimState();
  const byNode = new Map<string, Gpu[]>();
  for (const g of state.gpus) {
    const arr = byNode.get(g.nodeId);
    if (arr) arr.push(g);
    else byNode.set(g.nodeId, [g]);
  }
  const cluster = CLUSTERS.find((c) => c.id === clusterId) ?? CLUSTERS[0];
  const nodes = state.nodes.filter((n) => n.clusterId === clusterId);
  const links = state.links.filter((l) => l.clusterId === clusterId);
  const pods = Math.ceil(nodes.length / 8);
  const cellW = 26;
  const cellH = 22;
  const padX = 90;
  const padY = 46;

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-[12px] font-medium">{cluster.code} · topology</div>
          <div className="micro mt-0.5">8 rails · {pods} pods · {nodes.length} nodes</div>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-faint">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-sodium" /> allocated</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[var(--cell-muted)]" /> idle</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-crit" /> fault</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${padX + pods * cellW + 40} ${padY + 8 * cellH + 30}`}
          className="min-w-[640px]"
          role="img"
          aria-label={`${cluster.code} rail and pod topology`}
        >
          {Array.from({ length: 8 }).map((_, rail) => {
            const link = links.find((l) => l.rail === rail);
            return (
              <g key={rail}>
                <text x={8} y={padY + rail * cellH + 14} fill="var(--text-faint)" fontSize="9" fontFamily="var(--font-mono)">
                  rail {rail}
                </text>
                <line
                  x1={padX - 14}
                  x2={padX + pods * cellW}
                  y1={padY + rail * cellH + 10}
                  y2={padY + rail * cellH + 10}
                  stroke={link?.up === false ? "var(--crit)" : "var(--hairline-strong)"}
                  strokeWidth={1}
                  strokeDasharray={link?.up === false ? "4 3" : undefined}
                />
              </g>
            );
          })}
          {nodes.map((n, i) => {
            const pod = Math.floor(i / 8);
            const row = i % 8;
            const nodeGpus = byNode.get(n.id) ?? [];
            const fault = nodeGpus.some((g) => g.state === "critical" || g.state === "warn");
            const alloc = nodeGpus.some((g) => g.jobId);
            return (
              <g key={n.id} onClick={() => onSelect(n.id)} className="cursor-pointer">
                <rect
                  x={padX + pod * cellW}
                  y={padY + row * cellH + 4}
                  width={18}
                  height={12}
                  rx={1}
                  fill={fault ? "var(--crit)" : alloc ? "var(--sodium)" : "#2a3438"}
                  opacity={fault ? 0.9 : alloc ? 0.85 : 1}
                />
                <title>{`${n.id} · ${STATE_LABEL[n.state]} · inlet ${n.inletC}°C`}</title>
              </g>
            );
          })}
          {Array.from({ length: pods }).map((_, p) => (
            <text key={p} x={padX + p * cellW + 2} y={padY - 12} fill="var(--text-faint)" fontSize="8" fontFamily="var(--font-mono)">
              p{p}
            </text>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-[10px] text-faint">
        Each cell is a node. Click one to open it. A red rail line means the fabric link is down — that&apos;s why every
        node&apos;s GPU on that rail looks slow.
      </p>
    </Card>
  );
}
