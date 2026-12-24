import { metric } from "@vercel/functions";
import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { evaluations, user as userTable } from "@/db/schema";
import { countAdmins, lockAdminRoles } from "@/lib/admin";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const roleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["admin", "evaluator"]),
});

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return NextResponse.json({ error: "Hanya Admin yang dapat mengakses manajemen akun." }, { status: 403 });
  }

  const db = getDb();
  const rows = await db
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
    .orderBy(desc(userTable.createdAt));

  return NextResponse.json({ users: rows });
}

export async function PATCH(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    if (currentUser.role !== "admin") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengubah peran akun." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = roleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
    }

    const { userId, role } = parsed.data;
    const db = getDb();

    const result = await db.transaction(async (tx) => {
      await lockAdminRoles(tx);
      const [target] = await tx
        .select({ role: userTable.role })
        .from(userTable)
        .where(eq(userTable.id, userId));
      if (target?.role === "admin" && role !== "admin" && (await countAdmins(tx)) <= 1) {
        return "last-admin" as const;
      }
      const [row] = await tx
        .update(userTable)
        .set({ role, updatedAt: new Date() })
        .where(eq(userTable.id, userId))
        .returning({
          id: userTable.id,
          name: userTable.name,
          email: userTable.email,
          role: userTable.role,
        });
      return row;
    });

    if (result === "last-admin") {
      return NextResponse.json(
        { error: "Tidak dapat menurunkan peran Admin terakhir." },
        { status: 400 }
      );
    }
    const updated = result;

    if (!updated) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    metric("tilik.admin.role_updated", 1, { outcome: "success", role });
    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/admin/users error:", error);
    metric("tilik.admin.role_updated", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal mengubah peran pengguna." }, { status: 500 });
  }
}
