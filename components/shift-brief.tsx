"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clipboard, FileText, X } from "lucide-react";
import { useSimState, useToast } from "@/components/providers";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { fleetRisks } from "@/lib/sim/risk";
import { fmtClock } from "@/lib/utils";

export function ShiftBriefButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        <FileText size={13} /> Shift brief
      </button>
      <ShiftBriefDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ShiftBriefDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useSimState();
  const { push } = useToast();
  const trapRef = useFocusTrap<HTMLDivElement>(open, onClose);

  const gpusByNode = useMemo(() => {
    const map = new Map<string, typeof state.gpus>();
    for (const g of state.gpus) {
      const arr = map.get(g.nodeId);
      if (arr) arr.push(g);
      else map.set(g.nodeId, [g]);
    }
    return map;
  }, [state.gpus, state.version]);

  const risks = useMemo(() => fleetRisks(state.nodes, gpusByNode).slice(0, 4), [state.nodes, gpusByNode, state.version]);
  const pending = state.jobs
    .filter((j) => j.state === "pending")
    .sort((a, b) => b.priority - a.priority || a.submittedAt - b.submittedAt)
    .slice(0, 3);
  const incidents = state.incidents.filter((i) => i.status !== "resolved");
  const worst = risks[0];
  const headline = worst
    ? `Watch ${worst.nodeId} — ${worst.reasons[0]}.`
    : state.kpis.queueP95Min > 30
      ? "The queue is the constraint. The fleet is otherwise steady."
      : incidents.length
        ? "A small fire, not a wildfire. The fleet is holding."
        : "Fleet is stable. Keep it that way.";

  const generated = fmtClock(state.clockMs).slice(0, 16);
  const handoff = [
    `*GOODPUT shift brief — ${generated} UTC*`,
    `${headline}`,
    "",
    `Fleet: ${state.kpis.utilization}% util · ${state.kpis.freeGpus} GPUs free · ${state.kpis.pendingJobs} queued (p95 ${state.kpis.queueP95Min}m).`,
    `Power: ${state.kpis.powerMW} MW IT · PUE ${state.kpis.pue}.`,
    risks.length ? `\nRisks:\n${risks.map((r) => `• ${r.nodeId} — ${r.score}/100, ${r.reasons.join(", ")} (${r.action})`).join("\n")}` : "",
    incidents.length ? `\nIncidents:\n${incidents.map((i) => `• ${i.id} SEV${i.sev} — ${i.title} (${i.status})`).join("\n")}` : "",
    `\nWatch: ${state.alerts.filter((a) => !a.acked).length} unacked alerts.`,
  ]
    .filter(Boolean)
    .join("\n");

  const copy = () => {
    navigator.clipboard?.writeText(handoff).then(
      () => push({ kind: "success", title: "Brief copied", body: "Paste it in Slack. Sound like you slept." }),
      () => push({ kind: "error", title: "Copy failed" }),
    );
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-[85] bg-black/50" onClick={onClose} aria-hidden />
      <aside
        ref={trapRef}
        tabIndex={-1}
        className="fixed inset-y-0 right-0 z-[86] flex w-[560px] max-w-full flex-col border-l border-hairline-strong bg-raised shadow-2xl outline-none"
        role="dialog"
        aria-modal="true"
        aria-label="Shift brief"
      >
        <header className="flex items-start justify-between gap-3 border-b border-hairline p-4">
          <div>
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-sodium" />
              <span className="text-[14px] font-semibold">Shift brief</span>
              <span className="chip chip-muted">{generated} UTC</span>
            </div>
            <p className="mt-1 text-[10px] text-faint">Generated from state, not vibes. This is what you&apos;d send at 07:00.</p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-faint hover:bg-overlay hover:text-body" aria-label="Close brief">
            <X size={16} />
          </button>
        </header>

        <div className="scroll-y flex-1 p-4">
          <h2 className="text-[20px] font-semibold leading-snug tracking-tight">{headline}</h2>
          <div className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded border border-hairline bg-hairline">
            {[
              { l: "UTIL", v: `${state.kpis.utilization}%` },
              { l: "FREE", v: String(state.kpis.freeGpus) },
              { l: "P95", v: `${state.kpis.queueP95Min}m` },
              { l: "POWER", v: `${state.kpis.powerMW} MW` },
            ].map((s) => (
              <div key={s.l} className="bg-surface px-2 py-2">
                <div className="micro">{s.l}</div>
                <div className="mono mt-1 text-[13px]">{s.v}</div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <div className="section-label">TOP RISKS</div>
            {risks.length === 0 ? (
              <div className="rounded border border-hairline bg-surface px-3 py-3 text-[11px] text-faint">
                Nothing elevated. Quiet is not the same as healthy; check telemetry before you trust it.
              </div>
            ) : (
              <div className="space-y-1.5">
                {risks.map((r) => (
                  <Link key={r.nodeId} href={`/fleet?node=${encodeURIComponent(r.nodeId)}`} className="flex items-center gap-2 rounded border border-hairline bg-surface px-2.5 py-2 hover:border-hairline-strong hover:bg-raised">
                    <span className={`dot ${r.level === "critical" ? "dot-crit" : r.level === "elevated" ? "dot-warn" : "dot-info"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="mono truncate text-[10px]">{r.nodeId}</div>
                      <div className="truncate text-[9px] text-faint">{r.reasons.join(" · ")}</div>
                    </div>
                    <span className="mono text-[11px]">{r.score}</span>
                    <span className="text-[9px] text-faint">{r.action}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div>
              <div className="section-label">OPEN INCIDENTS</div>
              {incidents.length === 0 ? (
                <div className="text-[10px] text-faint">None. The board is clear.</div>
              ) : (
                incidents.slice(0, 3).map((i) => (
                  <Link key={i.id} href={`/incidents/${i.id}`} className="block border-b border-hairline py-1.5 last:border-0 hover:bg-raised">
                    <div className="flex items-center gap-1.5">
                      <span className={`dot ${i.sev <= 2 ? "dot-crit" : "dot-warn"}`} />
                      <span className="truncate text-[10px]">{i.title}</span>
                    </div>
                    <div className="mt-0.5 pl-3 text-[9px] text-faint">{i.id} · {i.status}</div>
                  </Link>
                ))
              )}
            </div>
            <div>
              <div className="section-label">QUEUE HEAD</div>
              {pending.length === 0 ? (
                <div className="text-[10px] text-faint">Empty. Enjoy it.</div>
              ) : (
                pending.map((j) => (
                  <Link key={j.id} href={`/jobs?job=${encodeURIComponent(j.id)}`} className="block border-b border-hairline py-1.5 last:border-0 hover:bg-raised">
                    <div className="truncate text-[10px]">{j.name}</div>
                    <div className="mt-0.5 text-[9px] text-faint">{j.teamId.toUpperCase()} · {j.gpus} GPUs · prio {j.priority}</div>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 rounded border border-[rgba(255,181,71,0.28)] bg-[rgba(255,181,71,0.04)] p-3">
            <div className="section-label">DO NEXT</div>
            <ol className="list-decimal space-y-1.5 pl-4 text-[10.5px] leading-relaxed text-muted">
              {worst && <li>{worst.action} on <Link className="text-sodium hover:underline" href={`/fleet?node=${encodeURIComponent(worst.nodeId)}`}>{worst.nodeId}</Link> — {worst.reasons[0]}.</li>}
              {pending[0] && <li>Explain the wait on <Link className="text-sodium hover:underline" href={`/jobs?job=${encodeURIComponent(pending[0].id)}`}>{pending[0].name}</Link> before someone asks.</li>}
              <li>Check the {state.alerts.filter((a) => !a.acked).length} unacked alerts and {incidents.length} open incident{incidents.length === 1 ? "" : "s"}.</li>
            </ol>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-hairline p-3">
          <span className="text-[9px] text-faint">Markdown / Slack-ready</span>
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
            <button className="btn btn-primary btn-sm" onClick={copy}><Clipboard size={12} /> Copy brief</button>
          </div>
        </footer>
      </aside>
    </>
  );
}
