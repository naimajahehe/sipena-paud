import crypto from "node:crypto";
import { metric } from "@vercel/functions";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { instrumentLabs } from "@/db/schema";
import { TOTAL_INDICATORS } from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const putLabSchema = z.object({
  title: z.string().max(200),
  raterCount: z.number().int().min(2).max(25),
  rows: z.array(z.array(z.number().int().min(0).max(4))).length(TOTAL_INDICATORS),
});

function createBlankLab(mode: "aiken" | "kappa") {
  const raterCount = mode === "aiken" ? 5 : 2;
  return {
    mode,
    title: "",
    raterCount,
    rows: Array.from({ length: TOTAL_INDICATORS }, () => Array<number>(raterCount).fill(0)),
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ mode: string }> }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { mode } = await context.params;
  if (mode !== "aiken" && mode !== "kappa") {
    return NextResponse.json({ error: "Mode uji tidak dikenali." }, { status: 400 });
  }

  const db = getDb();
  const [saved] = await db
    .select()
    .from(instrumentLabs)
    .where(and(eq(instrumentLabs.userId, currentUser.id), eq(instrumentLabs.mode, mode)))
    .limit(1);

  if (!saved || saved.rows.length !== TOTAL_INDICATORS) {
    return NextResponse.json({ lab: createBlankLab(mode) });
  }

  return NextResponse.json({
    lab: {
      mode,
      title: saved.title,
      raterCount: saved.raterCount,
      rows: saved.rows,
      updatedAt: saved.updatedAt,
    },
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ mode: string }> }
) {
  const startedAt = performance.now();
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { mode } = await context.params;
    if (mode !== "aiken" && mode !== "kappa") {
      return NextResponse.json({ error: "Mode uji tidak dikenali." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = putLabSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format lembar uji tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, raterCount, rows } = parsed.data;
    if (mode === "aiken" && (raterCount < 3 || raterCount > 25)) {
      return NextResponse.json({ error: "Jumlah ahli Aiken's V harus antara 3 hingga 25." }, { status: 400 });
    }
    if (mode === "kappa" && raterCount !== 2) {
      return NextResponse.json({ error: "Uji Kappa membutuhkan tepat 2 evaluator." }, { status: 400 });
    }
    if (!rows.every((r) => r.length === raterCount)) {
      return NextResponse.json({ error: "Jumlah kolom pada setiap baris harus sama dengan jumlah penilai." }, { status: 400 });
    }

    const db = getDb();
    const now = new Date();
    const [existing] = await db
      .select({ id: instrumentLabs.id })
      .from(instrumentLabs)
      .where(and(eq(instrumentLabs.userId, currentUser.id), eq(instrumentLabs.mode, mode)))
      .limit(1);

    if (existing) {
      await db
        .update(instrumentLabs)
        .set({ title, raterCount, rows, updatedAt: now })
        .where(eq(instrumentLabs.id, existing.id));
    } else {
      await db.insert(instrumentLabs).values({
        id: crypto.randomUUID(),
        userId: currentUser.id,
        mode,
        title,
        raterCount,
        rows,
        updatedAt: now,
      });
    }

    metric("sipena.lab.saved", 1, { outcome: "success", mode });
    return NextResponse.json({ ok: true, updatedAt: now.toISOString() });
  } catch (error) {
    console.error("PUT /api/labs/[mode] error:", error);
    metric("sipena.lab.saved", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal menyimpan lembar uji instrumen." }, { status: 500 });
  } finally {
    metric("sipena.lab.duration_ms", performance.now() - startedAt);
  }
}
