"use client";

import { useMemo, useState } from "react";
import { Activity, Cable, CircleAlert, Network, Radio, Waves } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { CLUSTERS } from "@/lib/data/world";
import type { ClusterId } from "@/lib/sim/types";
import { cn } from "@/lib/utils";

export default function FabricPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const [clusterId, setClusterId] = useState<ClusterId>("potomac-bullrun");
  const [linkId, setLinkId] = useState<string | null>(null);

  const cluster = CLUSTERS.find((c) => c.id === clusterId) ?? CLUSTERS[0];
  const links = state.links.filter((l) => l.clusterId === clusterId);
  const nodes = state.nodes.filter((n) => n.clusterId === clusterId);
  const selected = links.find((l) => l.id === linkId) ?? links[0];

  const down = links.filter((l) => !l.up).length;
  const flaps = links.reduce((a, l) => a + l.flaps, 0);
  const worst = links.reduce((m, l) => Math.max(m, l.ber), -16);
  const jobs = state.jobs.filter((j) => j.state === "running" && j.clusterId === clusterId);
  const nccl = useMemo(
    () =>
      jobs.slice(0, 8).map((j) => {
        const expected = 320;
        const penalty = links.some((l) => !l.up) ? 0.72 : 1;
        const observed = Math.round(expected * Math.min(1, j.mfu / 0.46) * penalty);
        return { job: j, expected, observed, eff: Math.round((observed / expected) * 100) };
      }),
    [jobs, links, state.version],
  );

  return (
    <>
      <PageHeader
        title="Fabric"
        description="When everything is slow and nothing is broken, look at the network. Eight rails, one bad leaf, and every GPU with the same index pays for it."
        meta={<span className={cn("chip", down ? "chip-crit" : worst > -12.5 ? "chip-warn" : "chip-ok")}>{down ? `${down} LINKS DOWN` : worst > -12.5 ? "FABRIC DEGRADED" : "FABRIC HEALTHY"}</span>}
        actions={<span className="mono text-[10px] text-faint">NDR 400G · rail-optimized</span>}
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => (
          <button key={c.id} onClick={() => { setClusterId(c.id); setLinkId(null); }} className={cn("chip", clusterId === c.id ? "chip-sodium" : "chip-muted")}>
            {c.code}
          </button>
        ))}
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Links up", v: `${links.length - down}/${links.length}`, s: "spine + rail", icon: Network },
          { l: "Worst BER", v: worst.toFixed(1), s: "healthy is -13 or lower", icon: Waves },
          { l: "Flaps · session", v: String(flaps), s: "one is a warning", icon: Activity },
          { l: "NCCL efficiency", v: `${nccl.length ? Math.round(nccl.reduce((a, n) => a + n.eff, 0) / nccl.length) : 100}%`, s: "observed / expected busbw", icon: Cable },
        ].map((k) => (
          <Card key={k.l} className="p-3">
            <div className="flex items-center justify-between">
              <span className="stat-label">{k.l}</span>
              <k.icon size={13} className="text-faint" />
            </div>
            <div className={cn("mono mt-1 text-[20px]", k.l === "Worst BER" && worst > -10 ? "text-crit" : "")}>{k.v}</div>
            <div className="mt-0.5 text-[10px] text-faint">{k.s}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-8 max-[1100px]:col-span-12" title={`${cluster.code} / FABRIC TOPOLOGY`} meta="Spine → leaf → rail. Click a link for counters.">
          <FabricTopology clusterId={clusterId} onSelect={setLinkId} selected={selected?.id} />
          <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-faint">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-ok" /> up</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-warn" /> degraded</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-crit" /> down</span>
            <span className="ml-auto">8 rails · {nodes.length} nodes</span>
          </div>
        </Panel>

        <Panel className="col-4 max-[1100px]:col-span-12" title="Link detail" meta={selected ? selected.id : "select a link"} bodyClassName="p-3">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className={cn("dot", selected.up ? "dot-ok" : "dot-crit")} />
                <span className="mono text-[11px]">{selected.kind}</span>
                <Chip tone={selected.up ? "ok" : "crit"}>{selected.up ? "UP" : "DOWN"}</Chip>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { k: "BER", v: selected.ber.toFixed(1) },
                  { k: "CRC", v: String(selected.crcDelta) },
                  { k: "Flaps", v: String(selected.flaps) },
                  { k: "Nodes", v: String(selected.nodeIds.length) },
                ].map((s) => (
                  <div key={s.k} className="rounded border border-hairline bg-surface p-2">
                    <div className="micro">{s.k}</div>
                    <div className="mono mt-0.5 text-[12px]">{s.v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded border border-hairline bg-surface p-2 text-[10px] leading-relaxed text-faint">
                A link failure affects every node on the rail. Check the affected jobs before you drain anything.
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    push({ kind: "info", title: "Maintenance window requested", body: `${selected.id} flagged for the next fabric window.` });
                  }}
                >
                  Schedule maintenance
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    const alert = state.alerts.find((a) => a.entityId === selected.id);
                    if (alert) engine.ackAlert(alert.id);
                    push({ kind: "success", title: alert ? "Fabric alert acknowledged" : "No alert on this link" });
                  }}
                >
                  Ack alert
                </button>
              </div>
            </div>
          ) : (
            <EmptyState title="Select a link" body="Click any rail or spine in the topology." />
          )}
        </Panel>

        <Panel className="col-12" title="Rail heatmap" meta="BER by rail and pod · the one-bad-leaf pattern, in one glance">
          <div className="space-y-1.5">
            {Array.from({ length: 8 }).map((_, rail) => {
              const link = links.find((l) => l.rail === rail);
              const pods = Math.ceil(nodes.length / 8);
              return (
                <div key={rail} className="flex items-center gap-2">
                  <span className="mono w-12 text-[9px] text-faint">rail {rail}</span>
                  <div className="flex flex-1 gap-[2px]">
                    {Array.from({ length: pods }).map((_, p) => {
                      const downHere = link ? !link.up : false;
                      const ber = downHere ? -7 : (link?.ber ?? -13.4) + Math.sin(rail * 2.1 + p * 1.3) * 0.6;
                      return (
                        <span
                          key={p}
                          title={`rail ${rail} · pod ${p} · BER ${ber.toFixed(1)}`}
                          className={cn("h-3 flex-1 rounded-[1px]", ber > -10 ? "bg-crit" : ber > -12.2 ? "bg-warn" : "bg-[var(--cell-rail)]")}
                        />
                      );
                    })}
                  </div>
                  <span className={cn("mono w-12 text-right text-[9px]", link?.up ? (link.ber > -12.5 ? "text-warn" : "text-faint") : "text-crit")}>{link ? link.ber.toFixed(1) : "—"}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="col-7 max-[1100px]:col-span-12" title="NCCL benchmarks" meta="Expected vs observed all-reduce busbw" bodyClassName="p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Job</th>
                <th className="text-right">GPUs</th>
                <th className="text-right">Expected</th>
                <th className="text-right">Observed</th>
                <th className="text-right">Eff.</th>
              </tr>
            </thead>
            <tbody>
              {nccl.map((n) => (
                <tr key={n.job.id}>
                  <td className="max-w-[220px] truncate text-[10px]">{n.job.name}</td>
                  <td className="num">{n.job.gpus}</td>
                  <td className="num text-faint">{n.expected} GB/s</td>
                  <td className="num">{n.observed} GB/s</td>
                  <td className={cn("num", n.eff < 85 ? "text-crit" : n.eff < 95 ? "text-warn" : "text-ok")}>{n.eff}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {nccl.length === 0 && <EmptyState title="No running jobs" body="Nothing to benchmark on this cluster." />}
        </Panel>

        <Panel className="col-5 max-[1100px]:col-span-12" title="Fabric events" meta="UFM-style feed">
          <div className="space-y-2">
            {state.events.filter((e) => e.entityKind === "link" || e.type.startsWith("link")).slice(0, 8).map((e) => (
              <div key={e.id} className="flex items-start gap-2 border-b border-hairline pb-2 last:border-0">
                <CircleAlert size={11} className={e.severity === "crit" ? "mt-0.5 text-crit" : "mt-0.5 text-warn"} />
                <div>
                  <div className="text-[10px] text-muted">{e.message}</div>
                  <div className="mono mt-0.5 text-[9px] text-faint">{e.type}</div>
                </div>
              </div>
            ))}
            {state.events.filter((e) => e.entityKind === "link" || e.type.startsWith("link")).length === 0 && (
              <div className="flex items-center gap-2 text-[11px] text-faint"><Radio size={12} /> Quiet. For now.</div>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

function FabricTopology({ clusterId, onSelect, selected }: { clusterId: ClusterId; onSelect: (id: string) => void; selected?: string }) {
  const state = useSimState();
  const byNode = new Map<string, typeof state.gpus>();
  for (const g of state.gpus) {
    const arr = byNode.get(g.nodeId);
    if (arr) arr.push(g);
    else byNode.set(g.nodeId, [g]);
  }
  const links = state.links.filter((l) => l.clusterId === clusterId);
  const rails = links.filter((l) => l.kind === "leaf-node");
  const spines = links.filter((l) => l.kind === "spine-leaf");
  const w = 760;
  const h = 250;
  const railX = (j: number) => 46 + j * 88;
  const spineX = (i: number) => 150 + i * 270;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Spine leaf rail topology">
      <text x={16} y={28} fill="var(--text-faint)" fontSize="9" fontFamily="var(--font-mono)">SPINE</text>
      {spines.map((s, i) => (
        <g key={s.id} onClick={() => onSelect(s.id)} className="cursor-pointer">
          <rect
            x={spineX(i)}
            y={38}
            width={170}
            height={26}
            rx={2}
            fill={selected === s.id ? "rgba(255,181,71,0.12)" : "var(--raised)"}
            stroke={selected === s.id ? "var(--sodium)" : "var(--hairline-strong)"}
          />
          <text x={spineX(i) + 85} y={55} textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="var(--font-mono)">
            spine-{i + 1}
          </text>
          {rails.map((r, j) => (
            <line
              key={r.id}
              x1={spineX(i) + 85}
              y1={64}
              x2={railX(j) + 26}
              y2={124}
              stroke={!r.up || !s.up ? "var(--crit)" : "var(--hairline-strong)"}
              strokeWidth={0.7}
              strokeDasharray={!r.up ? "3 3" : undefined}
            />
          ))}
        </g>
      ))}

      <text x={16} y={122} fill="var(--text-faint)" fontSize="9" fontFamily="var(--font-mono)">LEAF</text>
      {rails.map((r, j) => (
        <g key={r.id} onClick={() => onSelect(r.id)} className="cursor-pointer">
          <rect
            x={railX(j)}
            y={124}
            width={52}
            height={24}
            rx={2}
            fill={selected === r.id ? "rgba(255,181,71,0.12)" : "var(--raised)"}
            stroke={selected === r.id ? "var(--sodium)" : r.up ? "var(--hairline-strong)" : "var(--crit)"}
          />
          <text x={railX(j) + 26} y={140} textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="var(--font-mono)">
            r{j}
          </text>
          <text x={railX(j) + 26} y={168} textAnchor="middle" fill="var(--text-faint)" fontSize="8" fontFamily="var(--font-mono)">
            {r.nodeIds.length}n
          </text>
          <rect x={railX(j) + 12} y={178} width={28} height={5} rx={1} fill={r.up ? "var(--hairline-strong)" : "var(--crit)"} />
        </g>
      ))}
      <text x={16} y={202} fill="var(--text-faint)" fontSize="9" fontFamily="var(--font-mono)">RAIL</text>
      <text x={16} y={230} fill="var(--text-faint)" fontSize="9" fontFamily="var(--font-mono)">PODS</text>
      {Array.from({ length: 8 }).map((_, j) => (
        <text key={`pod-${j}`} x={railX(j) + 26} y={234} textAnchor="middle" fill="var(--text-faint)" fontSize="7" fontFamily="var(--font-mono)">
          pod {j}
        </text>
      ))}
    </svg>
  );
}
