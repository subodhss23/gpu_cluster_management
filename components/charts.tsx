"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function points(values: number[], width: number, height: number, pad = 2): string {
  if (values.length === 0) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  return values
    .map((v, i) => {
      const x = pad + i * step;
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Sparkline({
  data,
  width = 84,
  height = 24,
  color = "var(--sodium)",
  className,
  ariaLabel,
}: {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  className?: string;
  ariaLabel?: string;
}) {
  if (!data.length) return <div className={cn("h-6 w-20", className)} aria-hidden />;
  const d = points(data, width, height, 2);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const lastX = width - 2;
  const lastY = height - 2 - ((data[data.length - 1] - min) / span) * (height - 4);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("overflow-visible", className)}
      role="img"
      aria-label={ariaLabel ?? "Trend"}
    >
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={lastX} cy={lastY} r={2} fill={color} />
    </svg>
  );
}

export function AreaChart({
  data,
  height = 120,
  color = "var(--sodium)",
  className,
  ariaLabel,
  showGrid = true,
  fillOpacity = 0.08,
  min: fixedMin,
  max: fixedMax,
  showAxis = false,
  xStart,
  xEnd,
  formatValue,
}: {
  data: number[];
  height?: number;
  color?: string;
  className?: string;
  ariaLabel?: string;
  showGrid?: boolean;
  fillOpacity?: number;
  min?: number;
  max?: number;
  showAxis?: boolean;
  xStart?: string;
  xEnd?: string;
  formatValue?: (v: number) => string;
}) {
  const width = 600;
  const [hover, setHover] = useState<number | null>(null);
  const values = data.filter(Number.isFinite);
  if (!values.length) {
    return (
      <div className={cn("flex items-center justify-center text-[11px] text-faint", className)} style={{ height }}>
        Waiting for telemetry…
      </div>
    );
  }
  const min = fixedMin ?? Math.min(...values);
  const max = fixedMax ?? Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const coords = values.map((v, i) => {
    const x = pad + i * step;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const line = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width - pad},${height - pad} L${pad},${height - pad} Z`;
  const fmt = formatValue ?? ((v: number) => v.toFixed(1));
  const pct = hover !== null ? (values.length > 1 ? (hover / (values.length - 1)) * 100 : 50) : 0;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = clamp01((e.clientX - rect.left) / rect.width);
        setHover(Math.round(ratio * (values.length - 1)));
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        role="img"
        aria-label={ariaLabel ?? "Time series"}
      >
        {showGrid &&
          [0.25, 0.5, 0.75].map((p) => (
            <line key={p} x1={0} x2={width} y1={height * p} y2={height * p} stroke="var(--hairline)" strokeWidth={1} strokeDasharray="2 4" opacity={0.6} vectorEffect="non-scaling-stroke" />
          ))}
        <path d={area} fill={color} opacity={fillOpacity} />
        <path d={line} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <circle cx={coords[coords.length - 1][0]} cy={coords[coords.length - 1][1]} r={2.2} fill={color} />
        {hover !== null && coords[hover] && (
          <>
            <line x1={coords[hover][0]} x2={coords[hover][0]} y1={0} y2={height} stroke="var(--hairline-strong)" strokeWidth={1} strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
            <circle cx={coords[hover][0]} cy={coords[hover][1]} r={2.6} fill={color} stroke="var(--surface)" strokeWidth={1} />
          </>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: `${Math.min(86, Math.max(14, pct))}%`, top: 4 }}>
          <span className="block text-[8px] uppercase tracking-wider text-faint">{xStart && xEnd ? (hover < values.length / 2 ? xStart : xEnd) : "value"}</span>
          <span className="mono block text-[11px] text-body">{fmt(values[hover])}</span>
        </div>
      )}
      {showAxis && (
        <div className="mt-1 flex justify-between font-mono text-[9px] text-faint">
          <span>{xStart ?? "start"}</span>
          <span>{xEnd ?? "now"}</span>
        </div>
      )}
    </div>
  );
}

export function StackedArea({
  series,
  height = 200,
  className,
  ariaLabel,
  max,
  xStart,
  xEnd,
  showAxis = false,
  formatValue,
}: {
  series: { name: string; color: string; values: number[] }[];
  height?: number;
  className?: string;
  ariaLabel?: string;
  max?: number;
  xStart?: string;
  xEnd?: string;
  showAxis?: boolean;
  formatValue?: (v: number) => string;
}) {
  const width = 1000;
  const [hover, setHover] = useState<number | null>(null);
  const len = Math.max(...series.map((s) => s.values.length), 0);
  if (!len) {
    return <div className={cn("flex items-center justify-center text-[11px] text-faint", className)} style={{ height }}>Waiting for telemetry…</div>;
  }
  const totals = Array.from({ length: len }, (_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const cap = max ?? Math.max(1, ...totals);
  const step = len > 1 ? width / (len - 1) : 0;
  const cumulative = new Array(len).fill(0);
  const layers = series.map((s) => {
    const base = [...cumulative];
    s.values.forEach((v, i) => (cumulative[i] += v));
    return { ...s, base, top: [...cumulative] };
  });
  const y = (v: number) => height - ((v ?? 0) / cap) * height;
  const x = (i: number) => i * step;
  const area = (top: number[], base: number[]) => {
    const topPts = top.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    const basePts = base.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse();
    return `M${topPts.join(" L")} L${basePts.join(" L")} Z`;
  };
  const line = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const fmt = formatValue ?? ((v: number) => v.toFixed(1));
  const pct = hover !== null ? (len > 1 ? (hover / (len - 1)) * 100 : 50) : 0;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = clamp01((e.clientX - rect.left) / rect.width);
        setHover(Math.round(ratio * (len - 1)));
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        role="img"
        aria-label={ariaLabel ?? "Stacked utilization by cluster"}
      >
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={0} x2={width} y1={height * p} y2={height * p} stroke="var(--hairline)" strokeWidth={1} strokeDasharray="2 4" opacity={0.6} vectorEffect="non-scaling-stroke" />
        ))}
        {layers.map((l) => (
          <path key={l.name} d={area(l.top, l.base)} fill={l.color} opacity={0.24} />
        ))}
        {layers.map((l) => (
          <path key={`${l.name}-line`} d={line(l.top)} fill="none" stroke={l.color} strokeWidth={1.2} opacity={0.85} vectorEffect="non-scaling-stroke" />
        ))}
        {hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={0} y2={height} stroke="var(--hairline-strong)" strokeWidth={1} strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
            {layers.map((l) => (
              <circle key={`${l.name}-dot`} cx={x(hover)} cy={y(l.top[hover] ?? 0)} r={2.2} fill={l.color} stroke="var(--surface)" strokeWidth={0.8} />
            ))}
          </>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip w-[160px]" style={{ left: `${Math.min(84, Math.max(16, pct))}%`, top: 4 }}>
          <span className="block text-[8px] uppercase tracking-wider text-faint">
            {xStart && xEnd ? (hover < len / 2 ? xStart : xEnd) : "utilization"}
          </span>
          <span className="mono block text-[11px] text-body">{fmt(totals[hover])}</span>
          <div className="mt-1 space-y-0.5 border-t border-hairline pt-1">
            {[...layers].reverse().map((l) => (
              <div key={l.name} className="flex items-center gap-1.5 text-[9px]">
                <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: l.color }} />
                <span className="truncate text-muted">{l.name}</span>
                <span className="mono ml-auto text-body">{fmt(l.top[hover] - l.base[hover])}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {showAxis && (
        <div className="mt-1 flex justify-between font-mono text-[9px] text-faint">
          <span>{xStart ?? "start"}</span>
          <span>{xEnd ?? "now"}</span>
        </div>
      )}
    </div>
  );
}

export function MultiLine({
  series,
  height = 180,
  className,
  ariaLabel,
  min: fixedMin,
  max: fixedMax,
  showAxis = false,
  xStart,
  xEnd,
  formatValue,
}: {
  series: { name: string; color: string; values: number[] }[];
  height?: number;
  className?: string;
  ariaLabel?: string;
  min?: number;
  max?: number;
  showAxis?: boolean;
  xStart?: string;
  xEnd?: string;
  formatValue?: (v: number) => string;
}) {
  const width = 600;
  const [hover, setHover] = useState<number | null>(null);
  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  const len = Math.max(...series.map((s) => s.values.length));
  if (!all.length) return <div style={{ height }} className="flex items-center justify-center text-[11px] text-faint">No data</div>;
  const min = fixedMin ?? Math.min(...all);
  const max = fixedMax ?? Math.max(...all);
  const span = max - min || 1;
  const step = len > 1 ? width / (len - 1) : 0;
  const y = (v: number) => height - ((v - min) / span) * height;
  const path = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const fmt = formatValue ?? ((v: number) => v.toFixed(1));
  const pct = hover !== null ? (len > 1 ? (hover / (len - 1)) * 100 : 50) : 0;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = clamp01((e.clientX - rect.left) / rect.width);
        setHover(Math.round(ratio * (len - 1)));
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }} role="img" aria-label={ariaLabel ?? "Multiple series"}>
        {[0.25, 0.5, 0.75].map((p) => (
          <line key={p} x1={0} x2={width} y1={height * p} y2={height * p} stroke="var(--hairline)" strokeWidth={1} strokeDasharray="2 4" opacity={0.6} vectorEffect="non-scaling-stroke" />
        ))}
        {series.map((s) => (
          <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        ))}
        {hover !== null && (
          <line x1={hover * step} x2={hover * step} y1={0} y2={height} stroke="var(--hairline-strong)" strokeWidth={1} strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip w-[170px]" style={{ left: `${Math.min(84, Math.max(16, pct))}%`, top: 4 }}>
          <span className="block text-[8px] uppercase tracking-wider text-faint">
            {xStart && xEnd ? (hover < len / 2 ? xStart : xEnd) : "series"}
          </span>
          <div className="mt-0.5 space-y-0.5">
            {series.map((s) => (
              <div key={s.name} className="flex items-center gap-1.5 text-[9px]">
                <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: s.color }} />
                <span className="truncate text-muted">{s.name}</span>
                <span className="mono ml-auto text-body">{fmt(s.values[hover] ?? 0)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {showAxis && (
        <div className="mt-1 flex justify-between font-mono text-[9px] text-faint">
          <span>{xStart ?? "start"}</span>
          <span>{xEnd ?? "now"}</span>
        </div>
      )}
    </div>
  );
}

export function Bars({
  data,
  height = 140,
  color = "var(--sodium)",
  className,
  ariaLabel,
}: {
  data: { label: string; value: number; tone?: string }[];
  height?: number;
  color?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={cn("flex items-end gap-2", className)} style={{ height }} role="img" aria-label={ariaLabel ?? "Bar chart"}>
      {data.map((d) => (
        <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1" title={`${d.label}: ${d.value}`}>
          <div
            className="w-full rounded-[2px] transition-[height] duration-300"
            style={{ height: `${Math.max(2, (d.value / max) * 100)}%`, background: d.tone ?? color, opacity: 0.85 }}
          />
          <span className="truncate text-center text-[9px] uppercase tracking-wide text-faint">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Ring({
  value,
  size = 96,
  stroke = 6,
  color = "var(--sodium)",
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label ?? "Value"}: ${clamped}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--hairline)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          strokeLinecap="butt"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="mono text-[15px] leading-none">{Math.round(clamped)}%</span>
        {sublabel && <span className="mt-1 text-[9px] uppercase tracking-wider text-faint">{sublabel}</span>}
      </div>
    </div>
  );
}

export function HeatGrid({
  cells,
  columns = 16,
  cellSize = 12,
  gap = 2,
  labels,
}: {
  cells: { value: number; title: string; tone?: string }[];
  columns?: number;
  cellSize?: number;
  gap?: number;
  labels?: { title?: string };
}) {
  return (
    <div
      className="inline-grid"
      style={{ gridTemplateColumns: `repeat(${columns}, ${cellSize}px)`, gap }}
      role="img"
      aria-label={labels?.title ?? "Heatmap"}
    >
      {cells.map((c, i) => (
        <div
          key={i}
          title={c.title}
          className="rounded-[1px]"
          style={{ width: cellSize, height: cellSize, background: c.tone ?? heat(c.value) }}
        />
      ))}
    </div>
  );
}

export function heat(v: number): string {
  if (v < 20) return "var(--heat-1)";
  if (v < 40) return "var(--heat-2)";
  if (v < 60) return "var(--heat-3)";
  if (v < 75) return "var(--heat-4)";
  if (v < 88) return "var(--heat-5)";
  if (v < 95) return "var(--heat-6)";
  return "var(--heat-7)";
}

export function tempTone(temp: number): string {
  if (temp >= 90) return "var(--crit)";
  if (temp >= 84) return "var(--warn)";
  if (temp >= 70) return "var(--sodium)";
  return "var(--ok)";
}
