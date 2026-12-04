import Link from "next/link";
import { LandingLive } from "@/components/landing-live";
import { LogoMark } from "@/components/shell";
import { ThemeToggle } from "@/components/theme";
import { ArrowRight, Check, CircleAlert, Cpu, Gauge, GraduationCap, Network, ShieldCheck, Terminal, Thermometer, Zap } from "lucide-react";

const TIERS = [
  { n: "00", name: "Orientation", shifts: 3, hours: 6 },
  { n: "01", name: "Daily ops", shifts: 5, hours: 12 },
  { n: "02", name: "Diagnosis", shifts: 7, hours: 18 },
  { n: "03", name: "Scheduling", shifts: 6, hours: 16 },
  { n: "04", name: "Incident command", shifts: 5, hours: 15 },
  { n: "05", name: "Reliability", shifts: 6, hours: 18 },
  { n: "06", name: "Efficiency", shifts: 5, hours: 12 },
  { n: "07", name: "Capstone", shifts: 3, hours: 8 },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="sticky top-0 z-30 border-b border-hairline bg-ink/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-6 px-6">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark size={20} />
            <span className="text-[14px] font-semibold tracking-[-0.03em]">
              GOOD<span className="text-sodium">PUT</span>
            </span>
          </Link>
          <span className="hidden mono text-[9px] tracking-[0.16em] text-faint sm:block">FLEET OPERATIONS SIMULATOR</span>
          <nav className="ml-auto flex items-center gap-3 text-[12px] text-muted sm:gap-5">
            <a href="#what" className="hidden hover:text-body sm:block">What you do</a>
            <a href="#curriculum" className="hidden hover:text-body sm:block">Curriculum</a>
            <Link href="/pricing" className="hidden hover:text-body sm:block">Pricing</Link>
            <Link href="/signin" className="shrink-0 whitespace-nowrap hover:text-body">Sign in</Link>
            <ThemeToggle className="hidden sm:block" />
            <form action="/api/auth/demo" method="post">
              <button className="btn btn-primary btn-sm whitespace-nowrap" type="submit">Enter the demo fleet</button>
            </form>
          </nav>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="mx-auto max-w-[1240px] px-6 pb-16 pt-16 md:pt-24">
          <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="mb-5 flex items-center gap-2">
                <span className="chip chip-sodium">AI INFRASTRUCTURE</span>
                <span className="mono text-[10px] tracking-[0.12em] text-faint">2,240 GPUS · 3 SITES</span>
              </div>
              <h1 className="max-w-[620px] text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] md:text-[62px]">
                Somebody has to keep the <span className="text-sodium">GPUs</span> honest.
              </h1>
              <p className="mt-6 max-w-[540px] text-[16px] leading-relaxed text-muted">
                A fleet-operations simulator for AI infrastructure. You inherit Meridian AI&apos;s compute team:
                2,240 GPUs, a queue that never empties, and a pager that does not care that you&apos;re new.
                Drain nodes. Chase XIDs. Survive a SEV1. Take a shift.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <form action="/api/auth/demo" method="post">
                  <button className="btn btn-primary btn-lg" type="submit">
                    Enter the demo fleet <ArrowRight size={15} />
                  </button>
                </form>
                <Link href="/academy" className="btn btn-secondary btn-lg">
                  See the curriculum
                </Link>
              </div>
              <p className="mt-4 text-[11px] text-faint">No credit card. No email. The pager is fake; the muscle memory isn&apos;t.</p>

              <div className="mt-10 grid max-w-[540px] grid-cols-3 gap-4 border-t border-hairline pt-6">
                {[
                  { v: "2,240", l: "GPUS IN THE FLEET" },
                  { v: "12", l: "LIVE · 40 PLANNED" },
                  { v: "5", l: "FREE SHIFTS" },
                ].map((s) => (
                  <div key={s.l}>
                    <div className="mono text-[22px] tracking-tight">{s.v}</div>
                    <div className="micro mt-1">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(255,181,71,0.07),transparent_60%)]" />
              <LandingLive />
              <div className="mt-3 flex items-center justify-between text-[10px] text-faint">
                <span className="mono">LIVE · SEEDED SIMULATION</span>
                <span>Not a screenshot. The actual engine.</span>
              </div>
            </div>
          </div>
        </section>

        {/* proof strip */}
        <section className="border-y border-hairline bg-surface/40">
          <div className="px-6">
          <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-px bg-hairline md:grid-cols-4">
            {[
              { icon: Cpu, k: "Real hardware", v: "H100 · H200 · A100 · GB200" },
              { icon: Thermometer, k: "Real failure modes", v: "XID 79 · ECC · NVLink · IB" },
              { icon: Network, k: "Real scheduling", v: "Gang · fairshare · preemption" },
              { icon: Gauge, k: "Real economics", v: "Goodput · PUE · $/GPU-hr" },
            ].map((x) => (
              <div key={x.k} className="bg-ink px-4 py-5">
                <x.icon size={15} className="text-sodium" />
                <div className="mt-3 text-[12px] font-medium">{x.k}</div>
                <div className="mt-0.5 text-[11px] text-faint">{x.v}</div>
              </div>
            ))}
          </div>
          </div>
        </section>

        {/* what you do */}
        <section id="what" className="mx-auto max-w-[1240px] px-6 py-20">
          <div className="mb-10 max-w-[620px]">
            <div className="section-label">THE JOB, NOT THE COURSE</div>
            <h2 className="h2">You learn it by running it.</h2>
            <p className="lead mt-3">
              There is no video player. Every lesson is a seeded shift inside the same console a real infra team
              would use. The fleet moves, the queue pushes back, and your decisions are scored.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Thermometer,
                title: "Read the fleet",
                body: "DCGM telemetry, thermal envelopes, ECC, NVLink, PCIe replay, fabric BER. Learn what a real signal looks like before it becomes an incident.",
                tag: "Tier 0–2",
              },
              {
                icon: Terminal,
                title: "Run the queue",
                body: "Gang scheduling, fairshare, backfill, preemption. Compute a wait estimate, defend it to a staff engineer, and free capacity without starting a fire.",
                tag: "Tier 3",
              },
              {
                icon: ShieldCheck,
                title: "Survive the incident",
                body: "Blast radius, comms, runbooks, postmortems. Run a SEV1 with a timeline you wrote and a handoff another engineer can act on.",
                tag: "Tier 4–7",
              },
            ].map((c) => (
              <article key={c.title} className="card p-5">
                <div className="flex items-center justify-between">
                  <c.icon size={18} className="text-sodium" />
                  <span className="chip chip-muted">{c.tag}</span>
                </div>
                <h3 className="mt-4 text-[15px] font-semibold">{c.title}</h3>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">{c.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ticket */}
        <section className="border-y border-hairline bg-surface/30">
          <div className="mx-auto grid max-w-[1240px] gap-10 px-6 py-20 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="section-label">THIS IS A SHIFT</div>
              <h2 className="h2">The ticket is the lesson.</h2>
              <p className="lead mt-3">
                Every shift opens with a real internal ticket: a user who thinks they know the problem, a machine
                that disagrees, and a clock. You triage, act, and live with the blast radius.
              </p>
              <ul className="mt-6 space-y-2 text-[12px] text-muted">
                {[
                  "Scored on correctness, time, blast radius, and the handoff.",
                  "Hints from a staff engineer with a personality, not a chatbot.",
                  "A generated handoff note at the end — the artifact that proves it.",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <Check size={14} className="mt-0.5 shrink-0 text-ok" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="overflow-hidden rounded-md border border-hairline bg-ink">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <CircleAlert size={13} className="text-warn" />
                  <span className="mono text-[10px] tracking-[0.1em] text-muted">TICKET #4412 · POTOMAC</span>
                </div>
                <span className="chip chip-warn">SEV2</span>
              </div>
              <div className="p-5">
                <h3 className="text-[18px] font-semibold tracking-tight">It&apos;s always the fan.</h3>
                <div className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted">
                  <p>&ldquo;The node is thermal throttling. Can you reboot GPU 3?&rdquo;</p>
                  <p>
                    The user thinks it&apos;s the GPU. The inlet is <span className="mono text-body">31°C</span>, the fan
                    is pinned at <span className="mono text-body">13,000 RPM</span>, and GPU 3 is just the first card
                    behind the airflow.
                  </p>
                  <p className="text-faint">It is not the GPU. It is the air.</p>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded border border-hairline bg-hairline">
                  {[
                    { l: "INLET", v: "31.0°C", t: "text-warn" },
                    { l: "HBM", v: "89.2°C", t: "text-crit" },
                    { l: "FAN", v: "13,000", t: "text-sodium" },
                  ].map((s) => (
                    <div key={s.l} className="bg-surface px-3 py-2.5">
                      <div className="micro">{s.l}</div>
                      <div className={`mono mt-1 text-[16px] ${s.t}`}>{s.v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <span className="btn btn-secondary btn-sm">Open node</span>
                  <span className="btn btn-ghost btn-sm">Runbook</span>
                  <span className="ml-auto text-[10px] text-faint">you have 15 minutes</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* curriculum */}
        <section id="curriculum" className="mx-auto max-w-[1240px] px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="section-label">40 SHIFTS · 105 HOURS</div>
              <h2 className="h2">From &ldquo;what&apos;s an XID&rdquo; to incident command.</h2>
            </div>
            <Link href="/academy" className="btn btn-secondary">
              <GraduationCap size={15} /> Browse the Academy
            </Link>
          </div>
          <div className="mt-8 grid gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t) => (
              <div key={t.n} className="bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="mono text-[10px] text-faint">{t.n}</span>
                  <span className="mono text-[10px] text-faint">{t.shifts} shifts</span>
                </div>
                <div className="mt-3 text-[13px] font-medium">{t.name}</div>
                <div className="mt-1 text-[11px] text-faint">{t.hours} hours</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-faint">
            <span className="chip chip-sodium">5 FREE</span>
            <span>Start with Badge In. No account required.</span>
            <span className="ml-auto">Certificate: 100 hours of simulated fleet operations.</span>
          </div>
        </section>

        {/* pricing CTA */}
        <section className="border-t border-hairline bg-surface/30">
          <div className="mx-auto grid max-w-[1240px] gap-8 px-6 py-16 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="h2">Five shifts free. Then $29/month.</h2>
              <p className="lead mt-2 max-w-[620px]">
                The demo fleet is free forever. Pro unlocks the 12 shifts live now — 28 more are shipping — plus incident sims, capacity tools,
                telemetry, fabric, power, and the certifications. Cancel whenever.
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/pricing" className="btn btn-primary btn-lg">See pricing</Link>
              <form action="/api/auth/demo" method="post">
                <button className="btn btn-secondary btn-lg" type="submit">Try the demo</button>
              </form>
            </div>
          </div>
        </section>

        <footer className="border-t border-hairline">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-4 px-6 py-8 text-[11px] text-faint">
            <LogoMark size={16} />
            <span>GOODPUT · a Meridian AI simulation</span>
            <span className="ml-auto flex gap-4">
              <Link href="/pricing" className="hidden hover:text-body sm:block">Pricing</Link>
              <Link href="/legal/terms" className="hover:text-body">Terms</Link>
              <Link href="/legal/privacy" className="hover:text-body">Privacy</Link>
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
