import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Clock3, Lock, ShieldCheck } from "lucide-react";
import { getIdentity } from "@/lib/auth/session";
import { getShift } from "@/lib/data/shifts";
import { ShiftLaunch } from "@/components/shift-launch";
import { Card, Chip } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ShiftPage({ params }: { params: Promise<{ shift: string }> }) {
  const { shift: shiftId } = await params;
  const shift = getShift(shiftId);
  if (!shift) notFound();
  const identity = await getIdentity();
  const plan = identity?.plan ?? "free";
  const allowed = shift.free || plan !== "free";

  const prereqTitles = shift.prerequisites.map((id) => getShift(id)?.title ?? id);
  if (allowed) return <ShiftLaunch shift={shift} prerequisiteTitles={prereqTitles} />;

  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-[11px] text-faint">
        <Link href="/academy" className="hover:text-body">Academy</Link>
        <span>/</span>
        <span className="text-muted">Tier {shift.tier}</span>
        <span>/</span>
        <span className="text-body">{shift.title}</span>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono text-[10px] tracking-[0.12em] text-sodium">TIER 0{shift.tier} · SHIFT {shift.orderInTier}</span>
            <Chip tone="info"><Lock size={9} /> PRO</Chip>
            <span className="flex items-center gap-1 text-[10px] text-faint"><Clock3 size={11} /> ~{shift.minutes} min</span>
          </div>
          <h1 className="h1 mt-2 text-[32px]">{shift.title}</h1>
          <p className="mt-2 text-[14px] text-muted">{shift.hook}</p>

          <Card className="mt-5 p-5">
            <div className="section-label">WHAT YOU&apos;LL PRACTICE</div>
            <p className="text-[12.5px] leading-relaxed text-muted">
              This shift is part of Pro. The full brief, the incident script, the fleet state, and the debrief are
              behind the badge. The objectives are not — you should know what you&apos;re buying.
            </p>
            <div className="mt-4 space-y-2">
              {shift.objectives.map((o) => (
                <div key={o.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-hairline-strong text-[9px] text-faint">{o.weight}</span>
                  <span className="text-[12px] text-muted">{o.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-1">
              {shift.skills.map((s) => <span key={s} className="chip chip-muted">{s}</span>)}
            </div>
          </Card>

          <div className="mt-4 rounded border border-[rgba(255,181,71,0.3)] bg-[rgba(255,181,71,0.04)] p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-sodium" />
              <h2 className="text-[15px] font-semibold">Unlock the rest of the fleet</h2>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Pro is $29/month (or $290/year). It opens the 12 shifts live now — 28 more are shipping — plus incident sims, capacity and telemetry
              depth, fabric and power, unlimited handoffs, and the certifications. Cancel any time.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                "12 shifts live, 28 shipping",
                "18 runbooks + incident rooms",
                "Certification path (shipping)",
                "What-if capacity planner",
              ].map((f) => (
                <div key={f} className="flex items-center gap-2 text-[11px] text-muted"><Check size={12} className="text-ok" /> {f}</div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/pricing" className="btn btn-primary">See pricing <ArrowRight size={13} /></Link>
              <Link href="/academy/t0-badge-in" className="btn btn-secondary">Start with a free shift</Link>
            </div>
          </div>
        </div>

        <div className="col-span-12 space-y-3 lg:col-span-4">
          <Card className="p-4">
            <div className="section-label">FREE VS PRO</div>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between"><span className="text-muted">Free shifts</span><span className="mono">5</span></div>
              <div className="flex justify-between"><span className="text-muted">Pro shifts</span><span className="mono">40</span></div>
              <div className="flex justify-between"><span className="text-muted">Runbooks</span><span className="mono">6 → 18</span></div>
              <div className="flex justify-between"><span className="text-muted">Certifications</span><span className="mono">— → 3</span></div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="section-label">ALREADY BOUGHT?</div>
            <p className="text-[11px] leading-relaxed text-faint">
              If Pro is active in your account, this page wouldn&apos;t say this. Sign in with the account you used at
              checkout, or manage billing in Settings.
            </p>
            <Link href="/settings" className="mt-2 inline-block text-[11px] text-sodium hover:underline">Open settings →</Link>
          </Card>
        </div>
      </div>
    </>
  );
}
