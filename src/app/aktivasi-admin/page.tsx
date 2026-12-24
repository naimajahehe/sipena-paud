import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { ClaimAdminForm } from "@/components/ClaimAdminForm";
import { getDb } from "@/db";
import { countAdmins } from "@/lib/admin";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AktivasiAdminPage() {
  const user = await requireUser();
  if ((await countAdmins(getDb())) > 0) redirect("/beranda");

  return (
    <AuthLayout>
      <h1 className="text-4xl">Aktifkan Admin pertama</h1>
      <p className="mt-3 text-muted">
        Akun {user.email} akan menjadi Admin. Kodenya adalah nilai{" "}
        <code className="font-semibold text-ink">ADMIN_SETUP_CODE</code> di
        pengaturan server.
      </p>
      <ClaimAdminForm />
    </AuthLayout>
  );
}
