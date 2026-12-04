"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clipboard, Lock, Search } from "lucide-react";
import { Card, Chip, EmptyState, Panel } from "@/components/ui";
import { PageHeader } from "@/components/shell";
import type { Runbook } from "@/lib/data/runbooks";
import { XID_BY_CODE } from "@/lib/data/xids";
import { useSim, useToast } from "@/components/providers";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/auth/types";

export type RunbookCard = Pick<Runbook, "slug" | "title" | "domain" | "severity" | "summary" | "free" | "updatedAt">;

const DOMAIN_LABEL: Record<string, string> = {
  gpu: "GPU",
  fabric: "Fabric",
  storage: "Storage",
  scheduler: "Scheduler",
  facility: "Facility",
};

export function RunbooksLibrary({ runbooks, plan }: { runbooks: RunbookCard[]; plan: Plan }) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string>("all");
  const [freeOnly, setFreeOnly] = useState(false);

  const filtered = useMemo(
    () =>
      runbooks.filter((r) => {
        if (domain !== "all" && r.domain !== domain) return false;
        if (freeOnly && !r.free) return false;
        const q = query.toLowerCase();
        return !q || `${r.title} ${r.summary} ${r.domain}`.toLowerCase().includes(q);
      }),
    [runbooks, query, domain, freeOnly],
  );

  return (
    <>
      <PageHeader
        title="Runbooks"
        description="Procedure beats improvisation. Eighteen runbooks, six free. Written for the console, not for a wiki nobody reads."
        meta={<Chip tone="muted">{runbooks.length} RUNBOOKS</Chip>}
        actions={<Link href="/incidents" className="btn btn-secondary btn-sm">Incidents</Link>}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded border border-hairline bg-surface px-2">
          <Search size={13} className="text-faint" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search symptoms, XIDs, domains…" className="h-7 w-[260px] bg-transparent text-[12px] outline-none placeholder:text-faint" aria-label="Search runbooks" />
        </div>
        <button onClick={() => setDomain("all")} className={cn("chip", domain === "all" ? "chip-sodium" : "chip-muted")}>All</button>
        {Object.entries(DOMAIN_LABEL).map(([d, label]) => (
          <button key={d} onClick={() => setDomain(d)} className={cn("chip", domain === d ? "chip-info" : "chip-muted")}>{label}</button>
        ))}
        <button onClick={() => setFreeOnly((v) => !v)} className={cn("chip", freeOnly ? "chip-ok" : "chip-muted")}>Free only</button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((r) => {
          const locked = !r.free && plan === "free";
          return (
            <Link key={r.slug} href={`/runbooks/${r.slug}`} className="card flex flex-col p-4 transition-colors hover:border-hairline-strong hover:bg-raised">
              <div className="flex items-center justify-between">
                <span className="chip chip-muted">{DOMAIN_LABEL[r.domain]}</span>
                <div className="flex items-center gap-1.5">
                  <Chip tone={r.severity === "SEV1" ? "crit" : r.severity === "SEV2" ? "warn" : "info"}>{r.severity}</Chip>
                  {r.free ? <Chip tone="ok">FREE</Chip> : locked ? <Lock size={11} className="text-faint" /> : null}
                </div>
              </div>
              <h3 className="mt-3 text-[12px] font-semibold leading-snug">{r.title}</h3>
              <p className="mt-1 line-clamp-3 flex-1 text-[10.5px] leading-relaxed text-faint">{r.summary}</p>
              <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2 text-[9px] text-faint">
                <span>updated {r.updatedAt}</span>
                <span className="flex items-center gap-1 text-sodium">open <ArrowRight size={9} /></span>
              </div>
            </Link>
          );
        })}
      </div>
      {filtered.length === 0 && <Card><EmptyState title="No runbook matches" body="Try a symptom: XID 79, link flap, checkpoint, drain." /></Card>}
    </>
  );
}

export function RunbookDetail({ runbook, plan }: { runbook: Runbook; plan: Plan }) {
  const { engine } = useSim();
  const { push } = useToast();
  const allowed = runbook.free || plan !== "free";
  const [done, setDone] = useState<Record<number, boolean>>({});

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => push({ kind: "success", title: "Copied", body: "Paste it in the console." }),
      () => push({ kind: "error", title: "Copy failed", body: "Your browser blocked clipboard access." }),
    );
  };

  return (
    <>
      <div className="mb-3 flex items-center gap-2 text-[11px] text-faint">
        <Link href="/runbooks" className="inline-flex items-center gap-1 hover:text-body"><ArrowLeft size={11} /> Runbooks</Link>
        <span>/</span>
        <span className="text-muted">{DOMAIN_LABEL[runbook.domain]}</span>
      </div>

      <PageHeader
        title={runbook.title}
        description={runbook.summary}
        meta={<><Chip tone={runbook.severity === "SEV1" ? "crit" : runbook.severity === "SEV2" ? "warn" : "info"}>{runbook.severity}</Chip>{runbook.free ? <Chip tone="ok">FREE</Chip> : <Chip tone="sodium">PRO</Chip>}</>}
        actions={<span className="mono text-[10px] text-faint">updated {runbook.updatedAt}</span>}
      />

      {!allowed ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <Card className="p-5">
            <div className="section-label">THE SHORT VERSION</div>
            <p className="text-[12px] leading-relaxed text-muted">{runbook.summary}</p>
            <div className="mt-4 space-y-2">
              {runbook.symptoms.map((s) => <div key={s} className="flex gap-2 text-[11px] text-muted"><span className="text-warn">•</span> {s}</div>)}
            </div>
            <div className="mt-5 rounded border border-[rgba(255,181,71,0.3)] bg-[rgba(255,181,71,0.04)] p-4">
              <div className="flex items-center gap-2 text-[12px] font-medium"><Lock size={13} className="text-sodium" /> The procedure is Pro.</div>
              <p className="mt-1 text-[11px] text-muted">Six runbooks are free. This one, and 11 others, come with the full fleet.</p>
              <Link href="/pricing" className="btn btn-primary btn-sm mt-3">Unlock Pro <ArrowRight size={12} /></Link>
            </div>
          </Card>
          <Card className="p-4">
            <div className="section-label">WHY IT MATTERS</div>
            <p className="text-[11px] leading-relaxed text-faint">{runbook.blastRadius}</p>
          </Card>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Panel title="Symptoms" meta="What you'll see in the console">
              <div className="space-y-2">
                {runbook.symptoms.map((s) => <div key={s} className="flex gap-2 text-[11px] text-muted"><span className="text-warn">•</span> {s}</div>)}
              </div>
            </Panel>

            <Panel title="Confirm" meta="Evidence before action">
              <div className="space-y-2">
                {runbook.confirm.map((c) => (
                  <div key={c.label} className="rounded border border-hairline bg-surface p-2.5">
                    <div className="text-[11px] text-muted">{c.label}</div>
                    {c.cli && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <code className="mono flex-1 overflow-x-auto rounded bg-ink px-2 py-1 text-[10px] text-sodium">{c.cli}</code>
                        <button className="rounded p-1 text-faint hover:bg-overlay hover:text-body" onClick={() => copy(c.cli ?? "")} aria-label="Copy command"><Clipboard size={11} /></button>
                      </div>
                    )}
                    {c.expected && <div className="mt-1 text-[9px] text-faint">expect: <span className="mono">{c.expected}</span></div>}
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Procedure" meta="Check steps as you go · logged in a shift">
              <div className="space-y-2">
                {runbook.steps.map((s, i) => (
                  <label key={i} className={cn("flex cursor-pointer gap-2.5 rounded border p-2.5 transition-colors", done[i] ? "border-[rgba(69,208,138,0.3)] bg-[rgba(69,208,138,0.04)]" : "border-hairline bg-surface hover:border-hairline-strong")}>
                    <input
                      type="checkbox"
                      checked={Boolean(done[i])}
                      onChange={(e) => setDone((d) => ({ ...d, [i]: e.target.checked }))}
                      className="mt-0.5 h-3.5 w-3.5 accent-[var(--ok)]"
                    />
                    <span>
                      <span className="block text-[11px] font-medium">{i + 1}. {s.title}</span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed text-faint">{s.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            </Panel>

            <Panel title="Rollback" meta="How to undo it">
              <div className="space-y-1.5">
                {runbook.rollback.map((r) => <div key={r} className="flex gap-2 text-[11px] text-muted"><Check size={12} className="mt-0.5 text-ok" /> {r}</div>)}
              </div>
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel title="Blast radius" meta="If you get this wrong">
              <p className="text-[11px] leading-relaxed text-muted">{runbook.blastRadius}</p>
            </Panel>
            <Panel title="Escalate" meta="Who to page, and when">
              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between gap-2"><span className="text-faint">Team</span><span>{runbook.escalate.team}</span></div>
                <div className="flex justify-between gap-2"><span className="text-faint">Via</span><span className="mono text-[10px]">{runbook.escalate.via}</span></div>
                <div className="flex justify-between gap-2"><span className="text-faint">SLA</span><span className="mono text-[10px]">{runbook.escalate.sla}</span></div>
              </div>
            </Panel>
            {runbook.relatedXids.length > 0 && (
              <Panel title="Related XIDs" meta="NVIDIA semantics">
                <div className="space-y-2">
                  {runbook.relatedXids.map((code) => {
                    const x = XID_BY_CODE.get(code);
                    if (!x) return null;
                    return (
                      <div key={code} className="rounded border border-hairline bg-surface p-2">
                        <div className="flex items-center gap-2">
                          <span className="mono text-[10px] text-sodium">XID {code}</span>
                          <span className="text-[10px] text-body">{x.name}</span>
                        </div>
                        <p className="mt-1 text-[9px] leading-relaxed text-faint">{x.meaning}</p>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            )}
            <Card className="p-3">
              <button
                className="btn btn-secondary btn-sm w-full"
                onClick={() => {
                  engine.openRunbook(runbook.slug);
                  push({ kind: "info", title: "Runbook opened", body: "Logged against the active shift, if there is one." });
                }}
              >
                Log this runbook in the shift
              </button>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
