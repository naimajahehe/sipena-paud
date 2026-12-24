import { desc, eq, sql } from "drizzle-orm";
import {
  AdminDashboardClient,
  type AdminEvaluationItem,
  type AdminUserItem,
} from "@/components/AdminDashboardClient";
import { getDb } from "@/db";
import { evaluations, user as userTable } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const adminUser = await requireAdmin();
  const db = getDb();

  const [evalRows, userRows] = await Promise.all([
    db
      .select({
        evaluation: evaluations,
        ownerName: userTable.name,
        ownerEmail: userTable.email,
        ownerInstitution: userTable.institution,
      })
      .from(evaluations)
      .leftJoin(userTable, eq(evaluations.userId, userTable.id))
      .orderBy(desc(evaluations.updatedAt)),
    db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        role: userTable.role,
        institution: userTable.institution,
        createdAt: userTable.createdAt,
        evaluationCount: sql<number>`cast(count(${evaluations.id}) as int)`,
      })
      .from(userTable)
      .leftJoin(evaluations, eq(evaluations.userId, userTable.id))
      .groupBy(userTable.id)
      .orderBy(desc(userTable.createdAt)),
  ]);

  const initialEvaluations: AdminEvaluationItem[] = evalRows.map((row) => ({
    ...row.evaluation,
    ownerName: row.ownerName ?? "",
    ownerEmail: row.ownerEmail ?? "",
    ownerInstitution: row.ownerInstitution ?? "",
  }));

  const initialUsers: AdminUserItem[] = userRows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    institution: row.institution ?? "",
    createdAt: row.createdAt.toISOString(),
    evaluationCount: Number(row.evaluationCount ?? 0),
  }));

  return (
    <AdminDashboardClient
      currentUserId={adminUser.id}
      initialEvaluations={initialEvaluations}
      initialUsers={initialUsers}
    />
  );
}
