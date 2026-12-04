import Link from "next/link";
import { LogoMark } from "@/components/shell";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-[820px] items-center gap-2 px-6">
          <LogoMark size={18} />
          <Link href="/" className="text-[13px] font-semibold tracking-[-0.03em]">GOODPUT</Link>
          <span className="mono ml-auto text-[9px] tracking-[0.14em] text-faint">TERMS</span>
        </div>
      </header>
      <main className="mx-auto max-w-[820px] px-6 py-14">
        <div className="section-label">LEGAL</div>
        <h1 className="h1 text-[36px]">Terms of service</h1>
        <p className="mt-2 text-[11px] text-faint">Last updated 2031-03-01 · placeholder copy for the build; have counsel review before launch.</p>

        <div className="mt-8 space-y-6 text-[13px] leading-relaxed text-muted">
          <section>
            <h2 className="text-[15px] font-semibold text-body">1. What this is</h2>
            <p className="mt-2">
              GOODPUT is a simulated training environment. Meridian AI is a fictional company. The GPUs, incidents,
              jobs, teams, and telemetry are simulated. Nothing in the product connects to real infrastructure, and
              nothing in it should be treated as operational advice for a real fleet.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">2. Accounts and access</h2>
            <p className="mt-2">
              You are responsible for activity on your account. Demo access is provided without an account and may be
              reset at any time. Paid access is personal unless you are on a Team plan, where seats are assigned by
              your administrator.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">3. Billing and cancellation</h2>
            <p className="mt-2">
              Subscriptions renew automatically until canceled. Cancel any time in the billing portal. Refunds are
              handled case by case within 14 days of purchase; the fleet does not take it personally.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">4. Certification</h2>
            <p className="mt-2">
              A GOODPUT certificate states that the holder completed a defined number of simulated shifts with a
              passing score. It is not a professional license, a vendor certification, or a guarantee of employment.
              We say exactly what it is.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">5. Acceptable use</h2>
            <p className="mt-2">
              Don&apos;t scrape the curriculum, resell access, attempt to break the entitlement system, or use the
              product to harass other learners. We may suspend accounts that do.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">6. Contact</h2>
            <p className="mt-2">legal@goodput.dev — a human reads it.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
