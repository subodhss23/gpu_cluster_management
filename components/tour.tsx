"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFocusTrap } from "@/lib/use-focus-trap";

const KEY = "goodput.tour.v1";

const STEPS = [
  {
    title: "This is a fleet, not a dashboard.",
    body: "2,240 GPUs across five production clusters. The KPIs at the top are computed from the same simulation you'll operate. If a number moves, a model moved it.",
    hint: "Mission Control",
  },
  {
    title: "Every node has eight GPUs and a story.",
    body: "Fleet is the rack aisle. Click any node for its GPUs, temperatures, firmware, and XID history. Amber LEDs are allocated; dark ones are idle; red is a problem.",
    hint: "Fleet",
  },
  {
    title: "The queue is where politics becomes arithmetic.",
    body: "Jobs & Queues shows what's running, what's waiting, and the reason code. Preemption only after two hours. Fairshare remembers who used what.",
    hint: "Jobs & Queues",
  },
  {
    title: "When it breaks, you own the room.",
    body: "Incidents gives you a timeline, blast radius, comms, and a postmortem. Runbooks give you the procedure. The handoff at the end is the artifact.",
    hint: "Incidents + Runbooks",
  },
  {
    title: "Your first shift is 10 minutes.",
    body: "Badge In is free: open the five clusters, inspect a node, acknowledge an alert. Five shifts are free. The rest are Pro.",
    hint: "Academy",
  },
];

export function Tour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(KEY, "done");
    } catch {
      // ignore
    }
  };
  const trapRef = useFocusTrap<HTMLDivElement>(open, close);

  useEffect(() => {
    let done = false;
    try {
      done = Boolean(window.localStorage.getItem(KEY));
    } catch {
      done = true;
    }
    if (!done) {
      const t = setTimeout(() => setOpen(true), 900);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const replay = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener("goodput:tour", replay);
    return () => window.removeEventListener("goodput:tour", replay);
  }, []);

  if (!open) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/55 p-4 pb-20 sm:items-center sm:pb-4" role="dialog" aria-modal="true" aria-label="Guided tour">
      <div ref={trapRef} tabIndex={-1} className="w-[540px] max-w-full rounded-lg border border-hairline-strong bg-raised p-5 shadow-2xl outline-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-sodium" />
            <span className="mono text-[9px] tracking-[0.14em] text-faint">GUIDED TOUR · {step + 1}/{STEPS.length}</span>
          </div>
          <button onClick={close} className="rounded p-1 text-faint hover:bg-overlay hover:text-body" aria-label="Close tour"><X size={14} /></button>
        </div>
        <div className="mt-4 flex gap-1">
          {STEPS.map((_, i) => (
            <span key={i} className={cn("h-0.5 flex-1 rounded-full", i <= step ? "bg-sodium" : "bg-hairline")} />
          ))}
        </div>
        <div className="mt-5">
          <div className="chip chip-muted">{s.hint}</div>
          <h2 className="mt-2 text-[20px] font-semibold tracking-tight">{s.title}</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">{s.body}</p>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setStep((v) => Math.max(0, v - 1))}
            disabled={step === 0}
          >
            <ChevronLeft size={13} /> Back
          </button>
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={close}>Skip</button>
            {last ? (
              <Link href="/academy/t0-badge-in" onClick={close} className="btn btn-primary btn-sm">
                Start Badge In <ArrowRight size={13} />
              </Link>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => setStep((v) => v + 1)}>
                Next <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
