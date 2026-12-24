import { desc, eq, sql } from "drizzle-orm";
import { AdminDashboardClient, type AdminUserItem } from "@/components/AdminDashboardClient";
import { getDb } from "@/db";
import { evaluations, user as userTable } from "@/db/schema";
import {
  getAdminStats,
  listAdminEvaluations,
  parseAdminFilters,
} from "@/lib/admin-evaluations";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

async function listUsers(): Promise<AdminUserItem[]> {
  const rows = await getDb()
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      role: userTable.role,
      institution: userTable.institution,
      evaluationCount: sql<number>`count(${evaluations.id})::int`,
    })
    .from(userTable)
    .leftJoin(evaluations, eq(evaluations.userId, userTable.id))
    .groupBy(userTable.id)
    .orderBy(desc(userTable.createdAt));
  return rows;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const adminUser = await requireAdmin();
  const params = await searchParams;
  const showAccounts = params.tab === "akun";
  const filters = parseAdminFilters(params);

  const [stats, list, users] = await Promise.all([
    getAdminStats(),
    showAccounts ? null : listAdminEvaluations(filters),
    showAccounts ? listUsers() : [],
  ]);

  return (
    <AdminDashboardClient
      currentUserId={adminUser.id}
      stats={stats}
      evaluations={list && { ...list, filters }}
      users={users}
    />
  );
}
