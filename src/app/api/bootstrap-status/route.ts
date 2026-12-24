import { count } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { user as userTable } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const [{ total }] = await db.select({ total: count() }).from(userTable);
    return NextResponse.json({ hasUsers: total > 0 });
  } catch {
    return NextResponse.json({ hasUsers: true });
  }
}
