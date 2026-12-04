"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, CircleCheck, Clock3, Copy, Radio, Send, Siren } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { useSim, useSimState, useToast, severityTone } from "@/components/providers";
import { getRunbook } from "@/lib/data/runbooks";
import { cn, fmtAgo, fmtClock, fmtDuration } from "@/lib/utils";
import { useFocusTrap } from "@/lib/use-focus-trap";

function runbooksFor(signal: string): string[] {
  const s = signal.toLowerCase();
  if (s.includes("xid 79")) return ["xid-79"];
  if (s.includes("xid 48")) return ["xid-48", "ecc-sbe-storm"];
  if (s.includes("xid 74")) return ["xid-74"];
  if (s.includes("xid 63") || s.includes("row remap")) return ["row-remap"];
  if (s.includes("temperature") || s.includes("thermal")) return ["thermal-excursion"];
  if (s.includes("ib link")) return ["ib-link-flap", "rail-failure"];
  if (s.includes("checkpoint")) return ["checkpoint-storm"];
  if (s.includes("queue")) return ["queue-starvation"];
  return ["nccl-timeout"];
}

export default function IncidentRoomPage() {
  const params = useParams<{ id: string }>();
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const inc = state.incidents.find((i) => i.id === params.id);
  const [note, setNote] = useState("");
  const [comms, setComms] = useState("");
  const [resolveOpen, setResolveOpen] = useState(false);
  const resolveTrap = useFocusTrap<HTMLDivElement>(resolveOpen, () => setResolveOpen(false));

  if (!inc) {
    return (
      <>
        <PageHeader title="Incident not found" description="That incident isn't in the fleet. It may have been resolved in another session." />
        <Card>
          <EmptyState title="Nothing here" body="Head back to the incident board." action={<Link href="/incidents" className="btn btn-secondary btn-sm">All incidents</Link>} />
        </Card>
      </>
    );
  }

  const alerts = state.alerts.filter((a) => inc.alertIds.includes(a.id));
  const signal = alerts[0]?.signal ?? "Incident";
  const runbooks = runbooksFor(signal);
  const lastComms = [...inc.timeline].reverse().find((t) => t.kind === "comms");

  return (
    <>
      <div className="mb-3">
        <Link href="/incidents" className="inline-flex items-center gap-1 text-[11px] text-faint hover:text-body">
          <ArrowLeft size={12} /> All incidents
        </Link>
      </div>

      <PageHeader
        title={inc.title}
        description={`${inc.id} · opened ${fmtClock(inc.openedAt)} UTC · owner ${inc.owner}`}
        meta={
          <>
            <Chip tone={inc.sev === 1 ? "crit" : inc.sev === 2 ? "warn" : inc.sev === 3 ? "info" : "muted"}>SEV{inc.sev}</Chip>
            <Chip tone={inc.status === "resolved" ? "ok" : inc.status === "mitigated" ? "info" : inc.status === "acknowledged" ? "warn" : "crit"}>{inc.status.toUpperCase()}</Chip>
          </>
        }
        actions={
          <>
            {inc.status === "open" && (
              <button className="btn btn-secondary btn-sm" onClick={() => { engine.acknowledgeIncident(inc.id); push({ kind: "success", title: "Incident acknowledged", body: "Owner: you. Clock is running." }); }}>
                Acknowledge
              </button>
            )}
            {inc.status !== "resolved" && inc.status !== "mitigated" && (
              <button className="btn btn-secondary btn-sm" onClick={() => { engine.mitigateIncident(inc.id); push({ kind: "info", title: "Marked mitigated", body: "Impact contained. Root cause still open." }); }}>
                Mitigate
              </button>
            )}
            {inc.status !== "resolved" && (
              <button className="btn btn-primary btn-sm" onClick={() => setResolveOpen(true)}>
                <Check size={13} /> Resolve
              </button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-12 space-y-3 lg:col-span-8">
          <Panel title="Timeline" meta="Append-only · auto events + your notes + comms" actions={<span className="mono text-[10px] text-faint">{fmtDuration((state.clockMs - inc.openedAt) / 60_000)} open</span>} bodyClassName="p-0">
            <div className="max-h-[420px] overflow-y-auto p-4">
              <div className="relative border-l border-hairline pl-4">
                {inc.timeline.map((t, i) => (
                  <div key={i} className="relative pb-4 last:pb-0">
                    <span
                      className={cn(
                        "absolute -left-[21px] top-1 h-2 w-2 rounded-full border",
                        t.kind === "auto" ? "border-crit bg-crit" : t.kind === "action" ? "border-sodium bg-sodium" : t.kind === "comms" ? "border-info bg-info" : "border-hairline-strong bg-raised",
                      )}
                    />
                    <div className="flex items-baseline gap-2">
                      <span className="mono text-[9px] text-faint">{fmtClock(t.t).slice(11, 16)}</span>
                      <span className="text-[10px] uppercase tracking-wide text-faint">{t.kind} · {t.actor}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-hairline p-3">
              <div className="flex gap-2">
                <input
                  className="input"
                  placeholder="Add a timestamped note…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && note.trim()) {
                      engine.sendComms(inc.id, note.trim());
                      setNote("");
                    }
                  }}
                />
                <button
                  className="btn btn-secondary"
                  disabled={!note.trim()}
                  onClick={() => {
                    engine.sendComms(inc.id, note.trim());
                    setNote("");
                  }}
                >
                  <Send size={13} /> Add
                </button>
              </div>
            </div>
          </Panel>

          <div className="grid gap-3 md:grid-cols-2">
            <Panel title="Signals" meta="The evidence, not the story">
              <div className="space-y-2">
                {alerts.map((a) => {
                  const gpu = state.gpus.find((g) => g.id === a.entityId);
                  const node = state.nodes.find((n) => n.id === a.entityId);
                  return (
                    <div key={a.id} className="rounded border border-hairline bg-surface p-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium">{a.signal}</span>
                        <Chip tone={severityTone(a.severity)}>{a.severity}</Chip>
                      </div>
                      <div className="mt-1 text-[10px] text-faint">{a.detail}</div>
                      {gpu && (
                        <div className="mono mt-2 grid grid-cols-3 gap-1 text-[9px] text-muted">
                          <span>temp {gpu.tempC}°C</span>
                          <span>util {gpu.utilPct}%</span>
                          <span>pwr {gpu.powerW}W</span>
                          <span>sbe {gpu.eccSbe}</span>
                          <span>dbe {gpu.eccDbe}</span>
                          <span>xid {gpu.xidLast ?? "—"}</span>
                        </div>
                      )}
                      {node && (
                        <div className="mono mt-2 grid grid-cols-3 gap-1 text-[9px] text-muted">
                          <span>inlet {node.inletC}°C</span>
                          <span>pwr {node.powerKW}kW</span>
                          <span>fan {node.fanRpm}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {alerts.length === 0 && <EmptyState title="No linked alerts" body="This incident was opened manually. The timeline is your evidence." />}
              </div>
            </Panel>

            <Panel title="Comms" meta="Short, specific, no heroics">
              {lastComms ? (
                <div className="rounded border border-hairline bg-surface p-3 text-[11px] leading-relaxed text-muted">
                  <div className="mono mb-1 text-[9px] text-faint">{fmtClock(lastComms.t).slice(11, 16)} UTC · status update</div>
                  {lastComms.text}
                </div>
              ) : (
                <p className="text-[11px] text-faint">No status update sent yet. On a SEV1, silence is a failure mode.</p>
              )}
              <textarea
                className="textarea mt-3"
                rows={3}
                placeholder="Impact, current status, ETA, next update. Four lines beats four paragraphs."
                value={comms}
                onChange={(e) => setComms(e.target.value)}
              />
              <div className="mt-2 flex justify-between">
                <span className="text-[9px] text-faint">Sent to the incident timeline.</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={!comms.trim()}
                  onClick={() => {
                    engine.sendComms(inc.id, comms.trim());
                    push({ kind: "success", title: "Status update sent", body: "The timeline has it. So does the handoff." });
                    setComms("");
                  }}
                >
                  <Send size={12} /> Send update
                </button>
              </div>
            </Panel>
          </div>
        </div>

        <div className="col-span-12 space-y-3 lg:col-span-4">
          <Panel title="Blast radius" meta="Computed from allocation">
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: "GPUs", v: inc.affected.gpus },
                { l: "Nodes", v: inc.affected.nodes.length },
                { l: "Jobs", v: inc.affected.jobs.length },
                { l: "Teams", v: inc.affected.teams.length },
              ].map((s) => (
                <div key={s.l} className="rounded border border-hairline bg-surface p-2.5">
                  <div className="micro">{s.l}</div>
                  <div className="mono mt-1 text-[18px]">{s.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1.5">
              {inc.affected.nodes.slice(0, 8).map((n) => (
                <div key={n} className="mono flex items-center gap-2 text-[10px] text-muted"><Radio size={9} className="text-faint" /> {n}</div>
              ))}
              {inc.affected.nodes.length > 8 && <div className="text-[9px] text-faint">+{inc.affected.nodes.length - 8} more</div>}
            </div>
            {inc.affected.teams.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {inc.affected.teams.map((t) => <span key={t} className="chip chip-muted">{t.toUpperCase()}</span>)}
              </div>
            )}
          </Panel>

          <Panel title="Runbooks" meta="Procedure beats improvisation">
            <div className="space-y-2">
              {runbooks.map((slug) => {
                const rb = getRunbook(slug);
                if (!rb) return null;
                return (
                  <Link key={slug} href={`/runbooks/${slug}`} className="block rounded border border-hairline bg-surface p-2.5 hover:border-hairline-strong hover:bg-raised">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium">{rb.title}</span>
                      <Chip tone={rb.severity === "SEV1" ? "crit" : rb.severity === "SEV2" ? "warn" : "info"}>{rb.severity}</Chip>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[9px] leading-relaxed text-faint">{rb.summary}</p>
                  </Link>
                );
              })}
            </div>
          </Panel>

          {inc.status === "resolved" && inc.postmortem && (
            <Panel title="Postmortem draft" meta="Editable in a real system" actions={<button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(inc.postmortem ?? ""); push({ kind: "success", title: "Postmortem copied" }); }}><Copy size={11} /> Copy</button>}>
              <pre className="max-h-[320px] overflow-y-auto whitespace-pre-wrap font-mono text-[9px] leading-relaxed text-muted">{inc.postmortem}</pre>
            </Panel>
          )}

          <Card className="p-3">
            <div className="flex items-center gap-2 text-[10px] text-faint">
              <Clock3 size={12} />
              MTTR target: 30 min for SEV2, 15 min to ack. This one is {fmtDuration((state.clockMs - inc.openedAt) / 60_000)} old.
            </div>
          </Card>
        </div>
      </div>

      {resolveOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Resolve incident">
          <div ref={resolveTrap} tabIndex={-1} className="w-[520px] max-w-full rounded-lg border border-hairline-strong bg-raised p-5 outline-none">
            <div className="flex items-center gap-2">
              <CircleCheck size={16} className="text-ok" />
              <h2 className="text-[15px] font-semibold">Resolve {inc.id}</h2>
            </div>
            <p className="mt-2 text-[11px] text-muted">Write what you verified and what you changed. This becomes the postmortem.</p>
            <textarea className="textarea mt-3" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Root cause, mitigation, follow-up…" />
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setResolveOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={!note.trim()}
                onClick={() => {
                  engine.resolveIncident(inc.id, note.trim());
                  push({ kind: "success", title: "Incident resolved", body: "Postmortem drafted. The handoff will include it." });
                  setResolveOpen(false);
                  setNote("");
                }}
              >
                Resolve + draft postmortem
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
