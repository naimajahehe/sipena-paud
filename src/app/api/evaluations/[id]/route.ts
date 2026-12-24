import { metric } from "@vercel/functions";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { ALL_INDICATORS } from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";
import { computeEvaluationSummary } from "@/lib/stats";

export const dynamic = "force-dynamic";

const patchEvaluationSchema = z.object({
  satuanPaud: z.string().max(200).optional(),
  namaProgram: z.string().max(200).optional(),
  temaTopik: z.string().max(200).optional(),
  namaPendidik: z.string().max(200).optional(),
  kelompokUsia: z.string().max(120).optional(),
  periodePelaksanaan: z.string().max(120).optional(),
  tanggalEvaluasi: z.string().max(40).optional(),
  namaEvaluator: z.string().max(200).optional(),
  namaKepalaSekolah: z.string().max(200).optional(),
  scores: z.record(z.string(), z.number().int().min(0).max(4)).optional(),
  evidenceNotes: z.record(z.string(), z.string().max(2000)).optional(),
  dimensionNotes: z.array(z.string().max(3000)).length(4).optional(),
  recommendation: z.string().max(5000).optional(),
  status: z.enum(["draft", "completed"]).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const [record] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, id))
    .limit(1);

  if (!record) {
    return NextResponse.json({ error: "Evaluasi tidak ditemukan." }, { status: 404 });
  }
  if (record.userId !== currentUser.id && currentUser.role !== "admin") {
    return NextResponse.json({ error: "Anda tidak memiliki akses ke evaluasi ini." }, { status: 403 });
  }

  return NextResponse.json({ item: record });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const [existing] = await db
      .select()
      .from(evaluations)
      .where(eq(evaluations.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Evaluasi tidak ditemukan." }, { status: 404 });
    }
    if (existing.userId !== currentUser.id && currentUser.role !== "admin") {
      return NextResponse.json({ error: "Anda tidak memiliki akses untuk mengubah evaluasi ini." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = patchEvaluationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const mergedScores: Record<string, number> = { ...existing.scores };
    if (data.scores) {
      for (const ind of ALL_INDICATORS) {
        if (typeof data.scores[ind.code] === "number") {
          mergedScores[ind.code] = data.scores[ind.code];
        }
      }
    }

    const mergedEvidence: Record<string, string> = { ...existing.evidenceNotes };
    if (data.evidenceNotes) {
      for (const ind of ALL_INDICATORS) {
        if (typeof data.evidenceNotes[ind.code] === "string") {
          mergedEvidence[ind.code] = data.evidenceNotes[ind.code];
        }
      }
    }

    const satuanPaud = data.satuanPaud !== undefined ? data.satuanPaud : existing.satuanPaud;
    const namaProgram = data.namaProgram !== undefined ? data.namaProgram : existing.namaProgram;
    const summary = computeEvaluationSummary(mergedScores, mergedEvidence);

    let nextStatus = data.status ?? existing.status;
    if (nextStatus === "completed") {
      if (!summary.isComplete) {
        return NextResponse.json(
          { error: `Lengkapi seluruh ${summary.totalIndicators} indikator sebelum menyelesaikan evaluasi.` },
          { status: 400 }
        );
      }
      if (!satuanPaud.trim() || !namaProgram.trim()) {
        return NextResponse.json(
          { error: "Nama Satuan PAUD dan Nama Program wajib diisi sebelum menyelesaikan evaluasi." },
          { status: 400 }
        );
      }
    }

    const [updated] = await db
      .update(evaluations)
      .set({
        satuanPaud,
        namaProgram,
        temaTopik: data.temaTopik ?? existing.temaTopik,
        namaPendidik: data.namaPendidik ?? existing.namaPendidik,
        kelompokUsia: data.kelompokUsia ?? existing.kelompokUsia,
        periodePelaksanaan: data.periodePelaksanaan ?? existing.periodePelaksanaan,
        tanggalEvaluasi: data.tanggalEvaluasi ?? existing.tanggalEvaluasi,
        namaEvaluator: data.namaEvaluator ?? existing.namaEvaluator,
        namaKepalaSekolah: data.namaKepalaSekolah ?? existing.namaKepalaSekolah,
        scores: mergedScores,
        evidenceNotes: mergedEvidence,
        dimensionNotes: data.dimensionNotes ?? existing.dimensionNotes,
        recommendation: data.recommendation ?? existing.recommendation,
        status: nextStatus,
        answeredCount: summary.answeredCount,
        totalScore: summary.totalScore,
        percentage: Number(summary.percentage.toFixed(2)),
        categoryCode: summary.answeredCount > 0 ? summary.category.code : null,
        updatedAt: new Date(),
      })
      .where(eq(evaluations.id, id))
      .returning();

    metric("sipena.evaluations.updated", 1, {
      outcome: "success",
      status: updated.status,
    });
    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/evaluations/[id] error:", error);
    metric("sipena.evaluations.updated", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal menyimpan perubahan evaluasi." }, { status: 500 });
  } finally {
    metric("sipena.evaluations.duration_ms", performance.now() - startedAt, { method: "PATCH" });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const [existing] = await db
      .select({ id: evaluations.id, userId: evaluations.userId })
      .from(evaluations)
      .where(eq(evaluations.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Evaluasi tidak ditemukan." }, { status: 404 });
    }
    if (existing.userId !== currentUser.id && currentUser.role !== "admin") {
      return NextResponse.json({ error: "Anda tidak memiliki izin menghapus evaluasi ini." }, { status: 403 });
    }

    await db.delete(evaluations).where(eq(evaluations.id, id));
    metric("sipena.evaluations.deleted", 1, { outcome: "success" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/evaluations/[id] error:", error);
    metric("sipena.evaluations.deleted", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal menghapus evaluasi." }, { status: 500 });
  } finally {
    metric("sipena.evaluations.duration_ms", performance.now() - startedAt, { method: "DELETE" });
  }
}
