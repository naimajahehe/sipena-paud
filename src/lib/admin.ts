import { createHash, timingSafeEqual } from "node:crypto";
import { count, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { user as userTable } from "@/db/schema";

const MIN_CODE_LENGTH = 12;

type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/** Perubahan peran Admin berjalan satu per satu, bukan bersamaan. */
export async function lockAdminRoles(tx: Transaction) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('admin-roles'))`);
}

export async function countAdmins(db: Transaction | ReturnType<typeof getDb>) {
  const [{ total }] = await db
    .select({ total: count() })
    .from(userTable)
    .where(eq(userTable.role, "admin"));
  return total;
}

/** null bila ADMIN_SETUP_CODE belum diatur atau terlalu pendek. */
export function checkSetupCode(input: string): boolean | null {
  const expected = process.env.ADMIN_SETUP_CODE ?? "";
  if (expected.length < MIN_CODE_LENGTH) return null;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(input), digest(expected));
}
