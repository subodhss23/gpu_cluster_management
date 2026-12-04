"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Clock3, Play, RotateCcw, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { Card, Chip, Panel } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { getRunbook } from "@/lib/data/runbooks";
import { readProgress } from "@/lib/progress";
import type { Shift } from "@/lib/sim/types";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2.5">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={i} className="text-[12.5px] leading-relaxed text-muted">
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={j} className="font-semibold text-body">{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith("`") && part.endsWith("`")) {
                return <code key={j} className="mono rounded bg-surface px-1 py-0.5 text-[11px] text-sodium">{part.slice(1, -1)}</code>;
              }
              return <span key={j}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function ShiftLaunch({ shift, prerequisiteTitles }: { shift: Shift; prerequisiteTitles: string[] }) {
  const { engine } = useSim();
  const state = useSimState();
  const router = useRouter();
  const { push } = useToast();
  const [best, setBest] = useState<number | null>(null);

  useEffect(() => {
    const rec = readProgress()[shift.id];
    setBest(rec?.score ?? null);
  }, [shift.id]);

  const active = state.shift?.def.id === shift.id && !state.shift.completed;
  const runbooks = useMemo(() => shift.runbooks.map((slug) => getRunbook(slug)).filter(Boolean), [shift.runbooks]);

  const start = () => {
    try {
      window.localStorage.setItem("goodput.tour.v1", "done");
    } catch {
      // ignore
    }
    engine.startShift(shift);
    track("shift_start", { shiftId: shift.id, tier: shift.tier, free: shift.free });
    push({ kind: "info", title: `Shift started: ${shift.title}`, body: "Read the brief, then act. The fleet is already moving." });
    router.push("/control");
  };

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-[11px] text-faint">
        <Link href="/academy" className="hover:text-body">Academy</Link>
        <span>/</span>
        <span className="text-muted">Tier {shift.tier}</span>
        <span>/</span>
        <span className="text-body">{shift.title}</span>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono text-[10px] tracking-[0.12em] text-sodium">TIER 0{shift.tier} · SHIFT {shift.orderInTier}</span>
            {shift.free ? <Chip tone="sodium">FREE</Chip> : <Chip tone="info">PRO</Chip>}
            <span className="flex items-center gap-1 text-[10px] text-faint"><Clock3 size={11} /> ~{shift.minutes} min</span>
            {best !== null && <Chip tone="ok"><Check size={9} /> best {best}</Chip>}
          </div>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="h1 text-[32px]">{shift.title}</h1>
              <p className="mt-2 max-w-[560px] text-[14px] text-muted">{shift.hook}</p>
            </div>
            <button className="btn btn-primary shrink-0" onClick={start}>
              <Play size={14} /> {active ? "Resume" : best !== null ? "Run again" : "Start"}
            </button>
          </div>

          <Card className="mt-5 p-5">
            <div className="section-label">THE BRIEF</div>
            <RichText text={shift.brief} />
          </Card>

          <Panel className="mt-4" title="Objectives" meta="Scored · 60 of 100 points">
            <div className="space-y-2">
              {shift.objectives.map((o) => (
                <div key={o.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-hairline-strong text-[9px] text-faint">
                    {o.weight}
                  </span>
                  <span className="text-[12px] text-muted">{o.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-hairline pt-2 text-[10px] text-faint">
              Pass mark: {shift.success.minScore}/100. Hints cost 5 points each, max 3.
            </div>
          </Panel>

          {runbooks.length > 0 && (
            <Panel className="mt-4" title="Useful runbooks" meta="Open these in the console, not in another tab">
              <div className="grid gap-2 sm:grid-cols-2">
                {runbooks.map((rb) => rb && (
                  <Link key={rb.slug} href={`/runbooks/${rb.slug}`} className="rounded border border-hairline bg-surface p-3 hover:border-hairline-strong hover:bg-raised">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium">{rb.title}</span>
                      <Chip tone={rb.severity === "SEV1" ? "crit" : rb.severity === "SEV2" ? "warn" : "info"}>{rb.severity}</Chip>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-faint">{rb.summary}</p>
                  </Link>
                ))}
              </div>
            </Panel>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className="btn btn-primary btn-lg" onClick={start}>
              {active ? <Play size={15} /> : best !== null ? <RotateCcw size={15} /> : <Play size={15} />}
              {active ? "Resume shift" : best !== null ? "Run it again" : "Start shift"}
            </button>
            <Link href="/control" className="btn btn-secondary btn-lg">Open the console first</Link>
            <span className="text-[10px] text-faint">Starting resets the fleet to this shift&apos;s seed.</span>
          </div>
        </div>

        <div className="col-span-12 space-y-3 lg:col-span-4">
          <Panel title="Shift sheet" meta="What you're practicing">
            <div className="space-y-3">
              <Row k="Tier" v={`0${shift.tier} · ${shift.tier === 0 ? "Orientation" : shift.tier === 1 ? "Daily ops" : "Diagnosis"}`} />
              <Row k="Duration" v={`~${shift.minutes} minutes`} />
              <Row k="Prerequisites" v={prerequisiteTitles.length ? prerequisiteTitles.join(" · ") : "none"} />
              <Row k="Format" v="Live fleet · scripted incidents" />
              <Row k="Artifact" v="Handoff note + score" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {shift.skills.map((s) => <span key={s} className="chip chip-muted">{s}</span>)}
            </div>
          </Panel>

          <Panel title="Why this matters" meta="The debrief, before you earn it">
            <p className="text-[11px] leading-relaxed text-muted">{shift.debrief}</p>
          </Panel>

          <Card className="p-3">
            <div className="flex items-center gap-2 text-[10px] text-faint">
              <ShieldCheck size={12} className="text-sodium" />
              Completing this shift counts toward the 100-hour certificate.
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex items-center gap-2 text-[10px] text-faint">
              <Sparkles size={12} className="text-sodium" />
              Stuck? The greybeard gives three hints. They cost points, not pride.
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex items-center gap-2 text-[10px] text-faint">
              <Terminal size={12} />
              The console is the same one from Mission Control. Nothing is staged just for the lesson.
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-[10px] uppercase tracking-wide text-faint">{k}</span>
      <span className={cn("max-w-[65%] text-right text-[11px] text-body")}>{v}</span>
    </div>
  );
}
