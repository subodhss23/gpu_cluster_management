import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth/session";
import { Onboarding } from "@/components/onboarding";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const identity = await getIdentity();
  if (!identity) redirect("/signin");
  return <Onboarding name={identity.name} />;
}
