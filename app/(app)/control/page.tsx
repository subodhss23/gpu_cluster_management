"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, CircleAlert, CircleCheck, Clock3, Cpu, Flame, Gauge, Radio, Server, Thermometer, Zap } from "lucide-react";
import { Card, Panel, EmptyState, Chip, Skeleton } from "@/components/ui";
import { AreaChart, HeatGrid, Sparkline, StackedArea, tempTone } from "@/components/charts";
import { PageHeader } from "@/components/shell";
import { severityTone, useSim, useSimState, useToast } from "@/components/providers";
import { cn, fmtAgo, fmtCountdown, fmtMoney, fmtNumber, fmtTime } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { CLUSTERS } from "@/lib/data/world";
import { ShiftBriefButton } from "@/components/shift-brief";
import { fleetRisks } from "@/lib/sim/risk";

const CLUSTER_COLORS: Record<string, string> = {
  "potomac-bullrun": "var(--sodium)",
  "potomac-occoquan": "var(--cool)",
  "tahoe-donner": "var(--info)",
  "tahoe-rubicon": "var(--ok)",
  "liffey-shannon": "var(--violet)",
  "potomac-staging": "var(--text-faint)",
};

export default function ControlPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const k = state.kpis;

  const fleetSpark = useMemo(() => state.history.slice(-32).map((h) => h.util), [state.history.length, state.version]);
  const powerSpark = useMemo(() => state.history.slice(-32).map((h) => h.powerMW), [state.history.length, state.version]);
  const queueSpark = useMemo(() => state.history.slice(-32).map((h) => h.queue), [state.history.length, state.version]);
  const ettrSpark = useMemo(() => state.history.slice(-32).map((h) => h.ettr * 100), [state.history.length, state.version]);
  const healthSpark = useMemo(() => state.history.slice(-32).map((h) => h.util > 90 ? 99 : 98), [state.history.length, state.version]);

  const alerts = [...state.alerts].sort((a, b) => {
    if (a.acked !== b.acked) return a.acked ? 1 : -1;
    const rank: Record<string, number> = { SEV1: 0, SEV2: 1, SEV3: 2, SEV4: 3 };
    return (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9) || b.t - a.t;
  });

  const gpusByNode = useMemo(() => {
    const map = new Map<string, typeof state.gpus>();
    for (const g of state.gpus) {
      const arr = map.get(g.nodeId);
      if (arr) arr.push(g);
      else map.set(g.nodeId, [g]);
    }
    return map;
  }, [state.gpus, state.version]);

  const risks = useMemo(() => fleetRisks(state.nodes, gpusByNode).slice(0, 5), [state.nodes, gpusByNode, state.version]);

  const freeing = useMemo(
    () =>
      state.jobs
        .filter((j) => j.state === "running" && j.startedAt)
        .map((j) => ({ ...j, remainingMin: Math.max(0, j.walltimeMin - (state.clockMs - (j.startedAt ?? 0)) / 60_000) }))
        .sort((a, b) => a.remainingMin - b.remainingMin)
        .slice(0, 7),
    [state.jobs, state.clockMs],
  );

  const fleetGpus = CLUSTERS.reduce((a, c) => a + c.gpuCount, 0);
  const stackSeries = CLUSTERS.map((c) => ({
    name: c.code,
    color: CLUSTER_COLORS[c.id],
    // share of the fleet, so the stack sums to fleet utilization
    values: (state.clusterHistory[c.id] ?? []).slice(-120).map((h) => h.util * (c.gpuCount / fleetGpus)),
  }));

  const ack = (id: string, title: string) => {
    engine.ackAlert(id);
    push({ kind: "success", title: "Acknowledged", body: title });
    track("alert_ack", { alertId: id });
  };

  return (
    <>
      <PageHeader
        title="Mission Control"
        description="The fleet, right now. If it's quiet, check the exporters."
        meta={<span className={state.shift ? "chip chip-sodium" : "chip chip-muted"}>{state.shift ? "SHIFT ACTIVE" : "FREEPLAY"}</span>}
        actions={
          <>
            <ShiftBriefButton />
            <Link href="/jobs" className="btn btn-secondary btn-sm">Open queue</Link>
            <Link href="/academy" className="btn btn-primary btn-sm">Start a shift <ArrowRight size={13} /></Link>
          </>
        }
      />

      {/* KPI rail */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          href="/fleet"
          label="Fleet health"
          value={k.healthPct.toFixed(1)}
          unit="%"
          tone={k.healthPct > 99 ? "ok" : "warn"}
          hint={`${fmtNumber(k.totalGpus - k.allocatableGpus)} GPUs out of rotation`}
          chart={<Sparkline data={healthSpark} color="var(--ok)" ariaLabel="Health trend" />}
        />
        <Kpi
          href="/capacity"
          label="Allocatable GPUs"
          value={fmtNumber(k.allocatableGpus)}
          unit={`of ${fmtNumber(k.totalGpus)}`}
          hint={`${fmtNumber(k.freeGpus)} free right now`}
          chart={<Sparkline data={fleetSpark} color="var(--sodium)" ariaLabel="Utilization trend" />}
        />
        <Kpi
          href="/jobs"
          label="Running jobs"
          value={fmtNumber(k.runningJobs)}
          unit="jobs"
          hint={`${k.pendingJobs} pending · p95 ${k.queueP95Min}m`}
          chart={<Sparkline data={queueSpark} color="var(--info)" ariaLabel="Queue trend" />}
        />
        <Kpi
          href="/telemetry"
          label="ETTR · 24h"
          value={k.ettr.toFixed(3)}
          tone={k.ettr >= 0.88 ? "ok" : "warn"}
          hint="target 0.900 · productive time"
          chart={<Sparkline data={ettrSpark} color="var(--cool)" ariaLabel="ETTR trend" />}
        />
        <Kpi
          href="/incidents"
          label="Open incidents"
          value={String(k.openIncidents)}
          tone={k.openIncidents ? "crit" : "ok"}
          hint={k.openIncidents ? "oldest is awaiting owner" : "all clear"}
          chart={<span className={cn("chip", k.openIncidents ? "chip-warn" : "chip-ok")}>{k.openIncidents ? "ACTION" : "CLEAR"}</span>}
        />
        <Kpi
          href="/power"
          label="IT power"
          value={k.powerMW.toFixed(2)}
          unit="MW"
          hint={`PUE ${k.pue.toFixed(2)} · ${state.sites.length} sites`}
          chart={<Sparkline data={powerSpark} color="var(--sodium)" ariaLabel="Power trend" />}
        />
        <Kpi
          href="/teams"
          label="Cost today"
          value={fmtMoney(k.costToday)}
          hint="GPU-hours + power, internal rate"
          chart={<span className="mono text-[10px] text-faint">${(k.costToday / Math.max(1, k.runningJobs)).toFixed(0)}/job</span>}
        />
        <Kpi
          href="/capacity"
          label="Utilization"
          value={k.utilization.toFixed(1)}
          unit="%"
          hint={`${k.pendingJobs} jobs waiting on resources`}
          chart={<Sparkline data={fleetSpark} color="var(--ok)" ariaLabel="Utilization trend" />}
        />
      </div>

      {/* pulse + attention */}
      <div className="mt-3 grid grid-cols-12 gap-3">
        <Panel
          className="col-8 max-[1100px]:col-span-12"
          title="Fleet pulse"
          meta="Utilization by cluster · last 2 hours · 1s cadence"
          actions={<span className="hidden items-center gap-1.5 text-[10px] text-faint sm:flex"><span className="dot dot-ok live-dot" /> LIVE</span>}
        >
          <StackedArea
            series={stackSeries}
            height={196}
            max={100}
            ariaLabel="Stacked utilization by cluster"
            showAxis
            xStart="2h ago"
            xEnd="now"
            formatValue={(v) => `${v.toFixed(1)}%`}
          />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {CLUSTERS.map((c) => (
              <span key={c.id} className="flex items-center gap-1.5 text-[10px] text-muted">
                <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: CLUSTER_COLORS[c.id] }} />
                {c.code}
              </span>
            ))}
            <span className="ml-auto mono text-[10px] text-faint">{state.clockMs ? fmtTime(state.clockMs) : ""} UTC</span>
          </div>
        </Panel>

        <Panel
          className="col-4 max-[1100px]:col-span-12"
          title={
            <span className="flex items-center gap-2">
              Needs attention
              <span className="chip chip-crit">{alerts.filter((a) => !a.acked).length}</span>
            </span>
          }
          meta="Grouped by failure domain"
          actions={<Link href="/incidents" className="text-[10px] text-sodium hover:underline">All incidents</Link>}
          bodyClassName="p-0"
        >
          {alerts.length === 0 ? (
            <EmptyState
              title="No active alerts"
              body="Either you're good, or the exporters are lying. Check Telemetry."
              action={<Link href="/telemetry" className="btn btn-secondary btn-sm">Open telemetry</Link>}
            />
          ) : (
            <div className="max-h-[286px] overflow-y-auto">
              {alerts.slice(0, 7).map((a) => (
                <div key={a.id} className="flex items-start gap-3 border-b border-hairline px-4 py-2.5 last:border-0">
                  <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", a.severity === "SEV1" ? "bg-crit" : a.severity === "SEV2" ? "bg-warn" : "bg-info")} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <Link href={a.incidentId ? `/incidents/${a.incidentId}` : "/incidents"} className="truncate text-[12px] font-medium hover:underline">{a.title}</Link>
                      <Chip tone={severityTone(a.severity)}>{a.severity}</Chip>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-faint">
                      <span className="mono truncate">{a.entityId}</span>
                      <span>·</span>
                      <span>{a.signal}</span>
                      <span>·</span>
                      <span>{fmtAgo(a.t, state.clockMs)}</span>
                    </div>
                  </div>
                  {a.acked ? (
                    <span className="mt-0.5 flex items-center gap-1 text-[10px] text-faint"><CircleCheck size={11} className="text-ok" /> acked</span>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => ack(a.id, a.title)}>Ack</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* risk radar */}
      <Panel
        className="col-12 mt-3"
        title="Risk radar"
        meta="Failure likelihood over the next 24h · a heuristic, not a prophecy"
        actions={<Link href="/fleet?risk=1" className="text-[10px] text-sodium hover:underline">Inspect at-risk nodes</Link>}
      >
        {risks.length === 0 ? (
          <EmptyState
            title="Nothing on the radar"
            body="That is not the same as nothing being wrong. Telemetry is quiet; keep watching."
          />
        ) : (
          <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-5">
            {risks.map((r) => {
              const tone = r.level === "critical" ? "crit" : r.level === "elevated" ? "warn" : "info";
              return (
                <Link
                  key={r.nodeId}
                  href={`/fleet?node=${encodeURIComponent(r.nodeId)}`}
                  className="rounded border border-hairline bg-surface p-2.5 transition-colors hover:border-hairline-strong hover:bg-raised"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono truncate text-[10px] text-body">{r.nodeId}</span>
                    <span className={`chip chip-${tone} h-[16px] px-1 text-[8px]`}>{r.level.toUpperCase()}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="mono text-[18px]">{r.score}</span>
                    <span className="text-[9px] text-faint">/ 100 risk</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded bg-hairline">
                    <div className={r.level === "critical" ? "h-full bg-crit" : r.level === "elevated" ? "h-full bg-warn" : "h-full bg-info"} style={{ width: `${r.score}%` }} />
                  </div>
                  <div className="mt-1.5 min-h-[26px] text-[9px] leading-relaxed text-faint">{r.reasons.join(" · ")}</div>
                  <div className="mt-1 text-[9px] text-muted">→ {r.action}</div>
                </Link>
              );
            })}
          </div>
        )}
      </Panel>

      {/* cluster cards */}
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {CLUSTERS.map((c) => {
          const gpus = state.gpus.filter((g) => g.clusterId === c.id);
          const free = gpus.filter((g) => !g.jobId).length;
          const hottest = gpus.reduce((m, g) => (g.tempC > m.tempC ? g : m), gpus[0]);
          const running = state.jobs.filter((j) => j.clusterId === c.id && j.state === "running").length;
          const util = Math.round((gpus.filter((g) => g.jobId).length / gpus.length) * 100);
          const sample = gpus.filter((_, i) => i % Math.max(1, Math.floor(gpus.length / 64)) === 0).slice(0, 64);
          return (
            <Link key={c.id} href={`/fleet?cluster=${c.id}`} className="card p-3 transition-colors hover:border-hairline-strong hover:bg-raised">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[12px] font-semibold tracking-tight">{c.code}</div>
                  <div className="micro mt-0.5">{c.siteId.toUpperCase()} · {c.hardware}</div>
                </div>
                <span className={cn("mono text-[14px]", util > 95 ? "text-warn" : "text-body")}>{util}%</span>
              </div>
              <div className="mt-2">
                <HeatGrid
                  cells={sample.map((g) => ({ value: g.tempC, title: `${g.id} · ${g.tempC}°C · ${g.utilPct}%`, tone: tempTone(g.tempC) }))}
                  columns={16}
                  cellSize={6}
                  gap={2}
                  labels={{ title: `${c.code} GPU temperature` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-faint">
                <span>{free} free · {running} jobs</span>
                <span className="mono">{hottest ? `${hottest.tempC}°C` : "—"}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* freeing + feed */}
      <div className="mt-3 grid grid-cols-12 gap-3">
        <Panel className="col-5 max-[1100px]:col-span-12" title="Freeing soon" meta="Jobs ending within the next 30 minutes" actions={<Link href="/jobs" className="text-[10px] text-sodium hover:underline">Queue</Link>} bodyClassName="p-0">
          <div className="max-h-[300px] overflow-y-auto">
            {freeing.length === 0 && <EmptyState title="Nothing frees in the next 30 minutes" body="The queue is about to have opinions." />}
            {freeing.map((j) => (
              <Link key={j.id} href={`/jobs`} className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 last:border-0 hover:bg-raised">
                <Clock3 size={13} className="shrink-0 text-faint" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-medium">{j.name}</div>
                  <div className="mt-0.5 text-[10px] text-faint">{j.teamId.toUpperCase()} · {j.gpus} GPUs · {j.clusterId.split("-")[1]}</div>
                </div>
                <span className="mono shrink-0 text-[11px] text-sodium">{fmtCountdown(j.remainingMin * 60_000)}</span>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel className="col-7 max-[1100px]:col-span-12" title="Job feed" meta="Scheduler events · terminal view" actions={<Link href="/jobs" className="text-[10px] text-sodium hover:underline">All jobs</Link>} bodyClassName="p-0">
          <div className="mono max-h-[300px] overflow-y-auto p-3 text-[10.5px] leading-[1.7]" aria-label="Job event feed">
            {state.events.slice(0, 24).map((e) => (
              <div key={e.id} className="flex gap-2 border-b border-[rgba(36,44,47,0.5)] py-1 last:border-0">
                <span className="shrink-0 text-faint">{fmtTime(e.t)}</span>
                <span className={cn("shrink-0", e.severity === "crit" ? "text-crit" : e.severity === "warn" ? "text-warn" : "text-faint")}>
                  {e.type}
                </span>
                <span className="truncate text-muted">{e.message}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* footer hint */}
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded border border-dashed border-hairline px-4 py-3 text-[11px] text-faint">
        <Radio size={13} className="text-sodium" />
        <span>
          Tip: <span className="text-muted">⌘K</span> opens the command palette. Try <span className="mono text-muted">drain bullrun-n041</span> — then watch the queue react.
        </span>
        <Link href="/academy/t0-badge-in" className="ml-auto text-sodium hover:underline">Start with Badge In →</Link>
      </div>
    </>
  );
}

function Kpi({
  label,
  value,
  unit,
  tone,
  hint,
  chart,
  href,
}: {
  label: string;
  value: string;
  unit?: string;
  tone?: "ok" | "warn" | "crit" | "sodium" | "cool";
  hint?: string;
  chart?: React.ReactNode;
  href?: string;
}) {
  const card = (
    <Card className="h-full p-3.5 transition-colors hover:border-hairline-strong hover:bg-raised">
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        <span className="opacity-90">{chart}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={cn("stat-value", tone)}>{value}</span>
        {unit && <span className="text-[10px] text-faint">{unit}</span>}
      </div>
      <div className="mt-1 h-4 truncate text-[10px] text-faint">{hint}</div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--sodium)]" aria-label={`${label}: ${value}${unit ? ` ${unit}` : ""}`}>
      {card}
    </Link>
  ) : (
    card
  );
}
