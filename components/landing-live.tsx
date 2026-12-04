"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CircleAlert, Radio, Thermometer } from "lucide-react";
import { AreaChart, Sparkline } from "@/components/charts";
import { cn } from "@/lib/utils";

const NODES = [
  { id: "bullrun-n041", base: 91, temp: 78 },
  { id: "bullrun-n042", base: 88, temp: 74 },
  { id: "bullrun-n044", base: 95, temp: 81 },
  { id: "bullrun-n047", base: 62, temp: 55 },
  { id: "bullrun-n051", base: 90, temp: 76 },
  { id: "bullrun-n058", base: 12, temp: 38 },
];

export function LandingLive() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const util = useMemo(() => NODES.map((n) => Math.max(2, Math.min(99, n.base + Math.sin((tick + n.base) / 7) * 4))), [tick]);
  const series = useMemo(
    () => Array.from({ length: 48 }, (_, i) => 86 + Math.sin((i + tick / 6) / 4) * 3.2 + (i > 38 ? 1.8 : 0)),
    [tick],
  );
  const d = new Date(Date.UTC(2031, 2, 14, 2, 41, 7) + tick * 30000);
  const clock = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}:${String(d.getUTCSeconds()).padStart(2, "0")}`;

  const lines = [
    { icon: Thermometer, text: "bullrun-n041 · 78°C · 91% util", tone: "text-sodium" },
    { icon: CircleAlert, text: "shannon-n012 · XID 63 · row remap recorded", tone: "text-warn" },
    { icon: Radio, text: "queue: atlas-pretrain-405b · 256 GPUs · ETA 00:14:22", tone: "text-muted" },
  ];
  const line = lines[tick % lines.length];
  const LineIcon = line.icon;

  return (
    <div className="overflow-hidden rounded-md border border-hairline bg-surface">
      <div className="flex items-center justify-between border-b border-hairline px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="dot dot-ok live-dot" />
          <span className="mono text-[10px] tracking-[0.12em] text-muted">BULL RUN · POTOMAC</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="mono text-[11px] tabular-nums">{clock}</span>
          <span className="micro">UTC</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-px border-b border-hairline bg-hairline">
        {[
          { label: "Fleet util", value: "89.4%", tone: "text-sodium" },
          { label: "Queued", value: "287", tone: "text-body" },
          { label: "ETTR", value: "0.89", tone: "text-ok" },
        ].map((s) => (
          <div key={s.label} className="bg-surface px-3 py-2.5">
            <div className="micro">{s.label}</div>
            <div className={cn("mono mt-1 text-[18px]", s.tone)}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="px-3 pt-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="micro">Utilization · 2h</span>
          <span className="mono text-[10px] text-faint">avg 88.1%</span>
        </div>
        <AreaChart data={series} height={92} ariaLabel="Fleet utilization trend" />
      </div>

      <div className="grid grid-cols-3 gap-2 p-3">
        {NODES.map((n, i) => (
          <div key={n.id} className="rounded border border-hairline bg-ink px-2 py-1.5">
            <div className="flex items-center justify-between">
              <span className="mono truncate text-[9px] text-faint">{n.id.split("-")[1]}</span>
              <span className="mono text-[9px] text-muted">{util[i].toFixed(0)}%</span>
            </div>
            <div className="mt-1 grid grid-cols-8 gap-[2px]">
              {Array.from({ length: 8 }).map((_, g) => {
                const hot = util[i] > 80 && g < 6;
                const idle = util[i] < 20;
                const bad = i === 4 && g === 3;
                return (
                  <span
                    key={g}
                    className={cn(
                      "h-[5px] rounded-[1px]",
                      bad ? "bg-crit" : idle ? "bg-[var(--cell-faint)]" : hot ? "bg-sodium" : "bg-[#2f8f62]",
                      bad && "pulse",
                    )}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 border-t border-hairline px-3 py-2">
        <LineIcon size={12} className={line.tone} />
        <span className="mono truncate text-[10px] text-muted">{line.text}</span>
        <Link href="/signin" className="ml-auto shrink-0 text-[10px] text-sodium hover:underline">
          enter fleet →
        </Link>
      </div>
    </div>
  );
}

export function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="mono text-[20px] tracking-tight">{value}</div>
      <div className="micro mt-1">{label}</div>
    </div>
  );
}

export function LiveSpark({ data }: { data: number[] }) {
  return <Sparkline data={data} width={96} height={26} />;
}
