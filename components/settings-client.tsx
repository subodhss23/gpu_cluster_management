"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Keyboard, Moon, RotateCcw, Save, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Chip, Panel } from "@/components/ui";
import { useSim, useSimState, useToast } from "@/components/providers";
import { clearProgress, readProgress } from "@/lib/progress";
import { cn, fmtClock } from "@/lib/utils";
import type { Chaos } from "@/lib/sim/types";
import type { Identity } from "@/lib/auth/types";
import { useTheme } from "@/components/theme";

const CHAOS: { id: Chaos; label: string; note: string }[] = [
  { id: "calm", label: "Calm", note: "0.4× failure rate. A good day." },
  { id: "normal", label: "Normal", note: "1× baseline. Tuesday." },
  { id: "bad-week", label: "Bad week", note: "3× failures. Everything pages." },
  { id: "hell-week", label: "Hell week", note: "7×. For people who hate themselves." },
];

export function SettingsClient({ identity }: { identity: Identity }) {
  const state = useSimState();
  const { engine } = useSim();
  const { push } = useToast();
  const { theme, setTheme } = useTheme();
  const [speed, setSpeed] = useState(state.speed);
  const [confirm, setConfirm] = useState("");
  const [progressCount, setProgressCount] = useState(0);

  useEffect(() => {
    setProgressCount(Object.keys(readProgress()).length);
  }, []);

  const reseed = () => {
    if (confirm !== "RESET FLEET") {
      push({ kind: "error", title: "Type RESET FLEET to confirm" });
      return;
    }
    engine.abandonShift();
    engine.reset(20310314);
    setConfirm("");
    push({ kind: "success", title: "Fleet reseeded", body: "2,240 GPUs, new life. Progress is untouched." });
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your badge, the simulation, and the data. Nothing here is permanent except the things you export."
        meta={<Chip tone={identity.plan === "free" ? "muted" : "sodium"}>{identity.plan.toUpperCase()}</Chip>}
        actions={<Link href="/pricing" className="btn btn-secondary btn-sm">Billing</Link>}
      />

      <div className="grid grid-cols-12 gap-3">
        <Panel className="col-6 max-[1000px]:col-span-12" title="Operator" meta="Identity from Google or demo">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline-strong bg-raised text-[13px] font-semibold text-sodium">
              {identity.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </div>
            <div>
              <div className="text-[13px] font-medium">{identity.name}</div>
              <div className="text-[11px] text-faint">{identity.email}</div>
              <div className="mt-1 flex gap-1">
                <Chip tone={identity.demo ? "info" : "ok"}>{identity.demo ? "DEMO" : "GOOGLE"}</Chip>
                <Chip tone={identity.plan === "free" ? "muted" : "sodium"}>{identity.plan.toUpperCase()}</Chip>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded border border-hairline bg-surface p-2.5"><div className="micro">Operator ID</div><div className="mono mt-1">M-88214</div></div>
            <div className="rounded border border-hairline bg-surface p-2.5"><div className="micro">Rotation</div><div className="mono mt-1">Week 11 · primary</div></div>
          </div>
          <form action="/api/auth/signout" method="post" className="mt-4">
            <button className="btn btn-secondary btn-sm" type="submit">Sign out</button>
          </form>
        </Panel>

        <Panel className="col-6 max-[1000px]:col-span-12" title="Simulation" meta="Speed, chaos, seed">
          <div className="space-y-3">
            <div>
              <span className="label">Default speed</span>
              <div className="flex gap-1">
                {([1, 4, 12] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => { setSpeed(s); engine.setSpeed(s); }}
                    className={cn("btn btn-sm", speed === s ? "btn-primary" : "btn-secondary")}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <div className="mt-1 text-[9px] text-faint">1× = 1 real second per 30 simulated seconds.</div>
            </div>
            <div>
              <span className="label">Chaos dial</span>
              <div className="grid grid-cols-2 gap-1.5">
                {CHAOS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => engine.setChaos(c.id)}
                    className={cn("rounded border px-2 py-1.5 text-left", state.chaos === c.id ? "border-sodium bg-[rgba(255,181,71,0.05)]" : "border-hairline bg-surface hover:border-hairline-strong")}
                  >
                    <div className="text-[11px] font-medium">{c.label}</div>
                    <div className="mt-0.5 text-[9px] text-faint">{c.note}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded border border-hairline bg-surface p-2 text-[10px] text-faint">
              Seed <span className="mono text-muted">{state.seed}</span> · clock <span className="mono text-muted">{fmtClock(state.clockMs)}</span> · tick {state.tickCount}
            </div>
          </div>
        </Panel>

        <Panel className="col-12" title="Appearance" meta="Lights on or lights off. The console remembers.">
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={cn("btn", theme === "light" ? "btn-primary" : "btn-secondary")}
              onClick={() => setTheme("light")}
            >
              <Sun size={13} /> Lights on
            </button>
            <button
              className={cn("btn", theme === "dark" ? "btn-primary" : "btn-secondary")}
              onClick={() => setTheme("dark")}
            >
              <Moon size={13} /> Lights off
            </button>
            <span className="text-[10px] text-faint">
              Cold Aisle is dark by default. Light mode is the same console with the work lights on.
            </span>
          </div>
        </Panel>

        <Panel className="col-7 max-[1000px]:col-span-12" title="Data" meta="Local to this browser · server sync is not wired yet">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded border border-hairline bg-surface p-3">
              <div>
                <div className="text-[12px] font-medium">Shift progress</div>
                <div className="mt-0.5 text-[10px] text-faint">{progressCount} completed shift{progressCount === 1 ? "" : "s"} in local storage</div>
              </div>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  clearProgress();
                  setProgressCount(0);
                  push({ kind: "info", title: "Progress cleared", body: "The fleet stays; the score is gone." });
                }}
              >
                <Trash2 size={12} /> Clear
              </button>
            </div>
            <div className="flex items-center justify-between rounded border border-hairline bg-surface p-3">
              <div>
                <div className="text-[12px] font-medium">Reseed fleet</div>
                <div className="mt-0.5 text-[10px] text-faint">Same world, new random stream. Doesn&apos;t touch progress.</div>
              </div>
              <div className="flex gap-2">
                <input className="input mono h-8 w-[130px]" placeholder="RESET FLEET" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type RESET FLEET to confirm" />
                <button className="btn btn-secondary btn-sm" onClick={reseed}><RotateCcw size={12} /> Reseed</button>
              </div>
            </div>
            <div className="rounded border border-hairline bg-surface p-3 text-[10px] leading-relaxed text-faint">
              Authenticated progress syncs to the account database when configured. The simulation snapshot never
              leaves the browser.
            </div>
          </div>
        </Panel>

        <Panel className="col-5 max-[1000px]:col-span-12" title="Keyboard" meta="For people who hate mice">
          <div className="space-y-2 text-[11px]">
            {[
              ["⌘K / Ctrl K", "Command palette"],
              ["G then C", "Mission Control"],
              ["G then F", "Fleet"],
              ["Esc", "Close drawer or palette"],
              ["↑ ↓", "Move through palette"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between">
                <span className="kbd">{k}</span>
                <span className="text-faint">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 text-[10px] text-faint"><Keyboard size={12} /> More shortcuts ship with the console palette.</div>
          <button className="btn btn-secondary btn-sm mt-3 w-full" onClick={() => window.dispatchEvent(new Event("goodput:tour"))}>Replay the guided tour</button>
        </Panel>

        <Panel className="col-12" title="About" meta="What this is, and isn't">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><ShieldCheck size={12} className="text-sodium" /> A simulation</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">Meridian AI is fictional. The fleet, incidents, and teams are simulated. Nothing here touches real infrastructure.</p>
            </div>
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><Save size={12} className="text-sodium" /> The claim</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">100 hours of simulated fleet operations. Not &ldquo;expert.&rdquo; Not a license. The certificate says exactly what you did.</p>
            </div>
            <div className="rounded border border-hairline bg-surface p-3">
              <div className="flex items-center gap-2 text-[11px] font-medium"><RotateCcw size={12} className="text-sodium" /> Version</div>
              <p className="mt-1 text-[10px] leading-relaxed text-faint">GOODPUT v0.1 · Next.js 16 · deterministic engine. Built for people who read the postmortem.</p>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
