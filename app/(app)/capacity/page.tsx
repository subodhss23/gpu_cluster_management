"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Gauge, Lock, Plus, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, Panel, ProgressBar } from "@/components/ui";
import { MultiLine } from "@/components/charts";
import { useSim, useSimState, useToast } from "@/components/providers";
import { CLUSTERS, TEAMS } from "@/lib/data/world";
import type { ClusterId } from "@/lib/sim/types";
import { cn, fmtCountdown, fmtNumber } from "@/lib/utils";

export default function CapacityPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const [clusterId, setClusterId] = useState<ClusterId>("potomac-bullrun");
  const [wantGpus, setWantGpus] = useState(128);
  const [reservations, setReservations] = useState<{ id: number; cluster: ClusterId; gpus: number; hours: number }[]>([]);

  const byCluster = useMemo(
    () =>
      CLUSTERS.map((c) => {
        const nodes = state.nodes.filter((n) => n.clusterId === c.id);
        const idle = nodes.filter((n) => n.state === "idle").length;
        const repair = nodes.filter((n) => n.state === "repair" || n.state === "offline").length;
        const pending = state.jobs.filter((j) => j.clusterId === c.id && j.state === "pending");
        const running = state.jobs.filter((j) => j.clusterId === c.id && j.state === "running");
        let run = 0;
        let longest = 0;
        for (const n of nodes) {
          if (n.state === "idle") {
            run++;
            longest = Math.max(longest, run);
          } else run = 0;
        }
        return { cluster: c, idleNodes: idle, repair, freeGpus: idle * 8, largestBlock: longest * 8, pending, running };
      }),
    [state.nodes, state.jobs, state.version],
  );

  const totalFree = byCluster.reduce((a, c) => a + c.freeGpus, 0);
  const totalPending = state.jobs.filter((j) => j.state === "pending").reduce((a, j) => a + j.gpus, 0);
  const quota = TEAMS.filter((t) => t.id !== "lattice").reduce((a, t) => a + t.quotaGpus, 0);

  const freeing = state.jobs
    .filter((j) => j.state === "running" && j.startedAt && j.walltimeMin - (state.clockMs - j.startedAt) / 60_000 <= 60)
    .sort((a, b) => a.walltimeMin - (state.clockMs - (a.startedAt ?? 0)) / 60_000 - (b.walltimeMin - (state.clockMs - (b.startedAt ?? 0)) / 60_000))
    .slice(0, 8);

  const selected = byCluster.find((c) => c.cluster.id === clusterId);
  const neededNodes = Math.ceil(wantGpus / 8);
  const freeNodes = selected?.idleNodes ?? 0;
  const ahead = (selected?.pending ?? []).filter((j) => j.priority >= 500).reduce((a, j) => a + Math.ceil(j.gpus / 8), 0);
  const waitMin = freeNodes >= neededNodes ? 0 : Math.max(5, (neededNodes - freeNodes + ahead) * 7);
  const victims = (selected?.running ?? []).filter((j) => j.preemptible && j.gpus >= wantGpus).length;

  const forecast = useMemo(() => {
    const base = 2140;
    return {
      days: ["now", "+1d", "+2d", "+3d", "+4d", "+5d", "+6d"],
      physical: Array(7).fill(2240),
      committed: Array(7).fill(quota),
      demand: Array.from({ length: 7 }, (_, i) => Math.round(base + i * 26 + Math.sin(i) * 40)),
    };
  }, [quota, state.version]);

  const addReservation = () => {
    setReservations((r) => [...r, { id: Date.now(), cluster: clusterId, gpus: wantGpus, hours: 2 }]);
    push({ kind: "success", title: "Reservation created", body: `${wantGpus} GPUs on ${clusterId} for 2 hours. The scheduler will hold them.` });
  };

  return (
    <>
      <PageHeader
        title="Capacity"
        description="The only question leadership asks: do we have room, and when do we not? Committed quota is 2,496 across 2,240 physical GPUs. That is on purpose."
        meta={<span className="chip chip-warn">1.11× OVERSUBSCRIBED</span>}
        actions={<Link href="/jobs" className="btn btn-secondary btn-sm">Open the queue</Link>}
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Free now", v: fmtNumber(totalFree), s: `${Math.floor(totalFree / 8)} nodes idle` },
          { l: "Pending demand", v: fmtNumber(totalPending), s: "GPUs waiting" },
          { l: "Committed quota", v: fmtNumber(quota), s: "across 6 teams" },
          { l: "Largest contiguous", v: fmtNumber(Math.max(...byCluster.map((c) => c.largestBlock))), s: "GPUs idle in a row" },
        ].map((k) => (
          <Card key={k.l} className="p-3">
            <div className="stat-label">{k.l}</div>
            <div className="mono mt-1 text-[20px]">{k.v}</div>
            <div className="mt-0.5 text-[10px] text-faint">{k.s}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-8 max-[1100px]:col-span-12" title="Supply vs demand" meta="7-day view · physical capacity is a wall, quota is a promise" actions={<span className="flex items-center gap-2 text-[10px] text-faint"><TrendingUp size={11} /> forecast</span>}>
          <MultiLine
            height={220}
            ariaLabel="Capacity forecast"
            series={[
              { name: "Physical", color: "var(--ok)", values: forecast.physical },
              { name: "Committed", color: "var(--sodium)", values: forecast.committed },
              { name: "Demand", color: "var(--info)", values: forecast.demand },
            ]}
            min={1800}
            max={2600}
            showAxis
            xStart="now"
            xEnd="+6d"
            formatValue={(v) => `${Math.round(v)}`}
          />
          <div className="mt-3 flex flex-wrap gap-4 text-[10px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-3 bg-ok" /> Physical 2,240</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-3 bg-sodium" /> Committed 2,496</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-3 bg-info" /> Demand forecast</span>
            <span className="ml-auto text-faint">Demand is a model, not a promise.</span>
          </div>
        </Panel>

        <Panel className="col-4 max-[1100px]:col-span-12" title="Headroom" meta="Free GPUs by cluster">
          <div className="space-y-3">
            {byCluster.map((c) => (
              <div key={c.cluster.id}>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted">{c.cluster.code}</span>
                  <span className="mono text-faint">{c.freeGpus} free · {c.idleNodes} nodes</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-hairline">
                  <div className="h-full bg-sodium" style={{ width: `${(c.freeGpus / c.cluster.gpuCount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded border border-hairline bg-surface p-3 text-[10px] leading-relaxed text-faint">
            A 256-GPU gang job needs 32 contiguous idle nodes. Free GPUs are not the same as free GPUs in one place.
          </div>
        </Panel>

        <Panel className="col-5 max-[1100px]:col-span-12" title="Freeing soon" meta="60-minute horizon" bodyClassName="p-0">
          <div className="max-h-[280px] overflow-y-auto">
            {freeing.length === 0 && <EmptyState title="Nothing frees in the next hour" body="The queue is about to have opinions." />}
            {freeing.map((j) => {
              const remaining = Math.max(0, j.walltimeMin - (state.clockMs - (j.startedAt ?? 0)) / 60_000);
              return (
                <div key={j.id} className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 last:border-0">
                  <CalendarClock size={12} className="text-faint" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px]">{j.name}</div>
                    <div className="text-[9px] text-faint">{j.clusterId.split("-")[1]} · {j.gpus} GPUs · {j.teamId}</div>
                  </div>
                  <span className="mono text-[10px] text-sodium">{fmtCountdown(remaining * 60_000)}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="col-7 max-[1100px]:col-span-12" title="Fragmentation" meta="Idle vs allocated blocks, by cluster">
          <div className="space-y-3">
            {byCluster.map((c) => {
              const cells = Array.from({ length: c.cluster.nodeCount }, (_, i) => {
                const node = state.nodes.filter((n) => n.clusterId === c.cluster.id)[i];
                return node?.state === "idle" ? "free" : node?.state === "repair" || node?.state === "offline" ? "bad" : "used";
              });
              return (
                <div key={c.cluster.id}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted">{c.cluster.code}</span>
                    <span className="mono text-[9px] text-faint">{c.freeGpus} GPUs free</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-[2px]">
                    {cells.map((cell, i) => (
                      <span
                        key={i}
                        title={`${c.cluster.id} node ${i + 1}: ${cell}`}
                        className={cn("h-2.5 w-2.5 rounded-[1px]", cell === "free" ? "bg-sodium" : cell === "bad" ? "bg-crit" : "bg-[var(--cell-muted)]")}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-3 text-[9px] text-faint">
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-sodium" /> free</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-[var(--cell-muted)]" /> allocated</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-crit" /> out of rotation</span>
          </div>
        </Panel>

        <Panel className="col-4 max-[1100px]:col-span-12" title="Quota burn" meta="Used vs promised">
          <div className="space-y-3">
            {TEAMS.filter((t) => t.id !== "lattice").map((t) => {
              const used = state.jobs.filter((j) => j.teamId === t.id && j.state === "running").reduce((a, j) => a + j.gpus, 0);
              const pct = Math.round((used / t.quotaGpus) * 100);
              return (
                <div key={t.id}>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-muted">{t.name}</span>
                    <span className={cn("mono", pct > 100 ? "text-crit" : "text-faint")}>{used} / {t.quotaGpus}</span>
                  </div>
                  <ProgressBar value={Math.min(100, pct)} tone={pct > 100 ? "crit" : pct > 85 ? "sodium" : "ok"} className="mt-1" />
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="col-8 max-[1100px]:col-span-12" title="What-if estimate" meta="A quick estimate from idle nodes and priority demand — not a guarantee">
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              <span className="label">Cluster</span>
              <select className="select" value={clusterId} onChange={(e) => setClusterId(e.target.value as ClusterId)}>
                {CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
              </select>
            </label>
            <label>
              <span className="label">GPUs needed</span>
              <select className="select" value={wantGpus} onChange={(e) => setWantGpus(Number(e.target.value))}>
                {[8, 16, 32, 64, 128, 256, 512].map((g) => <option key={g} value={g}>{g} GPUs</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button className="btn btn-primary w-full" onClick={addReservation}><Plus size={13} /> Reserve 2h</button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded border border-hairline bg-surface p-2.5">
              <div className="micro">Estimated start</div>
              <div className="mono mt-1 text-[16px]">{waitMin === 0 ? "now" : `~${waitMin} min`}</div>
            </div>
            <div className="rounded border border-hairline bg-surface p-2.5">
              <div className="micro">Nodes short</div>
              <div className={cn("mono mt-1 text-[16px]", freeNodes >= neededNodes ? "text-ok" : "text-warn")}>{Math.max(0, neededNodes - freeNodes)}</div>
            </div>
            <div className="rounded border border-hairline bg-surface p-2.5">
              <div className="micro">Preemptible victims</div>
              <div className="mono mt-1 text-[16px]">{victims}</div>
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-faint">
            {freeNodes >= neededNodes
              ? "There is room right now. The scheduler will place it on idle nodes, preferring one pod."
              : `You need ${neededNodes} nodes, ${freeNodes} are idle, and ${ahead} nodes of higher-priority demand are ahead of you. That estimate will move as jobs checkpoint and finish.`}
          </p>

          {reservations.length > 0 && (
            <div className="mt-3 space-y-1.5 border-t border-hairline pt-3">
              <div className="micro">Reservations</div>
              {reservations.map((r) => (
                <div key={r.id} className="flex items-center gap-2 text-[10px]">
                  <Lock size={10} className="text-sodium" />
                  <span className="mono">{r.gpus} GPUs · {r.cluster.split("-")[1]} · {r.hours}h</span>
                  <button className="ml-auto text-faint hover:text-crit" onClick={() => setReservations((x) => x.filter((y) => y.id !== r.id))}>cancel</button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
