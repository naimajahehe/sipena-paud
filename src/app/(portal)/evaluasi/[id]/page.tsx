import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { EvaluationWizard } from "@/components/EvaluationWizard";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EvaluasiEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const db = getDb();
  const [record] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, id))
    .limit(1);

  if (!record) {
    notFound();
  }
  if (record.userId !== user.id && user.role !== "admin") {
    redirect("/riwayat");
  }

  if (record.status === "completed") {
    redirect(`/evaluasi/${id}/laporan`);
  }

  return <EvaluationWizard initialData={record} />;
}
