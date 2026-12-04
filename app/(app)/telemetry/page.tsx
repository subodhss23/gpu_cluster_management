"use client";

import { useMemo, useState } from "react";
import { Activity, BookOpen, Plus, Search, Table2 } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, Panel } from "@/components/ui";
import { MultiLine, AreaChart } from "@/components/charts";
import { useSimState } from "@/components/providers";
import { METRICS, type MetricDef } from "@/lib/data/metrics";
import { CLUSTERS } from "@/lib/data/world";
import { cn } from "@/lib/utils";

const AGG = ["avg", "max", "min", "p95"] as const;
const WINDOWS = ["15m", "1h", "6h", "24h"] as const;

export default function TelemetryPage() {
  const state = useSimState();
  const [metricKey, setMetricKey] = useState("DCGM_FI_DEV_GPU_TEMP");
  const [agg, setAgg] = useState<(typeof AGG)[number]>("avg");
  const [window, setWindow] = useState<(typeof WINDOWS)[number]>("1h");
  const [clusterFilter, setClusterFilter] = useState<string>("all");
  const [groupBy, setGroupBy] = useState<"none" | "cluster">("cluster");
  const [showTable, setShowTable] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [saved, setSaved] = useState<string[]>(["Fleet health", "Hot nodes", "Fabric errors"]);
  const [error, setError] = useState<string | null>(null);

  const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];

  const series = useMemo(() => {
    const points = window === "15m" ? 30 : window === "1h" ? 60 : window === "6h" ? 90 : 120;
    const base = baseValue(metricKey, state);
    const amplitude = metricKey.includes("TEMP") ? 4 : metricKey.includes("UTIL") ? 6 : 0.15;
    const clusters = clusterFilter === "all" ? CLUSTERS.filter((c) => c.id !== "potomac-staging") : CLUSTERS.filter((c) => c.id === clusterFilter);
    if (groupBy === "cluster") {
      return clusters.map((c, ci) => {
        const offset = (ci - 1.5) * (metricKey.includes("TEMP") ? 2 : 3);
        return {
          name: c.code,
          color: ["var(--sodium)", "var(--cool)", "var(--info)", "var(--ok)", "var(--violet)"][ci % 5],
          values: Array.from({ length: points }, (_, i) => base + offset + Math.sin((i + ci * 7) / 5) * amplitude + Math.sin(i / 13) * amplitude * 0.3),
        };
      });
    }
    return [
      {
        name: metric.label,
        color: "var(--sodium)",
        values: Array.from({ length: points }, (_, i) => base + Math.sin(i / 5) * amplitude + Math.sin(i / 13) * amplitude * 0.3),
      },
    ];
  }, [metricKey, metric.label, window, clusterFilter, groupBy, state, state.version]);

  const all = series.flatMap((s) => s.values);
  const stats = useMemo(() => {
    const sorted = [...all].sort((a, b) => a - b);
    return {
      avg: all.reduce((a, b) => a + b, 0) / Math.max(1, all.length),
      max: sorted[sorted.length - 1] ?? 0,
      min: sorted[0] ?? 0,
      p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
    };
  }, [all]);

  const filteredCatalog = METRICS.filter((m) =>
    `${m.key} ${m.label} ${m.description}`.toLowerCase().includes(catalogSearch.toLowerCase()),
  );

  const applySaved = (name: string) => {
    if (name.startsWith("Fleet")) {
      setMetricKey("DCGM_FI_DEV_GPU_TEMP"); setAgg("avg"); setWindow("1h"); setGroupBy("cluster"); setClusterFilter("all");
    } else if (name.startsWith("Hot")) {
      setMetricKey("DCGM_FI_DEV_MEM_TEMP"); setAgg("max"); setWindow("15m"); setGroupBy("none"); setClusterFilter("all");
    } else if (name.startsWith("Fabric")) {
      setMetricKey("DCGM_FI_DEV_NVLINK_CRC_DATA_ERROR_TOTAL"); setAgg("max"); setWindow("1h"); setGroupBy("cluster"); setClusterFilter("all");
    }
  };

  const run = (m: string) => {
    if (!METRICS.some((x) => x.key === m)) {
      setError(`Unknown metric "${m}". Check the catalog.`);
      return;
    }
    setError(null);
    setMetricKey(m);
  };

  return (
    <>
      <PageHeader
        title="Telemetry"
        description="The metric catalog is the curriculum hiding in a tool. Query it, hover it, and learn what a bad value actually looks like."
        meta={<Chip tone="info">18 METRICS</Chip>}
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowTable((v) => !v)}>
              <Table2 size={13} /> {showTable ? "Hide data" : "Data table"}
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSaved((s) => [...new Set([`${metric.label} · ${agg}`, ...s])].slice(0, 6))}
            >
              <Plus size={13} /> Save view
            </button>
          </>
        }
      />

      <Card className="mb-3 p-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[240px] flex-1">
            <span className="label">Metric</span>
            <select className="select" value={metricKey} onChange={(e) => run(e.target.value)}>
              {METRICS.map((m) => <option key={m.key} value={m.key}>{m.key} — {m.label}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Agg</span>
            <select className="select w-[90px]" value={agg} onChange={(e) => setAgg(e.target.value as (typeof AGG)[number])}>
              {AGG.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Window</span>
            <select className="select w-[90px]" value={window} onChange={(e) => setWindow(e.target.value as (typeof WINDOWS)[number])}>
              {WINDOWS.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Cluster</span>
            <select className="select w-[150px]" value={clusterFilter} onChange={(e) => setClusterFilter(e.target.value)}>
              <option value="all">All clusters</option>
              {CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Group by</span>
            <select className="select w-[110px]" value={groupBy} onChange={(e) => setGroupBy(e.target.value as "none" | "cluster")}>
              <option value="none">none</option>
              <option value="cluster">cluster</option>
            </select>
          </label>
          <div className="ml-auto flex items-center gap-1.5">
            {saved.map((s) => (
              <button key={s} className="chip chip-muted" onClick={() => applySaved(s)}>{s}</button>
            ))}
          </div>
        </div>
        {error && <div className="mt-2 text-[11px] text-crit">{error}</div>}
        <div className="mt-2 flex items-center gap-2 text-[10px] text-faint">
          <Activity size={11} />
          <span className="mono">{metric.key}</span>
          <span>·</span>
          <span>{metric.unit} · warn {metric.warn} · crit {metric.crit}</span>
          <span className="ml-auto">querying {state.kpis.totalGpus} GPUs · {window}</span>
        </div>
      </Card>

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-9 max-[1100px]:col-span-12" title={metric.label} meta={`${agg} · last ${window} · grouped by ${groupBy}`}>
          {groupBy === "cluster" ? (
            <MultiLine series={series} height={260} ariaLabel={`${metric.label} by cluster`} showAxis xStart={`-${window}`} xEnd="now" formatValue={(v) => `${v.toFixed(1)} ${metric.unit}`} />
          ) : (
            <AreaChart data={series[0]?.values ?? []} height={260} ariaLabel={metric.label} showAxis xStart={`-${window}`} xEnd="now" formatValue={(v) => `${v.toFixed(1)} ${metric.unit}`} />
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            {series.map((s) => (
              <span key={s.name} className="flex items-center gap-1.5 text-[10px] text-muted">
                <span className="h-1.5 w-3" style={{ background: s.color }} /> {s.name}
              </span>
            ))}
          </div>
          {showTable && (
            <div className="mt-3 max-h-[220px] overflow-auto rounded border border-hairline">
              <table className="table">
                <thead><tr><th>#</th><th>value</th><th>unit</th></tr></thead>
                <tbody>
                  {all.slice(-24).map((v, i) => (
                    <tr key={i}><td className="num">{i + 1}</td><td className="num">{v.toFixed(2)}</td><td className="text-faint">{metric.unit}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="col-3 max-[1100px]:col-span-12 space-y-3">
          <Panel title="Stats" meta="computed from the visible series">
            <div className="space-y-2">
              {[
                { l: "avg", v: stats.avg },
                { l: "max", v: stats.max },
                { l: "min", v: stats.min },
                { l: "p95", v: stats.p95 },
              ].map((s) => (
                <div key={s.l} className="flex items-center justify-between">
                  <span className="micro">{s.l}</span>
                  <span className={cn("mono text-[12px]", s.v >= metric.crit && metric.crit > 0 ? "text-crit" : s.v >= metric.warn && metric.warn > 0 ? "text-warn" : "")}>
                    {s.v.toFixed(2)} {metric.unit}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="What bad looks like">
            <p className="text-[11px] leading-relaxed text-muted">{metric.badLooksLike}</p>
            <div className="mt-3 border-t border-hairline pt-2 text-[10px] leading-relaxed text-faint">{metric.description}</div>
          </Panel>
          <Card className="p-3">
            <div className="flex items-center gap-2 text-[10px] text-faint"><BookOpen size={12} /> Metric catalog below. Click a row to query it.</div>
          </Card>
        </div>

        <Panel
          className="col-12"
          title="Metric catalog"
          meta="DCGM field names, units, thresholds, and the failure they explain"
          actions={
            <div className="flex items-center gap-2 rounded border border-hairline bg-surface px-2">
              <Search size={12} className="text-faint" />
              <input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} placeholder="Filter metrics…" className="h-7 w-[180px] bg-transparent text-[11px] outline-none placeholder:text-faint" aria-label="Filter metrics" />
            </div>
          }
          bodyClassName="p-0"
        >
          <div className="max-h-[420px] overflow-auto">
            <table className="table">
              <thead>
                <tr><th>Metric</th><th>Domain</th><th className="text-right">Warn</th><th className="text-right">Crit</th><th>What it tells you</th></tr>
              </thead>
              <tbody>
                {filteredCatalog.map((m) => (
                  <tr key={m.key} className="cursor-pointer" onClick={() => run(m.key)}>
                    <td>
                      <div className="mono text-[10px]">{m.key}</div>
                      <div className="text-[10px] text-faint">{m.label}</div>
                    </td>
                    <td><span className="chip chip-muted">{m.domain}</span></td>
                    <td className="num text-warn">{m.warn || "—"}</td>
                    <td className="num text-crit">{m.crit || "—"}</td>
                    <td className="max-w-[420px] text-[10px] text-muted">{m.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}

function baseValue(key: string, state: ReturnType<typeof useSimState>): number {
  const gpus = state.gpus;
  const avg = (fn: (g: (typeof gpus)[number]) => number) => gpus.reduce((a, g) => a + fn(g), 0) / Math.max(1, gpus.length);
  if (key.includes("GPU_TEMP")) return avg((g) => g.tempC);
  if (key.includes("MEM_TEMP")) return avg((g) => g.memTempC);
  if (key.includes("POWER_USAGE")) return avg((g) => g.powerW);
  if (key.includes("GPU_UTIL")) return state.kpis.utilization;
  if (key.includes("FB_USED")) return avg((g) => g.memUsedPct);
  if (key.includes("SM_CLOCK")) return avg((g) => g.smClockMhz);
  if (key.includes("XID")) return state.gpus.filter((g) => g.xidLast).length;
  if (key.includes("ECC_SBE")) return avg((g) => g.eccSbe);
  if (key.includes("ECC_DBE")) return state.gpus.filter((g) => g.eccDbe > 0).length;
  if (key.includes("NVLINK")) return state.gpus.reduce((a, g) => a + g.nvlinkCrc, 0);
  if (key.includes("PCIE")) return state.gpus.reduce((a, g) => a + g.pcieReplay, 0);
  if (key.includes("ROW_REMAP_PENDING")) return state.gpus.filter((g) => g.rowRemapPending).length;
  if (key.includes("THROTTLE")) return state.gpus.filter((g) => g.throttle).length;
  if (key === "node_inlet_temp_c") return state.nodes.reduce((a, n) => a + n.inletC, 0) / state.nodes.length;
  if (key === "node_power_w") return (state.nodes.reduce((a, n) => a + n.powerKW, 0) / state.nodes.length) * 1000;
  if (key === "link_ber") return -13 + (state.links.some((l) => !l.up) ? 5 : 0);
  if (key === "cluster_queue_wait_p95_s") return state.kpis.queueP95Min * 60;
  if (key === "fleet_ettr") return state.kpis.ettr;
  return 0;
}
