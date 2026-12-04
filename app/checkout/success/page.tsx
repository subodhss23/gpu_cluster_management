import Link from "next/link";
import { Check } from "lucide-react";
import { getIdentity } from "@/lib/auth/session";
import { LogoMark } from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage() {
  const identity = await getIdentity();
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-[760px] items-center gap-2 px-6">
          <LogoMark size={18} />
          <span className="text-[13px] font-semibold tracking-[-0.03em]">GOODPUT</span>
          <span className="mono ml-auto text-[9px] tracking-[0.14em] text-faint">CHECKOUT</span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-6 py-16">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(69,208,138,0.4)] bg-[rgba(69,208,138,0.1)]">
          <Check size={18} className="text-ok" />
        </div>
        <h1 className="h1 mt-6 text-[36px]">You&apos;re in.</h1>
        <p className="mt-3 max-w-[520px] text-[14px] leading-relaxed text-muted">
          Pro is active on this browser. The other 35 shifts, the incident sims, and the certifications are open.
          The fleet doesn&apos;t sleep.
        </p>
        <div className="mt-6 rounded border border-hairline bg-surface p-4 text-[11px] text-muted">
          <div className="flex justify-between"><span>Plan</span><span className="mono text-body">{identity?.plan?.toUpperCase() ?? "PRO"}</span></div>
          <div className="mt-2 flex justify-between"><span>Billing</span><span className="mono text-body">Stripe</span></div>
          <div className="mt-2 flex justify-between"><span>Cancel</span><span className="mono text-body">any time, one click</span></div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/academy" className="btn btn-primary btn-lg">Pick your next shift</Link>
          <Link href="/control" className="btn btn-secondary btn-lg">Back to the fleet</Link>
        </div>
        <p className="mt-6 text-[10px] text-faint">
          Receipt and invoice are handled by Stripe. Manage billing in Settings.
        </p>
      </main>
    </div>
  );
}
