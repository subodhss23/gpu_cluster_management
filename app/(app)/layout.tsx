import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth/session";
import { AppShell } from "@/components/shell";
import { SimProvider, ToastProvider } from "@/components/providers";
import { RUNBOOKS } from "@/lib/data/runbooks";
import { SHIFTS } from "@/lib/data/shifts";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const identity = await getIdentity();
  if (!identity) redirect("/signin");
  const searchIndex = {
    runbooks: RUNBOOKS.map((r) => ({ slug: r.slug, title: r.title, severity: r.severity, free: r.free })),
    shifts: SHIFTS.map((s) => ({ id: s.id, title: s.title, tier: s.tier, free: s.free })),
  };
  return (
    <ToastProvider>
      <SimProvider>
        <AppShell identity={identity} searchIndex={searchIndex}>{children}</AppShell>
      </SimProvider>
    </ToastProvider>
  );
}
