import { desc, eq } from "drizzle-orm";
import { HistoryClient } from "@/components/HistoryClient";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RiwayatPage() {
  const user = await requireUser();
  const db = getDb();

  const items = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.userId, user.id))
    .orderBy(desc(evaluations.updatedAt));

  return <HistoryClient initialItems={items} />;
}
