import Link from "next/link";
import { Check } from "lucide-react";
import { getIdentity } from "@/lib/auth/session";
import { LogoMark } from "@/components/shell";

export const dynamic = "force-dynamic";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "forever",
    blurb: "The demo fleet and five shifts. No account required.",
    cta: "Enter the demo fleet",
    ctaHref: "/api/auth/demo",
    ctaMethod: "post" as const,
    features: ["Read-only fleet console", "5 shifts (Tier 0 + 2 Tier 1)", "6 runbooks", "1 handoff export"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$29",
    cadence: "per month · $290/yr",
    blurb: "The whole fleet, the whole curriculum, the certifications.",
    cta: "Unlock Pro",
    ctaHref: "/api/stripe/checkout",
    ctaMethod: "post" as const,
    planKey: "pro_monthly",
    features: [
      "12 shifts live + 28 shipping",
      "All 18 runbooks",
      "Capacity, telemetry, fabric, power depth",
      "Unlimited handoffs + postmortems",
      "Certifications (shipping)",
    ],
    highlight: true,
  },
  {
    id: "team",
    name: "Team",
    price: "$79",
    cadence: "per seat / month · min 5",
    blurb: "Onboard juniors without burning senior time or production capacity.",
    cta: "Start a team pilot",
    ctaHref: "/api/stripe/checkout",
    ctaMethod: "post" as const,
    planKey: "team_seat",
    features: ["Everything in Pro", "Assigned learning paths", "Cohort progress + skill radar", "Shared reporting", "Priority support"],
  },
];

const COMPARE: { label: string; free: string; pro: string; team: string }[] = [
  { label: "Live fleet console", free: "Read-only", pro: "Full", team: "Full" },
  { label: "Shifts", free: "5", pro: "40", team: "40" },
  { label: "Runbooks", free: "6", pro: "18", team: "18" },
  { label: "Incident sims", free: "—", pro: "✓", team: "✓" },
  { label: "Capacity / what-if", free: "—", pro: "✓", team: "✓" },
  { label: "Telemetry builder", free: "View", pro: "Full", team: "Full" },
  { label: "Fabric / power depth", free: "—", pro: "✓", team: "✓" },
  { label: "Certifications", free: "—", pro: "Shipping", team: "Shipping" },
  { label: "Assigned paths", free: "—", pro: "—", team: "✓" },
  { label: "SSO / SCIM", free: "—", pro: "—", team: "Later" },
];

export default async function PricingPage() {
  const identity = await getIdentity();
  const dev = process.env.NODE_ENV !== "production";
  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PRO_MONTHLY);

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center gap-4 px-6">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark size={18} />
            <span className="text-[13px] font-semibold tracking-[-0.03em]">
              GOOD<span className="text-sodium">PUT</span>
            </span>
          </Link>
          <span className="mono text-[9px] tracking-[0.14em] text-faint">PRICING</span>
          <div className="ml-auto flex items-center gap-4 text-[12px] text-muted">
            {identity ? (
              <Link href="/control" className="btn btn-primary btn-sm">Back to the fleet</Link>
            ) : (
              <>
                <Link href="/signin" className="hover:text-body">Sign in</Link>
                <form action="/api/auth/demo" method="post">
                  <button className="btn btn-primary btn-sm" type="submit">Try the demo</button>
                </form>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-6 py-16">
        <div className="max-w-[620px]">
          <div className="section-label">PRICING</div>
          <h1 className="h1 text-[44px]">Pay for the practice, not the videos.</h1>
          <p className="lead mt-4">
            Five shifts are free. Pro is for the person who wants to be dangerous on a GPU fleet. Team is for the
            manager who is tired of onboarding on production.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const current = identity?.plan === p.id;
            return (
              <div
                key={p.id}
                className={`card flex flex-col p-5 ${p.highlight ? "border-[rgba(255,181,71,0.4)] bg-[rgba(255,181,71,0.03)]" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">{p.name}</span>
                  {p.highlight && <span className="chip chip-sodium">MOST POPULAR</span>}
                  {current && <span className="chip chip-ok">CURRENT</span>}
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="mono text-[34px] tracking-tight">{p.price}</span>
                  <span className="text-[11px] text-faint">{p.cadence}</span>
                </div>
                <p className="mt-2 min-h-[36px] text-[11px] leading-relaxed text-muted">{p.blurb}</p>
                <ul className="mt-5 flex-1 space-y-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2 text-[11px] text-muted">
                      <Check size={12} className="mt-0.5 shrink-0 text-ok" /> {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  {current ? (
                    <span className="btn btn-secondary w-full cursor-default opacity-70">Current plan</span>
                  ) : p.ctaMethod === "post" ? (
                    p.id !== "free" && !stripeReady ? (
                      <form action="/api/demo-unlock" method="post">
                        <input type="hidden" name="next" value="/academy" />
                        <button className={`btn w-full ${p.highlight ? "btn-primary" : "btn-secondary"}`} type="submit">
                          {dev ? `Unlock ${p.name} locally (dev)` : "Contact sales"}
                        </button>
                      </form>
                    ) : (
                      <form action={p.ctaHref} method="post">
                        {p.planKey && <input type="hidden" name="plan" value={p.planKey} />}
                        <button className={`btn w-full ${p.highlight ? "btn-primary" : "btn-secondary"}`} type="submit">
                          {p.cta}
                        </button>
                      </form>
                    )
                  ) : (
                    <Link href={p.ctaHref} className="btn btn-secondary w-full">{p.cta}</Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {dev && !stripeReady && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded border border-hairline bg-surface px-4 py-3 text-[11px] text-muted">
            <span className="chip chip-warn">DEV</span>
            Stripe isn&apos;t configured, so checkout uses a local Pro unlock. Disabled in production.
            <form action="/api/demo-unlock" method="post" className="ml-auto">
              <input type="hidden" name="next" value="/academy" />
              <button className="btn btn-secondary btn-sm" type="submit">Unlock Pro locally</button>
            </form>
          </div>
        )}

        <section className="mt-14">
          <h2 className="h3">Compare</h2>
          <div className="mt-4 overflow-hidden rounded border border-hairline">
            <table className="table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>Free</th>
                  <th>Pro</th>
                  <th>Team</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td className="text-muted">{r.free}</td>
                    <td className="text-muted">{r.pro}</td>
                    <td className="text-muted">{r.team}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="h3">Questions people actually ask</h2>
          </div>
          <div className="space-y-4">
            {[
              {
                q: "Is the certificate real?",
                a: "It's real about what it is: 100 hours of simulated fleet operations, scored. It doesn't say expert, and it doesn't pretend to replace production experience.",
              },
              {
                q: "Can I cancel?",
                a: "One click in the Stripe portal. No retention maze, no phone call. Your progress stays if you come back.",
              },
              {
                q: "Is this our stack?",
                a: "The concepts are: XIDs, ECC, NVLink, IB rails, gang scheduling, fairshare, MTTF. The hardware is Meridian's, not yours — unless you're on Enterprise and we build a fleet twin.",
              },
              {
                q: "Do you offer student pricing?",
                a: "40% off with a verified student email. Email us from the address on the account.",
              },
            ].map((f) => (
              <details key={f.q} className="group rounded border border-hairline bg-surface px-4 py-3">
                <summary className="cursor-pointer list-none text-[12px] font-medium marker:hidden">{f.q}</summary>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-4 px-6 py-8 text-[10px] text-faint">
          <span>GOODPUT</span>
          <span className="ml-auto flex gap-4">
            <Link href="/legal/terms" className="hover:text-body">Terms</Link>
            <Link href="/legal/privacy" className="hover:text-body">Privacy</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
