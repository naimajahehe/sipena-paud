import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { user as userTable } from "@/db/schema";
import { getAuth } from "@/lib/auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "evaluator";
  institution: string;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user?.id) {
    return null;
  }

  const db = getDb();
  const [dbUser] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      role: userTable.role,
      institution: userTable.institution,
    })
    .from(userTable)
    .where(eq(userTable.id, session.user.id))
    .limit(1);

  if (!dbUser) {
    return null;
  }

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role === "admin" ? "admin" : "evaluator",
    institution: dbUser.institution ?? "",
  };
}

export async function requireUser(): Promise<SessionUser> {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/masuk");
  }
  return current;
}

export async function requireAdmin(): Promise<SessionUser> {
  const current = await requireUser();
  if (current.role !== "admin") {
    redirect("/beranda");
  }
  return current;
}
