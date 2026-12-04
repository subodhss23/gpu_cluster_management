import { getIdentity } from "@/lib/auth/session";
import { SHIFTS, LOCKED_TIERS } from "@/lib/data/shifts";
import { AcademyClient, type ShiftCard } from "@/components/academy-client";

export const dynamic = "force-dynamic";

export default async function AcademyPage() {
  const identity = await getIdentity();
  const cards: ShiftCard[] = SHIFTS.map((s, index) => ({
    id: s.id,
    title: s.title,
    hook: s.hook,
    tier: s.tier,
    minutes: s.minutes,
    free: s.free,
    skills: s.skills,
    objectives: s.objectives.map((o) => o.label),
    seq: index + 1,
  }));
  const futureTiers = LOCKED_TIERS.map((t) => ({ tier: t.tier, titles: t.titles }));
  return <AcademyClient cards={cards} futureTiers={futureTiers} plan={identity?.plan ?? "free"} />;
}
