"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Ban, CircleSlash, Clock3, ListTree, Play, Plus, RotateCcw, Search, X } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { CLUSTERS, TEAMS, teamFor } from "@/lib/data/world";
import type { ClusterId, Job, PartitionId } from "@/lib/sim/types";
import { cn, fmtCountdown, fmtDuration, fmtNumber } from "@/lib/utils";

const PARTITIONS: { id: PartitionId; label: string; note: string }[] = [
  { id: "train-priority", label: "train-priority", note: "ATLAS/FORGE frontier runs" },
  { id: "train-standard", label: "train-standard", note: "Everyone else" },
  { id: "inference-prod", label: "inference-prod", note: "RELAY SLO" },
  { id: "research", label: "research", note: "Preemptible by design" },
  { id: "staging", label: "staging", note: "Burn-in" },
];

function reasonHelp(job: Job): string {
  if (job.state !== "pending") return `${job.phase} phase`;
  switch (job.reason) {
    case "Priority": return "Lower priority than the work currently holding the nodes.";
    case "QOSMaxGRES": return "The job asks for more GPUs than its QoS allows per job.";
    case "ReqNodeNotAvail": return "No node in the cluster satisfies the job's constraints.";
    case "Dependency": return "Waiting on a dependency job to finish.";
    case "Reservation": return "The cluster is holding capacity for a reservation.";
    default: return `Waiting for ${Math.ceil(job.gpus / 8)} free nodes in ${job.clusterId}.`;
  }
}

const STATE_TONE: Record<string, string> = {
  running: "chip-ok",
  pending: "chip-warn",
  completed: "chip-muted",
  failed: "chip-crit",
  preempted: "chip-info",
  cancelled: "chip-muted",
  requeued: "chip-info",
};

export default function JobsPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const params = useSearchParams();
  const [partition, setPartition] = useState<PartitionId | "all">("all");
  const [queueFilter, setQueueFilter] = useState<"all" | "running" | "pending">("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"detail" | "logs">("detail");
  const [submitOpen, setSubmitOpen] = useState(false);

  useEffect(() => {
    const id = params.get("job");
    if (!id) return;
    setPartition("all");
    setQueueFilter("all");
    setQuery("");
    setSelectedId(id);
  }, [params]);

  const jobs = useMemo(() => {
    const order: Record<string, number> = { running: 0, pending: 1 };
    return state.jobs
      .filter((j) => j.state === "running" || j.state === "pending")
      .filter((j) => partition === "all" || j.partition === partition)
      .filter((j) => queueFilter === "all" || j.state === queueFilter)
      .filter((j) => {
        const q = query.trim().toLowerCase();
        return !q || `${j.name} ${j.id} ${j.teamId}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (order[a.state] ?? 9) - (order[b.state] ?? 9) || b.priority - a.priority || a.submittedAt - b.submittedAt);
  }, [state.jobs, partition, queueFilter, query, state.version]);

  const selected = selectedId ? state.jobs.find((j) => j.id === selectedId) ?? null : jobs[0] ?? null;

  const running = state.jobs.filter((j) => j.state === "running");
  const pending = state.jobs.filter((j) => j.state === "pending");
  const preemptions = state.events.filter((e) => e.type === "job.preempted").length;

  return (
    <>
      <PageHeader
        title="Jobs & Queues"
        description="What's running, what's waiting, and the reason code that explains it. Preemption only after two hours; max lifetime seven days."
        meta={<span className="chip chip-warn">{pending.length} PENDING</span>}
        actions={
          <>
            <Link href="/capacity" className="btn btn-secondary btn-sm">Capacity</Link>
            <button className="btn btn-primary btn-sm" onClick={() => setSubmitOpen(true)}>
              <Plus size={13} /> Submit job
            </button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Running", v: String(running.length), s: `${fmtNumber(running.reduce((a, j) => a + j.gpus, 0))} GPUs` },
          { l: "Pending", v: String(pending.length), s: `p95 ${state.kpis.queueP95Min} min` },
          { l: "Queue demand", v: fmtNumber(pending.reduce((a, j) => a + j.gpus, 0)), s: "GPUs waiting" },
          { l: "Preemptions · session", v: String(preemptions), s: "after the 2h floor" },
        ].map((k) => (
          <Card key={k.l} className="p-3">
            <div className="stat-label">{k.l}</div>
            <div className="mono mt-1 text-[20px]">{k.v}</div>
            <div className="mt-0.5 text-[10px] text-faint">{k.s}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-12 grid min-w-0 grid-cols-12 gap-3 lg:col-span-9">
          <div className="col-span-12 min-w-0 lg:col-span-3">
            <Panel title="Partitions" meta="Scheduler queues" bodyClassName="p-2">
              <button
                onClick={() => setPartition("all")}
                className={cn("mb-0.5 flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[12px]", partition === "all" ? "bg-raised text-body" : "text-muted hover:bg-raised")}
              >
                <span>All partitions</span>
                <span className="mono text-[10px] text-faint">{running.length + pending.length}</span>
              </button>
              {PARTITIONS.map((p) => {
                const list = state.jobs.filter((j) => j.partition === p.id && (j.state === "running" || j.state === "pending"));
                return (
                  <button
                    key={p.id}
                    onClick={() => setPartition(p.id)}
                    className={cn("mb-0.5 flex w-full items-center justify-between rounded px-2 py-1.5 text-left", partition === p.id ? "bg-raised" : "hover:bg-raised")}
                  >
                    <span>
                      <span className="mono block text-[11px]">{p.label}</span>
                      <span className="block text-[9px] text-faint">{p.note}</span>
                    </span>
                    <span className="mono text-[10px] text-faint">{list.length}</span>
                  </button>
                );
              })}
            </Panel>

            <Panel className="mt-3" title="Fairshare" meta="Usage vs quota · running">
              <div className="space-y-2">
                {TEAMS.filter((t) => t.id !== "lattice").map((t) => {
                  const used = running.filter((j) => j.teamId === t.id).reduce((a, j) => a + j.gpus, 0);
                  const pct = Math.round((used / t.quotaGpus) * 100);
                  return (
                    <div key={t.id}>
                      <div className="flex justify-between text-[10px]">
                        <span className="text-muted">{t.name}</span>
                        <span className={cn("mono", pct > 100 ? "text-crit" : "text-faint")}>{used}/{t.quotaGpus}</span>
                      </div>
                      <div className="mt-1 h-1 overflow-hidden rounded bg-hairline">
                        <div className={cn("h-full", pct > 100 ? "bg-crit" : pct > 85 ? "bg-warn" : "bg-sodium")} style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>

          <Card className="col-span-12 overflow-hidden lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="text-[12px] font-semibold">{partition === "all" ? "All queues" : partition}</div>
                <div className="flex items-center rounded border border-hairline bg-surface p-0.5">
                  {(["all", "running", "pending"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setQueueFilter(f)}
                      className={cn("rounded-[2px] px-1.5 py-0.5 text-[10px] capitalize", queueFilter === f ? "bg-raised text-sodium" : "text-faint hover:text-body")}
                    >
                      {f} {f === "running" ? running.length : f === "pending" ? pending.length : running.length + pending.length}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 rounded border border-hairline bg-surface px-2">
                <Search size={11} className="text-faint" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter jobs…"
                  className="h-6 w-[120px] bg-transparent text-[11px] outline-none placeholder:text-faint"
                  aria-label="Filter jobs"
                />
              </div>
            </div>
            <div className="max-h-[calc(100dvh-360px)] overflow-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Job</th>
                    <th className="text-right">GPUs</th>
                    <th>State</th>
                    <th className="text-right">Prio</th>
                    <th className="text-right">Wait / run</th>
                    <th>Reason / phase</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((j) => {
                    const wait = (state.clockMs - j.submittedAt) / 60_000;
                    const run = j.startedAt ? (state.clockMs - j.startedAt) / 60_000 : 0;
                    return (
                      <tr
                        key={j.id}
                        tabIndex={0}
                        onClick={() => setSelectedId(j.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(j.id);
                          }
                        }}
                        className={cn("cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--sodium)]", selected?.id === j.id && "bg-[var(--overlay)]")}
                      >
                        <td>
                          <div className="max-w-[260px] truncate text-[11px] font-medium">{j.name}</div>
                          <div className="mono mt-0.5 text-[9px] text-faint">{j.id}</div>
                        </td>
                        <td className="num">{j.gpus}</td>
                        <td><span className={`chip ${STATE_TONE[j.state]}`}>{j.state}</span></td>
                        <td className="num">{j.priority}</td>
                        <td className="num text-muted">{j.state === "pending" ? `${Math.round(wait)}m` : fmtDuration(run)}</td>
                        <td className="text-[10px] text-faint" title={reasonHelp(j)}>
                          {j.state === "pending" ? j.reason ?? "Resources" : j.phase}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {jobs.length === 0 && <EmptyState title="Queue is empty" body="That has never happened. Screenshot it." />}
            </div>
          </Card>
        </div>

        <div className="col-span-12 min-w-0 lg:col-span-3">
          {selected ? (
            <JobDetail job={selected} tab={tab} setTab={setTab} />
          ) : (
            <Card className="p-4 text-[11px] text-faint">Select a job.</Card>
          )}
        </div>
      </div>

      {submitOpen && <SubmitDialog onClose={() => setSubmitOpen(false)} />}
    </>
  );
}

function JobDetail({ job, tab, setTab }: { job: Job; tab: "detail" | "logs"; setTab: (t: "detail" | "logs") => void }) {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const team = teamFor(job.teamId);
  const run = job.startedAt ? (state.clockMs - job.startedAt) / 60_000 : 0;
  const wait = (state.clockMs - job.submittedAt) / 60_000;
  const checkpointAge = job.lastCheckpointAt ? (state.clockMs - job.lastCheckpointAt) / 60_000 : 0;
  const remaining = Math.max(0, job.walltimeMin - run);
  const cluster = CLUSTERS.find((c) => c.id === job.clusterId);

  const act = (kind: "requeue" | "preempt" | "cancel") => {
    if (kind === "requeue") {
      engine.requeueJob(job.id);
      push({ kind: "success", title: "Job requeued", body: `${job.name} will restart from its last checkpoint.` });
    } else if (kind === "preempt") {
      engine.preemptJob(job.id);
      push({ kind: "warn", title: "Job preempted", body: `${job.name} was pushed back into the queue.` });
    } else {
      engine.cancelJob(job.id);
      push({ kind: "warn", title: "Job cancelled", body: `${job.name} will not restart.` });
    }
  };

  return (
    <Panel
      titleWrap
      title={<span className="mono text-[11px]">{job.id}</span>}
      meta={`${team.name} · ${cluster?.code ?? job.clusterId}`}
      actions={<span className={`chip ${STATE_TONE[job.state]}`}>{job.state}</span>}
      bodyClassName="p-3"
    >
      <div className="flex border-b border-hairline pb-2">
        {(["detail", "logs"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("px-2 py-1 text-[11px] capitalize", tab === t ? "text-body" : "text-faint")}>
            {t}
          </button>
        ))}
      </div>

      {tab === "detail" ? (
        <div className="mt-3 space-y-3">
          <div>
            <div className="text-[13px] font-medium leading-snug">{job.name}</div>
            <div className="mt-0.5 text-[10px] text-faint">{job.partition} · priority {job.priority} · {job.preemptible ? "preemptible" : "non-preemptible"}</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Kv k="GPUs" v={`${job.gpus} · ${job.nodeCount} nodes`} />
            <Kv k="Runtime" v={job.state === "running" ? fmtDuration(run) : "—"} />
            <Kv k="Wait" v={fmtDuration(wait)} />
            <Kv k="Checkpoint" v={job.state === "running" ? `${Math.round(checkpointAge)}m old` : "—"} warn={checkpointAge > job.checkpointIntervalMin * 1.5} />
            <Kv k="Goodput" v={`${(job.goodput * 100).toFixed(0)}%`} />
            <Kv k="MFU" v={`${(job.mfu * 100).toFixed(0)}%`} />
            <Kv k="Restarts" v={String(job.restartCount)} warn={job.restartCount > 0} />
            <Kv k="ETA" v={fmtCountdown(remaining * 60_000)} />
          </div>

          {job.state === "pending" && (
            <div className="rounded border border-[rgba(255,181,71,0.3)] bg-[rgba(255,181,71,0.04)] px-2 py-1.5 text-[10px] leading-relaxed text-warn">
              {reasonHelp(job)}
            </div>
          )}

          {job.failure && (
            <div className="rounded border border-[rgba(255,93,93,0.3)] bg-[rgba(255,93,93,0.05)] px-2 py-1.5 text-[10px] text-crit">
              {job.failure.kind}: {job.failure.detail}
            </div>
          )}

          <div>
            <div className="micro mb-1">Gang allocation</div>
            <div className="space-y-1">
              {job.allocation.slice(0, 6).map((a) => (
                <div key={a.nodeId} className="flex items-center gap-2">
                  <span className="mono w-[92px] truncate text-[9px] text-faint">{a.nodeId}</span>
                  <div className="flex gap-[2px]">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <span key={i} className={cn("h-2 w-2 rounded-[1px]", a.gpuIndices.includes(i) ? "bg-sodium" : "bg-[var(--cell-faint)]")} />
                    ))}
                  </div>
                </div>
              ))}
              {job.allocation.length > 6 && <div className="text-[9px] text-faint">+{job.allocation.length - 6} more nodes</div>}
              {job.allocation.length === 0 && <div className="text-[10px] text-faint">Not allocated. Waiting on {job.reason ?? "resources"}.</div>}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
            {job.state === "running" && (
              <>
                <button className="btn btn-secondary btn-sm" onClick={() => act("requeue")}><RotateCcw size={11} /> Requeue</button>
                <button className="btn btn-ghost btn-sm" onClick={() => act("preempt")}><CircleSlash size={11} /> Preempt</button>
              </>
            )}
            <button className="btn btn-danger btn-sm" onClick={() => act("cancel")}><Ban size={11} /> Cancel</button>
          </div>
        </div>
      ) : (
        <div className="mono mt-3 space-y-1 text-[10px] leading-relaxed text-muted">
          <div className="text-faint"># synthetic scheduler log</div>
          <div>[00:00] submitted · {job.gpus} gpus · prio {job.priority}</div>
          {job.startedAt && <div>[00:01] allocated {job.nodeCount} nodes on {cluster?.code}</div>}
          <div>[00:02] warmup · cuda init · nccl ring build</div>
          <div>[00:08] compute · step 0 · loss 2.41</div>
          <div>[00:19] checkpoint write · 380 GB · 47 s</div>
          <div>[00:42] compute · mfu {(job.mfu * 100).toFixed(1)}%</div>
          {job.restartCount > 0 && <div className="text-warn">[restart {job.restartCount}] requeued after node failure</div>}
          <div className="text-faint">… {Math.round(run)} minutes elapsed</div>
        </div>
      )}
    </Panel>
  );
}

function Kv({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div className="rounded border border-hairline bg-surface px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-wide text-faint">{k}</div>
      <div className={cn("mono mt-0.5 text-[11px]", warn ? "text-warn" : "text-body")}>{v}</div>
    </div>
  );
}

function SubmitDialog({ onClose }: { onClose: () => void }) {
  const { engine } = useSim();
  const { push } = useToast();
  const [name, setName] = useState("atlas-scratch-run");
  const [teamId, setTeamId] = useState("atlas");
  const [clusterId, setClusterId] = useState<ClusterId>("potomac-bullrun");
  const [gpus, setGpus] = useState(32);
  const [walltime, setWalltime] = useState(120);
  const [preemptible, setPreemptible] = useState(false);
  const state = useSimState();
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const needed = Math.ceil(gpus / 8);
  const idle = state.nodes.filter((n) => n.clusterId === clusterId && n.state === "idle").length;
  const estimate = idle >= needed ? "now" : `~${Math.max(5, (needed - idle) * 7)} min`;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Submit job">
      <div ref={trapRef} tabIndex={-1} className="w-[520px] max-w-full rounded-lg border border-hairline-strong bg-raised p-5 shadow-2xl outline-none">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Submit a job</h2>
          <button onClick={onClose} className="rounded p-1 text-faint hover:bg-overlay hover:text-body" aria-label="Close"><X size={15} /></button>
        </div>
        <p className="mt-1 text-[11px] text-faint">The scheduler will give you a spot. It will not be the spot you wanted.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="col-span-2">
            <span className="label">Job name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span className="label">Team</span>
            <select className="select" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              {TEAMS.filter((t) => t.id !== "lattice").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Cluster</span>
            <select className="select" value={clusterId} onChange={(e) => setClusterId(e.target.value as ClusterId)}>
              {CLUSTERS.filter((c) => c.id !== "potomac-staging").map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
          </label>
          <label>
            <span className="label">GPUs</span>
            <select className="select" value={gpus} onChange={(e) => setGpus(Number(e.target.value))}>
              {[8, 16, 32, 64, 128, 256, 512].map((g) => <option key={g} value={g}>{g} GPUs ({g / 8} nodes)</option>)}
            </select>
          </label>
          <label>
            <span className="label">Walltime (min)</span>
            <input className="input mono" type="number" min={15} max={10080} value={walltime} onChange={(e) => setWalltime(Number(e.target.value))} />
          </label>
          <label className="col-span-2 flex items-center gap-2 text-[11px] text-muted">
            <input type="checkbox" checked={preemptible} onChange={(e) => setPreemptible(e.target.checked)} />
            Preemptible (research-style; can be pushed back after 2h)
          </label>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded border border-hairline bg-surface px-2 py-1.5">
            <div className="micro">Est. start</div>
            <div className="mono mt-0.5 text-[12px] text-body">{estimate}</div>
          </div>
          <div className="rounded border border-hairline bg-surface px-2 py-1.5">
            <div className="micro">Idle nodes</div>
            <div className="mono mt-0.5 text-[12px] text-body">{idle} / {needed}</div>
          </div>
          <div className="rounded border border-hairline bg-surface px-2 py-1.5">
            <div className="micro">Priority</div>
            <div className="mono mt-0.5 text-[12px] text-body">{teamFor(teamId).priority}</div>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              const job = engine.submitJob({ name, teamId, clusterId, gpus, walltimeMin: walltime, preemptible });
              push({ kind: "success", title: "Job submitted", body: `${job.name} · ${gpus} GPUs · waiting on resources.` });
              onClose();
            }}
          >
            <Play size={13} /> Submit
          </button>
        </div>
      </div>
    </div>
  );
}
