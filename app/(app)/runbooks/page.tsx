import { getIdentity } from "@/lib/auth/session";
import { RUNBOOKS } from "@/lib/data/runbooks";
import { RunbooksLibrary, type RunbookCard } from "@/components/runbooks-client";

export const dynamic = "force-dynamic";

export default async function RunbooksPage() {
  const identity = await getIdentity();
  const cards: RunbookCard[] = RUNBOOKS.map((r) => ({
    slug: r.slug,
    title: r.title,
    domain: r.domain,
    severity: r.severity,
    summary: r.summary,
    free: r.free,
    updatedAt: r.updatedAt,
  }));
  return <RunbooksLibrary runbooks={cards} plan={identity?.plan ?? "free"} />;
}
