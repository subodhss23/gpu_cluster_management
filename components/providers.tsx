"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { SimEngine } from "@/lib/sim/engine";
import { saveShiftResult } from "@/lib/progress";
import { initAnalytics, track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ toasts */

type ToastKind = "success" | "error" | "info" | "warn";

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  body?: string;
  href?: string;
  hrefLabel?: string;
}

interface ToastApi {
  push: (t: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === "success") return <CircleCheck size={16} className="text-ok" />;
  if (kind === "error") return <CircleX size={16} className="text-crit" />;
  if (kind === "warn") return <TriangleAlert size={16} className="text-warn" />;
  return <Info size={16} className="text-info" />;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (t: Omit<ToastItem, "id">) => {
      const id = ++counter.current;
      setItems((prev) => [...prev.slice(-2), { ...t, id }]);
      const timer = setTimeout(() => remove(id), t.kind === "error" ? 8000 : 5000);
      timers.current.set(id, timer);
    },
    [remove],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) clearTimeout(timer);
    };
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[360px] max-w-[calc(100vw-32px)] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className="slide-up pointer-events-auto flex items-start gap-3 rounded-md border border-hairline bg-raised p-3 shadow-lg"
          >
            <div className="mt-0.5">
              <ToastIcon kind={t.kind} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium leading-snug">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{t.body}</div>}
              {t.href && (
                <Link href={t.href} className="mt-1 inline-block text-[11px] font-medium text-sodium hover:underline">
                  {t.hrefLabel ?? "View"} →
                </Link>
              )}
            </div>
            <button
              onClick={() => remove(t.id)}
              className="rounded p-0.5 text-faint transition-colors hover:bg-overlay hover:text-body"
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------------------------------------------------------------- sim context */

interface SimContextValue {
  engine: SimEngine;
  version: number;
}

const SimContext = createContext<SimContextValue | null>(null);

export function useSim(): SimContextValue {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error("useSim must be used inside SimProvider");
  return ctx;
}

/** Subscribes the component to sim updates. Read `engine.state` for data. */
export function useSimState() {
  const { engine, version } = useSim();
  void version;
  return engine.state;
}

export function useSimVersion(): number {
  return useSim().version;
}

export function SimProvider({ children }: { children: React.ReactNode }) {
  const seed = Number(process.env.NEXT_PUBLIC_SIM_SEED ?? 20310314);
  const [engine] = useState(() => new SimEngine(Number.isFinite(seed) ? seed : 20310314));
  const [version, setVersion] = useState(() => engine.getVersion());
  const { push } = useToast();

  useEffect(() => {
    const unsubscribe = engine.subscribe(() => setVersion(engine.getVersion()));
    engine.start();
    initAnalytics();
    if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
      (window as unknown as { __GOODPUT__?: unknown }).__GOODPUT__ = {
        snapshot: () => engine.state,
        tick: (n = 1) => {
          for (let i = 0; i < n; i++) engine.tick();
        },
        seed: (next?: number) => engine.reset(next ?? 20310314),
      };
    }
    return () => {
      unsubscribe();
      engine.stop();
    };
  }, [engine]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) engine.stop();
      else engine.start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [engine]);

  useEffect(() => {
    engine.setOnShiftComplete((run) => {
      const minutes = Math.max(1, Math.round((engine.state.clockMs - run.startClockMs) / 60_000));
      saveShiftResult({
        shiftId: run.def.id,
        title: run.def.title,
        score: run.score ?? 0,
        passed: Boolean(run.passed),
        minutes,
        completedAt: new Date().toISOString(),
        simClock: engine.state.clockMs,
        handoff: engine.generateHandoff(),
      });
      push({
        kind: run.passed ? "success" : "warn",
        title: `Shift complete — ${run.score ?? 0}/100`,
        body: run.passed
          ? "Handoff saved. The fleet is still standing."
          : "Below the pass mark. Read the debrief and run it again.",
        href: "/log",
        hrefLabel: "View handoff",
      });
      track("shift_complete", {
        shiftId: run.def.id,
        score: run.score ?? 0,
        passed: Boolean(run.passed),
        minutes,
        hints: run.hintsUsed,
      });
    });
  }, [engine, push]);

  const value = useMemo(() => ({ engine, version }), [engine, version]);

  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

/* ------------------------------------------------------------------ helpers */

export function severityTone(sev: string): "ok" | "warn" | "crit" | "info" | "muted" {
  if (sev === "SEV1") return "crit";
  if (sev === "SEV2") return "warn";
  if (sev === "SEV3") return "info";
  return "muted";
}

export function toastToneClass(kind: ToastKind): string {
  return cn(
    kind === "success" && "border-l-2 border-l-[var(--ok)]",
    kind === "error" && "border-l-2 border-l-[var(--crit)]",
    kind === "warn" && "border-l-2 border-l-[var(--warn)]",
    kind === "info" && "border-l-2 border-l-[var(--info)]",
  );
}
