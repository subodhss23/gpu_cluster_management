"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Circle, Clock3, GraduationCap, Lock, Play, RotateCcw, Search, Trophy } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, ProgressBar } from "@/components/ui";
import { readProgress, type ProgressMap } from "@/lib/progress";
import { useSimState } from "@/components/providers";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/auth/types";

export interface ShiftCard {
  id: string;
  title: string;
  hook: string;
  tier: number;
  minutes: number;
  free: boolean;
  skills: string[];
  objectives: string[];
  seq: number;
}

const TIERS: Record<number, { name: string; blurb: string }> = {
  0: { name: "Orientation", blurb: "Learn the board. Nothing is on fire." },
  1: { name: "Daily operations", blurb: "Triage, drain, queue, hand off." },
  2: { name: "Diagnosis", blurb: "Attribute a failure to a component." },
};

export function AcademyClient({
  cards,
  futureTiers,
  plan,
}: {
  cards: ShiftCard[];
  futureTiers: { tier: number; titles: string[] }[];
  plan: Plan;
}) {
  const state = useSimState();
  const activeShiftId = state.shift && !state.shift.completed ? state.shift.def.id : undefined;
  const [progress, setProgress] = useState<ProgressMap>({});
  const [filter, setFilter] = useState<"all" | "free" | "unstarted" | "done">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setProgress(readProgress());
  }, []);

  const completed = Object.keys(progress).length;
  const minutes = Object.values(progress).reduce((a, r) => a + r.minutes, 0);
  const hours = Math.round((minutes / 60) * 10) / 10;
  const avgScore = completed ? Math.round(Object.values(progress).reduce((a, r) => a + r.score, 0) / completed) : 0;

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      if (filter === "free" && !c.free) return false;
      if (filter === "done" && !progress[c.id]) return false;
      if (filter === "unstarted" && progress[c.id]) return false;
      const q = search.trim().toLowerCase();
      return !q || `${c.title} ${c.hook} ${c.skills.join(" ")}`.toLowerCase().includes(q);
    });
  }, [cards, filter, progress, search]);

  const byTier = [0, 1, 2].map((tier) => ({ tier, shifts: filtered.filter((c) => c.tier === tier) })).filter((g) => g.shifts.length > 0);

  return (
    <>
      <PageHeader
        title="Academy"
        description="12 shifts live now, 40 planned, 105 hours to the certificate. You don't watch it. You run the fleet, make the call, and write the handoff."
        meta={<Chip tone="sodium">5 FREE</Chip>}
        actions={
          <>
            <Link href="/runbooks" className="btn btn-secondary btn-sm">Runbooks</Link>
            <Link href="/log" className="btn btn-secondary btn-sm">Shift log</Link>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-12 gap-3">
        <Card className="col-span-12 p-4 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="section-label">YOUR 100 HOURS</div>
              <div className="flex items-baseline gap-3">
                <span className="mono text-[32px] tracking-tight">{hours.toFixed(1)}</span>
                <span className="text-[12px] text-faint">/ 105 hours</span>
              </div>
              <div className="mt-1 text-[11px] text-muted">{completed} of {cards.length} available shifts complete · avg score {avgScore || "—"} · 40 planned</div>
            </div>
            <div className="flex gap-6">
              <div>
                <div className="micro">SHIFTS</div>
                <div className="mono mt-1 text-[18px]">{completed}<span className="text-[10px] text-faint">/{cards.length}</span></div>
              </div>
              <div>
                <div className="micro">CERT</div>
                <div className="mono mt-1 text-[18px] text-faint">LOCKED</div>
              </div>
            </div>
          </div>
          <ProgressBar value={(hours / 105) * 100} className="mt-4" />
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-faint">
            <span>Certificate: 100 hours of simulated fleet operations.</span>
            <span>No videos. No multiple choice.</span>
          </div>
        </Card>

        <Card className="col-span-12 p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="section-label mb-0">RESUME</div>
            <Trophy size={14} className="text-sodium" />
          </div>
          {activeShiftId ? (
            <>
              <div className="mt-2 text-[12px] font-medium">A shift is live.</div>
              <p className="mt-1 text-[10px] text-faint">The fleet is paused? No. It keeps moving. Go finish it.</p>
              <Link href="/control" className="btn btn-primary btn-sm mt-3 w-full"><Play size={12} /> Return to the console</Link>
            </>
          ) : (
            <>
              <div className="mt-2 text-[12px] font-medium">Start with Badge In.</div>
              <p className="mt-1 text-[10px] text-faint">10 minutes. 5 clusters. One practice alert. Free.</p>
              <Link href="/academy/t0-badge-in" className="btn btn-primary btn-sm mt-3 w-full">Start shift 1 <ArrowRight size={12} /></Link>
            </>
          )}
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {([
          ["all", "All shifts"],
          ["free", "Free"],
          ["unstarted", "Not started"],
          ["done", "Completed"],
        ] as const).map(([f, label]) => (
          <button key={f} onClick={() => setFilter(f)} className={cn("chip", filter === f ? "chip-sodium" : "chip-muted")}>
            {label} {f === "all" ? cards.length : f === "free" ? cards.filter((c) => c.free).length : f === "done" ? completed : cards.length - completed}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 rounded border border-hairline bg-surface px-2">
          <Search size={11} className="text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shifts…"
            className="h-7 w-[150px] bg-transparent text-[11px] outline-none placeholder:text-faint"
            aria-label="Search shifts"
          />
        </div>
        <span className="text-[10px] text-faint">{filtered.length} shown</span>
      </div>

      <div className="space-y-8">
        {byTier.map(({ tier, shifts }) => (
          <section key={tier}>
            <div className="mb-3 flex items-end justify-between border-b border-hairline pb-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="mono text-[10px] text-sodium">TIER 0{tier}</span>
                  <h2 className="text-[16px] font-semibold tracking-tight">{TIERS[tier]?.name}</h2>
                </div>
                <p className="mt-0.5 text-[11px] text-faint">{TIERS[tier]?.blurb}</p>
              </div>
              <span className="mono text-[10px] text-faint">{shifts.filter((s) => progress[s.id]).length}/{shifts.length}</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {shifts.map((s) => {
                const rec = progress[s.id];
                const locked = !s.free && plan === "free";
                const active = activeShiftId === s.id;
                return (
                  <Link
                    key={s.id}
                    href={`/academy/${s.id}`}
                    className={cn(
                      "group card flex flex-col p-4 transition-colors hover:border-hairline-strong hover:bg-raised",
                      rec && "border-[rgba(69,208,138,0.25)]",
                      active && "border-[rgba(255,181,71,0.45)]",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono text-[9px] text-faint">SHIFT {String(s.seq).padStart(2, "0")}</span>
                      <div className="flex items-center gap-1.5">
                        {s.free && <span className="chip chip-sodium">FREE</span>}
                        {locked && <Lock size={11} className="text-faint" />}
                        {rec && <span className="chip chip-ok"><Check size={9} /> {rec.score}</span>}
                        {active && <span className="chip chip-warn">LIVE</span>}
                      </div>
                    </div>
                    <h3 className="mt-3 text-[13px] font-semibold leading-snug">{s.title}</h3>
                    <p className="mt-1 line-clamp-2 min-h-[30px] text-[11px] leading-relaxed text-faint">{s.hook}</p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {s.skills.slice(0, 2).map((k) => <span key={k} className="chip chip-muted">{k}</span>)}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2 text-[10px] text-faint">
                      <span className="flex items-center gap-1"><Clock3 size={10} /> {s.minutes} min</span>
                      <span className="flex items-center gap-1 text-sodium opacity-0 transition-opacity group-hover:opacity-100">
                        {rec ? <RotateCcw size={10} /> : <Play size={10} />} {rec ? "Replay" : "Start"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        <section>
          <div className="mb-3 flex items-end justify-between border-b border-hairline pb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="mono text-[10px] text-faint">TIER 03–07</span>
                <h2 className="text-[16px] font-semibold tracking-tight">Scheduling, incidents, reliability, efficiency</h2>
              </div>
              <p className="mt-0.5 text-[11px] text-faint">28 more shifts. Pro. The ones that make the certificate mean something.</p>
            </div>
            <span className="mono text-[10px] text-faint">LOCKED</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {futureTiers.map((t) => (
              <Card key={t.tier} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="mono text-[9px] text-faint">TIER 0{t.tier}</span>
                  <Lock size={11} className="text-faint" />
                </div>
                <div className="mt-2 space-y-1">
                  {t.titles.slice(0, 4).map((title) => (
                    <div key={title} className="flex items-center gap-2 text-[11px] text-faint">
                      <Circle size={7} /> {title}
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-[9px] uppercase tracking-wide text-faint">{t.titles.length} shifts</div>
              </Card>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border border-dashed border-hairline px-4 py-3">
            <div className="text-[11px] text-muted">
              {plan === "free" ? "Pro unlocks 12 shifts now (28 shipping), incident sims, and certifications (shipping)." : "Pro is active. Keep going."}
            </div>
            {plan === "free" ? (
              <Link href="/pricing" className="btn btn-primary btn-sm">See Pro <ArrowRight size={12} /></Link>
            ) : (
              <Link href="/academy/t2-xid-79" className="btn btn-secondary btn-sm">Jump to Diagnosis</Link>
            )}
          </div>
        </section>
      </div>

      {filtered.length === 0 && (
        <Card><EmptyState title="Nothing matches" body="Change the filter. Or start something new." /></Card>
      )}
    </>
  );
}
