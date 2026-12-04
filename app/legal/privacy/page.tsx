import Link from "next/link";
import { LogoMark } from "@/components/shell";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-[820px] items-center gap-2 px-6">
          <LogoMark size={18} />
          <Link href="/" className="text-[13px] font-semibold tracking-[-0.03em]">GOODPUT</Link>
          <span className="mono ml-auto text-[9px] tracking-[0.14em] text-faint">PRIVACY</span>
        </div>
      </header>
      <main className="mx-auto max-w-[820px] px-6 py-14">
        <div className="section-label">LEGAL</div>
        <h1 className="h1 text-[36px]">Privacy</h1>
        <p className="mt-2 text-[11px] text-faint">Last updated 2031-03-01 · placeholder copy for the build; have counsel review before launch.</p>

        <div className="mt-8 space-y-6 text-[13px] leading-relaxed text-muted">
          <section>
            <h2 className="text-[15px] font-semibold text-body">What we collect</h2>
            <p className="mt-2">
              If you sign in with Google: your email, name, profile image, and the Google account ID. If you use the
              demo: nothing that identifies you. We also collect product analytics events (screens viewed, shifts
              started and completed, actions taken) and billing identifiers from Stripe.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">What we don&apos;t collect</h2>
            <p className="mt-2">
              No GPU telemetry from your employer. No code, model weights, or cluster data. The simulation runs in
              your browser and never sends your fleet state to us.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">Where it lives</h2>
            <p className="mt-2">
              Account and entitlement data in a Postgres database we operate. Analytics in PostHog. Payments in
              Stripe. Demo progress in your browser&apos;s local storage. We do not sell data or use it to train
              models.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">Your controls</h2>
            <p className="mt-2">
              Export or delete your account data by emailing privacy@goodput.dev. We respond within 30 days. You can
              clear demo state from Settings at any time.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-body">Contact</h2>
            <p className="mt-2">privacy@goodput.dev</p>
          </section>
        </div>
      </main>
    </div>
  );
}
