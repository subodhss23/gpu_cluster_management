"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const BACKGROUNDS = [
  { id: "backend", label: "Backend / platform", detail: "I run services. GPUs are new." },
  { id: "sre", label: "SRE / infrastructure", detail: "I've been on call. Not for a fleet." },
  { id: "ml", label: "ML engineer", detail: "I train models. I don't run the cluster." },
  { id: "student", label: "Student / career switch", detail: "I want in." },
];

const GOALS = [
  { id: "job", label: "Get hired in AI infra", detail: "Interview-ready, with proof." },
  { id: "onboard", label: "Onboard my team", detail: "A safe place for juniors to break things." },
  { id: "curious", label: "Understand the fleet", detail: "I keep hearing these words." },
];

export function Onboarding({ name }: { name: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [background, setBackground] = useState("");
  const [goal, setGoal] = useState("");

  const finish = () => {
    try {
      window.localStorage.setItem("goodput.tour.v1", "done");
      window.localStorage.setItem(
        "goodput.onboarding.v1",
        JSON.stringify({ background, goal, at: new Date().toISOString() }),
      );
    } catch {
      // ignore
    }
    track("onboarding_complete", { background, goal });
    router.push("/academy/t0-badge-in");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <Link href="/" className="mono text-[10px] tracking-[0.14em] text-faint hover:text-body">
          GOODPUT / COMPUTE OPS
        </Link>

        <div className="my-auto max-w-[480px] py-14">
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-sodium" : "bg-hairline")}
              />
            ))}
            <span className="mono ml-2 text-[10px] text-faint">0{step + 1}/03</span>
          </div>

          {step === 0 && (
            <div className="mt-8">
              <div className="section-label">BEFORE YOU BADGE IN</div>
              <h1 className="h1 text-[34px]">What do you do today?</h1>
              <p className="mt-2 text-[12px] text-muted">We&apos;ll point you at the right first shift, {name.split(" ")[0]}.</p>
              <div className="mt-6 space-y-2">
                {BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      setBackground(b.id);
                      setStep(1);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded border px-4 py-3 text-left transition-colors",
                      background === b.id ? "border-sodium bg-[rgba(255,181,71,0.05)]" : "border-hairline bg-surface hover:border-hairline-strong",
                    )}
                  >
                    <span className="flex-1">
                      <span className="block text-[13px] font-medium">{b.label}</span>
                      <span className="mt-0.5 block text-[11px] text-faint">{b.detail}</span>
                    </span>
                    <ArrowRight size={14} className="text-faint" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="mt-8">
              <div className="section-label">ONE MORE</div>
              <h1 className="h1 text-[34px]">Why are you here?</h1>
              <p className="mt-2 text-[12px] text-muted">No wrong answer. It changes the order we suggest, not the content.</p>
              <div className="mt-6 space-y-2">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setGoal(g.id);
                      setStep(2);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded border px-4 py-3 text-left transition-colors",
                      goal === g.id ? "border-sodium bg-[rgba(255,181,71,0.05)]" : "border-hairline bg-surface hover:border-hairline-strong",
                    )}
                  >
                    <span className="flex-1">
                      <span className="block text-[13px] font-medium">{g.label}</span>
                      <span className="mt-0.5 block text-[11px] text-faint">{g.detail}</span>
                    </span>
                    <ArrowRight size={14} className="text-faint" />
                  </button>
                ))}
              </div>
              <button onClick={() => setStep(0)} className="mt-4 text-[11px] text-faint hover:text-body">
                ← Back
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="mt-8">
              <div className="section-label">FIRST SHIFT</div>
              <h1 className="h1 text-[34px]">Badge In.</h1>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                10 minutes. Five clusters, 2,240 GPUs, one practice alert. Learn the board before anything is on
                fire. It&apos;s free, and it counts toward your 100 hours.
              </p>
              <div className="mt-6 rounded border border-hairline bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="mono text-[10px] text-faint">TIER 0 · SHIFT 1</span>
                  <span className="chip chip-sodium">FREE</span>
                </div>
                <div className="mt-2 text-[14px] font-semibold">Badge In</div>
                <div className="mt-1 text-[11px] text-muted">Open all five production clusters. Inspect a node. Acknowledge an alert.</div>
                <div className="mt-3 flex items-center gap-2 text-[10px] text-faint">
                  <Check size={11} className="text-ok" /> ~10 minutes
                  <Check size={11} className="text-ok" /> no prerequisites
                  <Check size={11} className="text-ok" /> handoff generated
                </div>
              </div>
              <button onClick={finish} className="btn btn-primary btn-lg mt-5 w-full">
                Start the shift <ArrowRight size={15} />
              </button>
              <button onClick={() => setStep(1)} className="mt-3 text-[11px] text-faint hover:text-body">
                ← Back
              </button>
            </div>
          )}
        </div>

        <div className="text-[10px] text-faint">You can change all of this in Settings. The fleet doesn&apos;t care.</div>
      </div>

      <div className="hidden border-l border-hairline bg-surface/40 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="max-w-[420px]">
          <div className="mono text-[10px] tracking-[0.14em] text-faint">MERIDIAN AI · COMPUTE OPERATIONS</div>
          <p className="mt-5 text-[24px] leading-[1.3] tracking-[-0.02em] text-body">
            &ldquo;Capacity is a promise.&rdquo;
          </p>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            The motto on the wall of the Ashburn NOC. Somebody has to keep it. For the next 100 hours, that&apos;s you.
          </p>
          <div className="mt-8 space-y-2 border-t border-hairline pt-6 text-[11px] text-faint">
            <div className="flex justify-between"><span>Site</span><span className="mono text-muted">POTOMAC / TAHOE / LIFFEY</span></div>
            <div className="flex justify-between"><span>Fleet</span><span className="mono text-muted">2,240 GPUs · 280 nodes</span></div>
            <div className="flex justify-between"><span>On call</span><span className="mono text-muted">you, apparently</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
