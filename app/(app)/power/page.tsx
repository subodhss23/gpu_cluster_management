"use client";

import { useEffect, useMemo, useState } from "react";
import { Droplets, Fan, Gauge, Leaf, Thermometer, Zap } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, Panel } from "@/components/ui";
import { AreaChart, HeatGrid, Ring } from "@/components/charts";
import { useSim, useSimState, useToast } from "@/components/providers";
import { CLUSTERS, SITES } from "@/lib/data/world";
import type { ClusterId } from "@/lib/sim/types";
import { cn, fmtMoney } from "@/lib/utils";

export default function PowerPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const [capCluster, setCapCluster] = useState<ClusterId>("potomac-bullrun");
  const capTdp = CLUSTERS.find((c) => c.id === capCluster)?.tdpW ?? 700;
  const [cap, setCap] = useState(capTdp);

  useEffect(() => {
    setCap(CLUSTERS.find((c) => c.id === capCluster)?.tdpW ?? 700);
  }, [capCluster]);

  const siteStats = useMemo(
    () =>
      SITES.map((site) => {
        const clusters = state.clusters.filter((c) => c.siteId === site.id);
        const nodes = state.nodes.filter((n) => clusters.some((c) => c.id === n.clusterId));
        const itKW = nodes.reduce((a, n) => a + n.powerKW, 0);
        const facilityMW = (itKW * site.pue) / 1000;
        return { site, itKW, facilityMW, pct: (facilityMW / site.powerContractMW) * 100 };
      }),
    [state.nodes, state.clusters, state.version],
  );

  const powerSeries = state.history.slice(-120).map((h) => h.powerMW);
  const throttle = state.gpus.reduce<Record<string, number>>((acc, g) => {
    if (g.throttle) acc[g.throttle] = (acc[g.throttle] ?? 0) + 1;
    return acc;
  }, {});
  const hours = (state.clockMs - Date.UTC(2031, 2, 14, 0, 0, 0)) / 3_600_000;
  const energyMWh = (state.kpis.powerMW * hours);
  const powerCost = energyMWh * 1000 * 0.075;
  const carbon = siteStats.reduce((a, s) => a + (s.itKW / 1000) * hours * s.site.carbonIntensity, 0);

  const hotRacks = useMemo(() => {
    const map = new Map<string, { cluster: string; inlet: number[]; power: number }>();
    for (const n of state.nodes) {
      const entry = map.get(n.rackId) ?? { cluster: n.clusterId, inlet: [], power: 0 };
      entry.inlet.push(n.inletC);
      entry.power += n.powerKW;
      map.set(n.rackId, entry);
    }
    return [...map.entries()]
      .map(([id, v]) => ({ id, cluster: v.cluster, inlet: v.inlet.reduce((a, b) => a + b, 0) / v.inlet.length, power: v.power }))
      .sort((a, b) => b.inlet - a.inlet)
      .slice(0, 24);
  }, [state.nodes, state.version]);

  const doCap = () => {
    engine.setPowerCap(capCluster, cap);
    push({
      kind: "success",
      title: `Cap set: ${cap} W/GPU`,
      body: `${capCluster} will trade about ${Math.round(((capTdp - cap) / capTdp) * 18)}% throughput for thermal margin.`,
    });
  };

  return (
    <>
      <PageHeader
        title="Power & Cooling"
        description="The fleet is a thermal problem with a compute bill. Keep it inside the envelope without killing throughput."
        meta={<span className={cn("chip", state.kpis.powerMW > 4.2 ? "chip-warn" : "chip-ok")}>{state.kpis.powerMW.toFixed(2)} MW IT</span>}
        actions={<span className="mono text-[10px] text-faint">PUE {state.kpis.pue.toFixed(2)} · {state.sites.length} sites</span>}
      />

      <div className="mb-3 grid gap-3 md:grid-cols-3">
        {siteStats.map((s) => (
          <Card key={s.site.id} className="flex items-center gap-4 p-4">
            <Ring value={s.pct} size={78} color={s.pct > 95 ? "var(--crit)" : s.pct > 85 ? "var(--warn)" : "var(--sodium)"} sublabel="contract" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-semibold">{s.site.name}</span>
                <Chip tone={s.site.cooling === "liquid" ? "info" : "muted"}>{s.site.cooling}</Chip>
              </div>
              <div className="mt-1 text-[10px] text-faint">{s.site.region} · {s.site.city}</div>
              <div className="mono mt-2 text-[16px]">{s.facilityMW.toFixed(2)} <span className="text-[10px] text-faint">/ {s.site.powerContractMW} MW</span></div>
              <div className="mt-0.5 flex items-center gap-2 text-[10px] text-faint">
                <span>{s.itKW.toFixed(0)} kW IT</span>
                <span>·</span>
                <span>PUE {s.site.pue.toFixed(2)}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-8 max-[1100px]:col-span-12" title="Fleet power · 1 hour" meta="IT load, all sites">
          <AreaChart data={powerSeries} height={200} min={0} max={Math.max(2.2, ...powerSeries) * 1.08} ariaLabel="Fleet power draw" showAxis xStart="1h ago" xEnd="now" formatValue={(v) => `${v.toFixed(2)} MW`} />
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { l: "Energy today", v: `${energyMWh.toFixed(1)} MWh`, icon: Zap },
              { l: "Power cost", v: fmtMoney(powerCost), icon: Gauge },
              { l: "Carbon", v: `${carbon.toFixed(2)} tCO₂e`, icon: Leaf },
            ].map((s) => (
              <div key={s.l} className="rounded border border-hairline bg-surface p-2.5">
                <s.icon size={11} className="text-faint" />
                <div className="mono mt-1 text-[13px]">{s.v}</div>
                <div className="micro mt-0.5">{s.l}</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="col-4 max-[1100px]:col-span-12" title="Throttle breakdown" meta="Why the clocks are lower than they look">
          <div className="space-y-2">
            {[
              { k: "thermal", label: "Thermal", tone: "bg-crit" },
              { k: "sw-power", label: "SW power cap", tone: "bg-warn" },
              { k: "hw-slowdown", label: "HW slowdown", tone: "bg-crit" },
            ].map((t) => {
              const n = throttle[t.k] ?? 0;
              return (
                <div key={t.k}>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-muted">{t.label}</span>
                    <span className="mono text-faint">{n} GPUs</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded bg-hairline">
                    <div className={cn("h-full", t.tone)} style={{ width: `${Math.min(100, (n / 2240) * 100 * 8)}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="rounded border border-hairline bg-surface p-2 text-[10px] leading-relaxed text-faint">
              Throttle reasons are a bitmask in DCGM. Thermal at 88°C with a normal inlet is a fan or heatsink, not a workload.
            </div>
          </div>
        </Panel>

        <Panel className="col-7 max-[1100px]:col-span-12" title="Rack heatmap" meta="Inlet temperature · top 24 racks">
          <div className="flex flex-wrap gap-1.5">
            {hotRacks.map((r) => (
              <div key={r.id} className="w-[calc(12.5%-6px)] min-w-[64px] rounded border border-hairline bg-surface p-1.5" title={`${r.id} · inlet ${r.inlet.toFixed(1)}°C · ${r.power.toFixed(1)} kW`}>
                <div className="mono truncate text-[8px] text-faint">{r.id.replace("-r", " r")}</div>
                <div className="mono mt-0.5 text-[11px]" style={{ color: r.inlet > 28 ? "var(--crit)" : r.inlet > 25 ? "var(--warn)" : "var(--body)" }}>{r.inlet.toFixed(1)}°</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3 text-[9px] text-faint">
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-ok" /> &lt; 25°C</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-warn" /> 25–28°C</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 bg-crit" /> &gt; 28°C</span>
            <span className="ml-auto">Cold aisle target: 22°C ± 2</span>
          </div>
        </Panel>

        <Panel className="col-5 max-[1100px]:col-span-12" title="Liquid loop" meta="OCCOQUAN + SHANNON">
          <div className="space-y-3">
            {[
              { name: "OCCOQUAN", supply: 34.8, return: 43.1, flow: 92, leak: false },
              { name: "SHANNON", supply: 33.9, return: 41.7, flow: 88, leak: false },
            ].map((l) => (
              <div key={l.name} className="rounded border border-hairline bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] font-medium"><Droplets size={12} className="text-cool" /> {l.name}</span>
                  <Chip tone={l.leak ? "crit" : "ok"}>{l.leak ? "LEAK" : "NOMINAL"}</Chip>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                  <div><div className="text-faint">Supply</div><div className="mono">{l.supply}°C</div></div>
                  <div><div className="text-faint">Return</div><div className="mono">{l.return}°C</div></div>
                  <div><div className="text-faint">Flow</div><div className="mono">{l.flow}%</div></div>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded bg-hairline">
                  <div className="h-full bg-cool" style={{ width: `${l.flow}%`, animation: "pulse-soft 3s ease-in-out infinite" }} />
                </div>
                <div className="mt-2 flex items-center gap-1 text-[9px] text-faint"><Fan size={9} /> CDU nominal · leak sensors dry</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="col-12" title="Power cap" meta="Trade throughput for thermal margin, deliberately">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <label>
              <span className="label">Cluster</span>
              <select className="select" value={capCluster} onChange={(e) => setCapCluster(e.target.value as ClusterId)}>
                {CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => (
                  <option key={c.id} value={c.id}>{c.code} {state.powerCaps[c.id] ? `(capped ${state.powerCaps[c.id]}W)` : ""}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Cap: {cap} W/GPU (default {capTdp})</span>
              <input type="range" min={Math.round(capTdp * 0.5)} max={capTdp} step={25} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="w-full accent-[var(--sodium)]" />
            </label>
            <button className="btn btn-primary" onClick={doCap}><Thermometer size={13} /> Apply cap</button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { l: "Est. throughput loss", v: `${Math.round(((capTdp - cap) / capTdp) * 18)}%` },
              { l: "Est. power saving", v: `${Math.round(((capTdp - cap) / capTdp) * 22)}%` },
              { l: "Est. HBM drop", v: `${(((capTdp - cap) / capTdp) * 9).toFixed(1)}°C` },
            ].map((s) => (
              <div key={s.l} className="rounded border border-hairline bg-surface p-2.5">
                <div className="micro">{s.l}</div>
                <div className="mono mt-1 text-[14px]">{s.v}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
