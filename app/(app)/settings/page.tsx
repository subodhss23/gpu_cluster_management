import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth/session";
import { SettingsClient } from "@/components/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const identity = await getIdentity();
  if (!identity) redirect("/signin");
  return <SettingsClient identity={identity} />;
}
