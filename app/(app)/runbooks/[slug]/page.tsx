import { notFound } from "next/navigation";
import { getIdentity } from "@/lib/auth/session";
import { getRunbook } from "@/lib/data/runbooks";
import { RunbookDetail } from "@/components/runbooks-client";

export const dynamic = "force-dynamic";

export default async function RunbookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const runbook = getRunbook(slug);
  if (!runbook) notFound();
  const identity = await getIdentity();
  const plan = identity?.plan ?? "free";
  const allowed = runbook.free || plan !== "free";
  const safe = allowed
    ? runbook
    : {
        ...runbook,
        confirm: [],
        steps: [],
        rollback: [],
        escalate: { team: "—", via: "—", sla: "—" },
        relatedXids: runbook.relatedXids,
      };
  return <RunbookDetail runbook={safe} plan={plan} />;
}
