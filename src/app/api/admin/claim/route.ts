import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { user as userTable } from "@/db/schema";
import { checkSetupCode, countAdmins, lockAdminRoles } from "@/lib/admin";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const claimSchema = z.object({ code: z.string().min(1).max(200) });

/** Menjadikan akun yang sedang masuk sebagai Admin pertama. */
export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const parsed = claimSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Isi kode aktivasi." }, { status: 400 });
  }

  const matches = checkSetupCode(parsed.data.code.trim());
  if (matches === null) {
    return NextResponse.json(
      { error: "ADMIN_SETUP_CODE belum diatur di server (minimal 12 karakter)." },
      { status: 503 }
    );
  }
  if (!matches) {
    return NextResponse.json({ error: "Kode aktivasi tidak cocok." }, { status: 403 });
  }

  const claimed = await getDb().transaction(async (tx) => {
    await lockAdminRoles(tx);
    if ((await countAdmins(tx)) > 0) return false;
    await tx
      .update(userTable)
      .set({ role: "admin", updatedAt: new Date() })
      .where(eq(userTable.id, currentUser.id));
    return true;
  });

  if (!claimed) {
    return NextResponse.json(
      { error: "Admin sudah ada. Minta Admin tersebut mengubah peran akun Anda." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true });
}
