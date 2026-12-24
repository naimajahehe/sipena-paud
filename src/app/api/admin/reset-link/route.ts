import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { user as userTable } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const VALID_FOR_MS = 24 * 60 * 60 * 1000;
const resetSchema = z.object({ userId: z.string().min(1) });

/** Tautan sekali pakai untuk diteruskan Admin ke pengguna yang lupa sandi. */
export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return NextResponse.json({ error: "Hanya Admin yang dapat membuat tautan ini." }, { status: 403 });
  }

  const parsed = resetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const [target] = await getDb()
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.id, parsed.data.userId))
    .limit(1);
  if (!target) {
    return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }

  const token = randomBytes(32).toString("base64url");
  const { internalAdapter } = await getAuth().$context;
  await internalAdapter.createVerificationValue({
    identifier: `reset-password:${token}`,
    value: target.id,
    expiresAt: new Date(Date.now() + VALID_FOR_MS),
  });
  return NextResponse.json({ path: `/atur-ulang-sandi?token=${token}` });
}
