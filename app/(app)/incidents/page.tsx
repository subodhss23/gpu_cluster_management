"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CircleCheck, Clock3, Siren } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { useSimState, severityTone } from "@/components/providers";
import { fmtAgo, fmtDuration } from "@/lib/utils";
import type { Incident, IncidentStatus } from "@/lib/sim/types";

const COLUMNS: { status: IncidentStatus; label: string; blurb: string }[] = [
  { status: "open", label: "Open", blurb: "No owner yet. This is the pager." },
  { status: "acknowledged", label: "Acknowledged", blurb: "Someone is looking. Doesn't mean fixed." },
  { status: "mitigated", label: "Mitigated", blurb: "Impact contained. Root cause still open." },
  { status: "resolved", label: "Resolved", blurb: "Postmortem drafted. Learn from it." },
];

export default function IncidentsPage() {
  const state = useSimState();
  const [sev, setSev] = useState<"all" | "SEV1" | "SEV2" | "SEV3" | "SEV4">("all");
  const [query, setQuery] = useState("");
  const visible = state.incidents.filter((i) => {
    if (sev !== "all" && `SEV${i.sev}` !== sev) return false;
    const q = query.trim().toLowerCase();
    return !q || `${i.id} ${i.title}`.toLowerCase().includes(q);
  });

  return (
    <>
      <PageHeader
        title="Incidents"
        description="Severity, blast radius, mitigation, comms, postmortem. The work is not over when the alert stops."
        meta={<span className="chip chip-warn">{state.incidents.filter((i) => i.status !== "resolved").length} ACTIVE</span>}
        actions={<Link href="/runbooks" className="btn btn-secondary btn-sm">Runbooks</Link>}
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(["all", "SEV1", "SEV2", "SEV3", "SEV4"] as const).map((s) => (
          <button key={s} onClick={() => setSev(s)} className={s === sev ? "chip chip-sodium" : "chip chip-muted"}>
            {s === "all" ? "All severities" : s}
          </button>
        ))}
        <div className="ml-auto w-[220px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search incidents…"
            className="input h-7 text-[11px]"
            aria-label="Search incidents"
          />
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {COLUMNS.map((c) => {
          const list = visible.filter((i) => i.status === c.status);
          return (
            <Card key={c.status} className="p-3">
              <div className="flex items-center justify-between">
                <span className="stat-label">{c.label}</span>
                <span className={`dot ${c.status === "open" ? "dot-crit" : c.status === "acknowledged" ? "dot-warn" : c.status === "mitigated" ? "dot-info" : "dot-ok"}`} />
              </div>
              <div className="mono mt-1 text-[20px]">{list.length}</div>
              <div className="mt-0.5 text-[10px] text-faint">{c.blurb}</div>
            </Card>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            title="No incidents match"
            body="Clear the severity filter or search a different term."
            action={<button className="btn btn-secondary btn-sm" onClick={() => { setSev("all"); setQuery(""); }}>Clear filters</button>}
          />
        </Card>
      ) : (
      <div className="grid gap-3 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const list = state.incidents.filter((i) => i.status === col.status);
          return (
            <Panel key={col.status} title={col.label} meta={`${list.length} incident${list.length === 1 ? "" : "s"}`} bodyClassName="p-2">
              <div className="space-y-2">
                {list.length === 0 && (
                  <div className="rounded border border-dashed border-hairline px-3 py-6 text-center text-[10px] text-faint">
                    {col.status === "open" ? "All clear. Go read a runbook; it's the only way this stays true." : "Nothing here."}
                  </div>
                )}
                {list.map((inc) => (
                  <IncidentCard key={inc.id} inc={inc} now={state.clockMs} />
                ))}
              </div>
            </Panel>
          );
        })}
      </div>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Alert inbox" meta="Unacked first · grouped by failure domain" bodyClassName="p-0">
          {state.alerts.filter((a) => !a.acked).length === 0 ? (
            <EmptyState title="Inbox zero" body="Either you're good, or the exporters are lying." />
          ) : (
            <div className="max-h-[300px] overflow-y-auto">
              {state.alerts
                .filter((a) => !a.acked)
                .slice(0, 8)
                .map((a) => (
                  <div key={a.id} className="flex items-start gap-3 border-b border-hairline px-3 py-2 last:border-0">
                    <Siren size={13} className={a.severity === "SEV1" || a.severity === "SEV2" ? "mt-0.5 text-warn" : "mt-0.5 text-info"} />
                    <div className="min-w-0">
                      <Link href={a.incidentId ? `/incidents/${a.incidentId}` : "/incidents"} className="truncate text-[11px] font-medium hover:underline">{a.title}</Link>
                      <div className="mono mt-0.5 text-[9px] text-faint">{a.entityId} · {a.signal} · {fmtAgo(a.t, state.clockMs)} ago</div>
                    </div>
                    <Chip tone={severityTone(a.severity)} className="ml-auto shrink-0">{a.severity}</Chip>
                  </div>
                ))}
            </div>
          )}
        </Panel>

        <Panel title="On call" meta="Week 11 · 2031-03-10 → 2031-03-17">
          <div className="space-y-3 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-muted">Primary</span>
              <span className="font-medium">You · M-88214</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Secondary</span>
              <span>Dana Okonkwo</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Manager</span>
              <span>Priya Raghavan</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Escalation</span>
              <span className="mono text-[10px]">LATTICE → hardware</span>
            </div>
            <div className="rounded border border-hairline bg-surface px-3 py-2 text-[10px] leading-relaxed text-faint">
              Ack target: 5 minutes. SEV1 page: 5 minutes. Do not go silent for more than 15 minutes on a SEV1; a bad
              update beats no update.
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

function IncidentCard({ inc, now }: { inc: Incident; now: number }) {
  const last = inc.timeline[inc.timeline.length - 1];
  return (
    <Link href={`/incidents/${inc.id}`} className="block rounded border border-hairline bg-surface p-3 transition-colors hover:border-hairline-strong hover:bg-raised">
      <div className="flex items-center justify-between gap-2">
        <span className="mono text-[9px] text-faint">{inc.id}</span>
        <Chip tone={inc.sev === 1 ? "crit" : inc.sev === 2 ? "warn" : inc.sev === 3 ? "info" : "muted"}>SEV{inc.sev}</Chip>
      </div>
      <div className="mt-1.5 text-[11px] font-medium leading-snug">{inc.title}</div>
      <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[9px] text-faint">
        <span className="flex items-center gap-1"><Clock3 size={9} /> {fmtAgo(inc.openedAt, now)}</span>
        <span>· {inc.affected.gpus} GPUs</span>
        <span>· {inc.affected.nodes.length} nodes</span>
        {inc.status === "resolved" && <span className="flex items-center gap-1 text-ok"><CircleCheck size={9} /> {inc.resolvedAt ? fmtDuration((inc.resolvedAt - inc.openedAt) / 60_000) : ""}</span>}
      </div>
      {last && <div className="mt-2 line-clamp-2 border-t border-hairline pt-1.5 text-[9px] leading-relaxed text-faint">{last.text}</div>}
      <div className="mt-1 flex items-center gap-1 text-[9px] text-sodium">Open room <ArrowUpRight size={9} /></div>
    </Link>
  );
}
