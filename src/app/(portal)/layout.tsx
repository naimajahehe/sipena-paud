import { AppShell } from "@/components/AppShell";
import { PortalProvider } from "@/components/PortalProvider";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <PortalProvider institution={user.institution}>
      <AppShell user={user}>{children}</AppShell>
    </PortalProvider>
  );
}
