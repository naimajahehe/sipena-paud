import { desc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { EvaluationReportClient } from "@/components/EvaluationReportClient";
import { getDb } from "@/db";
import { evaluationEvents, evaluations } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EvaluasiLaporanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { from } = await searchParams;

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

  const events = await db
    .select()
    .from(evaluationEvents)
    .where(eq(evaluationEvents.evaluationId, id))
    .orderBy(desc(evaluationEvents.createdAt));

  const backHref = from === "admin" && user.role === "admin" ? "/admin" : "/riwayat";

  return (
    <EvaluationReportClient
      evaluation={record}
      events={events}
      canEdit={record.userId === user.id || user.role === "admin"}
      backHref={backHref}
    />
  );
}
