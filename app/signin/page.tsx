import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Terminal } from "lucide-react";
import { getIdentity, isGoogleConfigured } from "@/lib/auth/session";
import { LogoMark } from "@/components/shell";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  "google-unconfigured": "Google sign-in isn't configured in this environment. Use the demo fleet.",
  state: "The sign-in request expired. Try again.",
  token: "Google refused the token exchange. Try again.",
  userinfo: "Couldn't read your Google profile. Try again.",
  profile: "Your Google account didn't return an email. Try another account.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const identity = await getIdentity();
  if (identity) redirect("/control");
  const params = await searchParams;
  const google = await isGoogleConfigured();
  const error = params.error ? ERRORS[params.error] ?? "Sign-in failed. Try again." : null;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 md:px-14">
        <Link href="/" className="flex items-center gap-2">
          <LogoMark size={20} />
          <span className="text-[14px] font-semibold tracking-[-0.03em]">
            GOOD<span className="text-sodium">PUT</span>
          </span>
        </Link>

        <div className="my-auto max-w-[380px] py-16">
          <div className="section-label">BADGE IN</div>
          <h1 className="h1 text-[38px]">Your shift starts here.</h1>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Five shifts are free. The demo fleet is free forever. No email wall, no credit card, no
            &ldquo;book a demo&rdquo; maze.
          </p>

          {error && (
            <div className="mt-5 rounded border border-[rgba(255,93,93,0.3)] bg-[rgba(255,93,93,0.06)] px-3 py-2 text-[12px] text-crit">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-2">
            {google ? (
              <a href="/api/auth/google" className="btn btn-primary btn-lg w-full">
                Continue with Google <ArrowRight size={15} />
              </a>
            ) : (
              <div className="rounded border border-hairline bg-surface px-3 py-3 text-[11px] leading-relaxed text-muted">
                Google sign-in is not configured in this environment. Set <span className="mono text-body">AUTH_GOOGLE_ID</span>{" "}
                and <span className="mono text-body">AUTH_GOOGLE_SECRET</span> to enable it. The demo fleet works without it.
              </div>
            )}
            <form action="/api/auth/demo" method="post">
              <button className="btn btn-secondary btn-lg w-full" type="submit">
                <Terminal size={15} /> Continue as demo operator
              </button>
            </form>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-faint">
            By continuing you agree to the <Link href="/legal/terms" className="text-muted hover:text-body">terms</Link> and{" "}
            <Link href="/legal/privacy" className="text-muted hover:text-body">privacy policy</Link>. Demo progress is stored
            in your browser; sign in to sync it later.
          </p>
        </div>

        <div className="text-[10px] text-faint">GOODPUT · MERIDIAN COMPUTE OPS · 2031</div>
      </div>

      <div className="hidden border-l border-hairline bg-surface/40 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="max-w-[480px]">
          <div className="mono text-[10px] tracking-[0.14em] text-faint">WHAT YOU&apos;RE WALKING INTO</div>
          <blockquote className="mt-5 text-[26px] leading-[1.25] tracking-[-0.02em] text-body">
            &ldquo;A 1,024-GPU pretraining job dies at 03:40 because one GPU fell off the bus. The checkpoint is 11
            minutes old. Somebody has to decide whether to drain the node, requeue, or gamble.&rdquo;
          </blockquote>
          <p className="mt-4 text-[12px] text-faint">That decision is the job. This is where you practice it.</p>

          <div className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded border border-hairline bg-hairline">
            {[
              { v: "2,240", l: "GPUS" },
              { v: "40", l: "SHIFTS" },
              { v: "100h", l: "TO CERT" },
            ].map((s) => (
              <div key={s.l} className="bg-ink px-4 py-4">
                <div className="mono text-[20px]">{s.v}</div>
                <div className="micro mt-1">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
