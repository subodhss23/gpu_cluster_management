"use client";

import { useMemo, useState } from "react";
import { Download, Users } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, Panel, ProgressBar } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { TEAMS } from "@/lib/data/world";
import { cn, fmtMoney, fmtNumber } from "@/lib/utils";

export default function TeamsPage() {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [requests, setRequests] = useState([
    { id: 1, team: "PRISM", gpus: 128, hours: 48, reason: "video encoder v4 needs a bigger window" },
    { id: 2, team: "ORACLE", gpus: 64, hours: 12, reason: "research sweep, preemptible" },
  ]);

  const chargeback = useMemo(
    () =>
      TEAMS.filter((t) => t.id !== "lattice").map((t) => {
        const jobs = state.jobs.filter((j) => j.teamId === t.id && j.state === "running");
        const gpus = jobs.reduce((a, j) => a + j.gpus, 0);
        const hours = 24;
        const cost = gpus * t.ratePerGpuHour * hours;
        return { team: t, gpus, cost };
      }),
    [state.jobs, state.version],
  );

  const csv = () => {
    const rows = [["team", "quota", "running_gpus", "rate_per_gpu_hour", "daily_cost_usd"]];
    for (const c of chargeback) rows.push([c.team.name, String(c.team.quotaGpus), String(c.gpus), String(c.team.ratePerGpuHour), c.cost.toFixed(2)]);
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "goodput-chargeback.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    push({ kind: "success", title: "CSV downloaded", body: "Chargeback for the current sim day." });
  };

  return (
    <>
      <PageHeader
        title="Teams & Quotas"
        description="Who is using the fleet, who is over, and what it costs. The scheduler enforces the quota; you explain it."
        meta={<Chip tone="info">1.11× OVERSUBSCRIBED</Chip>}
        actions={<button className="btn btn-secondary btn-sm" onClick={csv}><Download size={13} /> Chargeback CSV</button>}
      />

      <div className="grid gap-3 lg:grid-cols-3">
        {TEAMS.filter((t) => t.id !== "lattice").map((t) => {
          const running = state.jobs.filter((j) => j.teamId === t.id && j.state === "running");
          const gpus = running.reduce((a, j) => a + j.gpus, 0);
          const pct = Math.round((gpus / t.quotaGpus) * 100);
          const edit = edits[t.id] ?? t.quotaGpus;
          return (
            <Card key={t.id} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold">{t.name}</span>
                    <span className={cn("chip", pct > 100 ? "chip-crit" : pct > 85 ? "chip-warn" : "chip-muted")}>{pct}%</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-faint">{t.mission}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[16px]">{gpus}<span className="text-[10px] text-faint">/{t.quotaGpus}</span></div>
                  <div className="micro mt-0.5">GPUS NOW</div>
                </div>
              </div>
              <ProgressBar value={Math.min(100, pct)} tone={pct > 100 ? "crit" : pct > 85 ? "sodium" : "ok"} className="mt-3" />
              <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                <div><div className="text-faint">Priority</div><div className="mono">{t.priority}</div></div>
                <div><div className="text-faint">Rate</div><div className="mono">${t.ratePerGpuHour.toFixed(2)}</div></div>
                <div><div className="text-faint">Jobs</div><div className="mono">{running.length}</div></div>
              </div>
              <div className="mt-3 flex items-end gap-2 border-t border-hairline pt-3">
                <label className="flex-1">
                  <span className="label">Quota</span>
                  <input
                    type="number"
                    min={0}
                    max={2048}
                    step={32}
                    value={edit}
                    onChange={(e) => setEdits((v) => ({ ...v, [t.id]: Number(e.target.value) }))}
                    className="input mono h-8"
                  />
                </label>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    engine.setTeamQuota(t.id, edit);
                    push({ kind: "success", title: `${t.name} quota set to ${edit}`, body: "Capacity planning will feel this on the next scheduler tick." });
                  }}
                >
                  Apply
                </button>
              </div>
              <div className="mt-2 text-[9px] text-faint">on call: {t.onCall.primary} · secondary {t.onCall.secondary}</div>
            </Card>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-12 gap-3">
        <Panel className="col-7 max-[1100px]:col-span-12" title="Chargeback" meta="Current sim day · internal rate + power" bodyClassName="p-0">
          <table className="table">
            <thead>
              <tr><th>Team</th><th className="text-right">GPUs</th><th className="text-right">Rate</th><th className="text-right">Est. cost / day</th></tr>
            </thead>
            <tbody>
              {chargeback.map((c) => (
                <tr key={c.team.id}>
                  <td>{c.team.name}</td>
                  <td className="num">{fmtNumber(c.gpus)}</td>
                  <td className="num text-faint">${c.team.ratePerGpuHour.toFixed(2)}</td>
                  <td className="num">{fmtMoney(c.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="col-5 max-[1100px]:col-span-12" title="Quota requests" meta="Approve with your eyes open">
          <div className="space-y-2">
            {requests.length === 0 && <div className="text-[11px] text-faint">No requests. Suspicious. Somebody is about to ask for 512 GPUs by Slack.</div>}
            {requests.map((r) => (
              <div key={r.id} className="rounded border border-hairline bg-surface p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium">{r.team} · +{r.gpus} GPUs</span>
                  <span className="mono text-[10px] text-faint">{r.hours}h</span>
                </div>
                <p className="mt-1 text-[10px] text-faint">{r.reason}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const team = TEAMS.find((t) => t.name === r.team);
                      if (team) engine.setTeamQuota(team.id, team.quotaGpus + r.gpus);
                      setRequests((x) => x.filter((y) => y.id !== r.id));
                      push({ kind: "success", title: "Quota approved", body: `${r.team} gets ${r.gpus} more GPUs. Capacity page updated.` });
                    }}
                  >
                    Approve
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setRequests((x) => x.filter((y) => y.id !== r.id))}>Deny</button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="col-12" title="Fairshare, explained" meta="The part everyone gets wrong">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><Users size={12} className="text-sodium" /> Share, not lot</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">Fairshare tracks historical usage. A team that ran 1,024 GPUs for 19 days is owed priority until it catches up — that&apos;s why ATLAS gets the queue even when it looks greedy.</p>
            </div>
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><Users size={12} className="text-sodium" /> Deficit is a number</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">The score goes up when you&apos;re under your share and down when you&apos;re over. It is not a mood; it&apos;s arithmetic on usage.</p>
            </div>
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><Users size={12} className="text-sodium" /> Quota is a ceiling</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">Burst above quota is allowed only when capacity is idle and the scheduler is in a good mood. The 1.11× oversubscription is a bet that not everyone peaks at once.</p>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
