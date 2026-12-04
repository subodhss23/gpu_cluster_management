"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Clipboard, Clock3, FileText, GraduationCap, Trophy } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { useSimState, useToast } from "@/components/providers";
import { readProgress, type ProgressMap, type ProgressRecord } from "@/lib/progress";
import { cn, fmtClock } from "@/lib/utils";

export default function ShiftLogPage() {
  const state = useSimState();
  const { push } = useToast();
  const [progress, setProgress] = useState<ProgressMap>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const map = readProgress();
    setProgress(map);
    const first = Object.values(map).sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
    if (first) setSelectedId(first.shiftId);
  }, []);

  const list = useMemo(
    () => Object.values(progress).sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [progress],
  );
  const selected = selectedId ? progress[selectedId] ?? null : list[0] ?? null;
  const totalMinutes = list.reduce((a, r) => a + r.minutes, 0);
  const avg = list.length ? Math.round(list.reduce((a, r) => a + r.score, 0) / list.length) : 0;
  const active = state.shift && !state.shift.completed ? state.shift : null;

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => push({ kind: "success", title: "Handoff copied", body: "Slack-ready. Paste it and look competent." }),
      () => push({ kind: "error", title: "Copy failed" }),
    );
  };

  return (
    <>
      <PageHeader
        title="Shift Log"
        description="The artifact. A score is nice; a handoff another engineer can act on is the point."
        meta={<Chip tone="sodium">{list.length} SHIFTS</Chip>}
        actions={<Link href="/academy" className="btn btn-secondary btn-sm"><GraduationCap size={13} /> Academy</Link>}
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Shifts complete", v: String(list.length), icon: Check },
          { l: "Hours logged", v: (totalMinutes / 60).toFixed(1), icon: Clock3 },
          { l: "Average score", v: String(avg), icon: Trophy },
          { l: "Certificates", v: "0 / 3", icon: FileText },
        ].map((k) => (
          <Card key={k.l} className="p-3">
            <div className="flex items-center justify-between">
              <span className="stat-label">{k.l}</span>
              <k.icon size={13} className="text-faint" />
            </div>
            <div className="mono mt-1 text-[20px]">{k.v}</div>
          </Card>
        ))}
      </div>

      {active && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded border border-[rgba(255,181,71,0.3)] bg-[rgba(255,181,71,0.04)] px-4 py-3">
          <span className="chip chip-warn">LIVE</span>
          <span className="text-[12px]">{active.def.title} is still open.</span>
          <Link href="/control" className="btn btn-primary btn-sm ml-auto">Return to the console</Link>
        </div>
      )}

      {list.length === 0 ? (
        <Card>
          <EmptyState
            title="No completed shifts yet"
            body="Finish Badge In and this page starts filling up with handoffs you can actually show someone."
            action={<Link href="/academy/t0-badge-in" className="btn btn-primary btn-sm">Start Badge In</Link>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-12 lg:col-span-5">
            <Card className="overflow-hidden">
              <div className="border-b border-hairline px-4 py-2.5 text-[12px] font-semibold">Completed shifts</div>
              <div className="max-h-[calc(100dvh-320px)] overflow-y-auto">
                {list.map((r) => (
                  <button
                    key={r.shiftId}
                    onClick={() => setSelectedId(r.shiftId)}
                    className={cn("flex w-full items-center gap-3 border-b border-hairline px-4 py-3 text-left last:border-0 hover:bg-raised", selected?.shiftId === r.shiftId && "bg-raised")}
                  >
                    <span className={cn("mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px]", r.passed ? "border-[rgba(69,208,138,0.4)] text-ok" : "border-[rgba(255,93,93,0.4)] text-crit")}>{r.score}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium">{r.title}</span>
                      <span className="mt-0.5 block text-[9px] text-faint">{r.completedAt.slice(0, 16).replace("T", " ")} UTC · {r.minutes} min</span>
                    </span>
                    <Chip tone={r.passed ? "ok" : "crit"}>{r.passed ? "PASS" : "RETRY"}</Chip>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div className="col-span-12 lg:col-span-7">
            {selected ? <Handoff record={selected} onCopy={copy} /> : <Card><EmptyState title="Select a shift" /></Card>}
          </div>
        </div>
      )}
    </>
  );
}

function Handoff({ record, onCopy }: { record: ProgressRecord; onCopy: (s: string) => void }) {
  return (
    <div className="space-y-3">
      <Panel
        title={record.title}
        meta={`${fmtClock(record.simClock ?? new Date(record.completedAt).getTime())} UTC · ${record.minutes} min`}
        actions={
          <>
            <Chip tone={record.passed ? "ok" : "crit"}>{record.passed ? "PASSED" : "BELOW PASS"}</Chip>
            <button className="btn btn-secondary btn-sm" onClick={() => onCopy(record.handoff)}><Clipboard size={12} /> Copy handoff</button>
          </>
        }
      >
        <div className="flex items-center gap-4">
          <div className={cn("mono flex h-16 w-16 items-center justify-center rounded-full border text-[18px]", record.passed ? "border-[rgba(69,208,138,0.4)] text-ok" : "border-[rgba(255,93,93,0.4)] text-crit")}>
            {record.score}
          </div>
          <div className="flex-1">
            <div className="text-[11px] text-muted">
              {record.passed
                ? "Passed. The handoff is below; it's the thing you'd actually send at 7 a.m."
                : "Below the pass mark. Read the note, fix the sequence, run it again."}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="chip chip-muted">OBJECTIVES · 60</span>
              <span className="chip chip-muted">TIME · 10</span>
              <span className="chip chip-muted">BLAST · 10</span>
              <span className="chip chip-muted">SEQUENCE · 15</span>
              <span className="chip chip-muted">HANDOFF · 5</span>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Handoff" meta="Markdown / Slack-ready" bodyClassName="p-0">
        <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap p-4 font-mono text-[10.5px] leading-relaxed text-muted">{record.handoff}</pre>
      </Panel>

      <Card className="p-3 text-[10px] leading-relaxed text-faint">
        This is generated from your action log, the fleet state, and the incidents you touched. The real skill is
        making it accurate without inflating it.
      </Card>
    </div>
  );
}
