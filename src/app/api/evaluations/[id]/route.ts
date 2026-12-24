import crypto from "node:crypto";
import { metric } from "@vercel/functions";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  evaluationEvents,
  evaluations,
  type EvaluationAction,
  type EvaluationRecord,
} from "@/db/schema";
import { completionProblem } from "@/lib/completion";
import { ALL_INDICATORS } from "@/lib/instrument";
import { getCurrentUser, type SessionUser } from "@/lib/session";
import { computeEvaluationSummary, describeResult } from "@/lib/stats";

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
  /** Wajib saat evaluasi yang sudah selesai dibuka kembali. */
  reason: z.string().trim().min(5, "Alasan terlalu singkat.").max(500).optional(),
});

type PatchInput = z.infer<typeof patchEvaluationSchema>;

type Transaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type UpdateResult = { item: EvaluationRecord } | { error: string; status: number };

const LOCKED_MESSAGE =
  "Evaluasi ini sudah diselesaikan. Buka kembali dari halaman laporan untuk mengubahnya.";

async function updateEvaluation(
  tx: Transaction,
  id: string,
  { status: nextStatus, reason, scores, evidenceNotes, ...fields }: PatchInput,
  actor: SessionUser
): Promise<UpdateResult> {
  // Baris dikunci agar dua simpanan bersamaan tidak saling menimpa.
  const [existing] = await tx
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, id))
    .for("update");
  if (!existing) return { error: "Evaluasi tidak ditemukan.", status: 404 };
  const isOwner = existing.userId === actor.id;
  if (!isOwner && actor.role !== "admin") {
    return { error: "Anda tidak memiliki akses untuk mengubah evaluasi ini.", status: 403 };
  }

  const log = (action: EvaluationAction, detail: string) =>
    tx.insert(evaluationEvents).values({
      id: crypto.randomUUID(),
      evaluationId: id,
      actorId: actor.id,
      actorName: actor.name,
      action,
      detail,
    });
  const save = async (values: Partial<EvaluationRecord>): Promise<UpdateResult> => {
    const [item] = await tx
      .update(evaluations)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(evaluations.id, id))
      .returning();
    return { item };
  };

  if (existing.status === "completed") {
    if (nextStatus === "draft") {
      if (!reason) return { error: "Tuliskan alasan membuka kembali evaluasi.", status: 400 };
      const before = computeEvaluationSummary(existing.scores);
      await log("reopened", `${reason} (hasil sebelumnya: ${describeResult(before)})`);
      return save({ status: "draft" });
    }
    // Setelah selesai, hanya rencana tindak lanjut yang masih boleh ditulis.
    const onlyRecommendation =
      !scores && !evidenceNotes && Object.keys(fields).every((key) => key === "recommendation");
    if (!onlyRecommendation) return { error: LOCKED_MESSAGE, status: 409 };
    if (fields.recommendation === undefined || fields.recommendation === existing.recommendation) {
      return { item: existing };
    }
    await log("recommendation", "");
    return save({ recommendation: fields.recommendation });
  }

  const pickKnown = <T,>(values: Record<string, T> | undefined) =>
    Object.fromEntries(
      ALL_INDICATORS.filter(({ code }) => values?.[code] !== undefined).map(({ code }) => [
        code,
        values![code],
      ])
    );
  const merged = {
    ...existing,
    ...fields,
    scores: { ...existing.scores, ...pickKnown(scores) },
    evidenceNotes: { ...existing.evidenceNotes, ...pickKnown(evidenceNotes) },
  };
  const summary = computeEvaluationSummary(merged.scores);

  if (nextStatus === "completed") {
    const problem = completionProblem(merged, summary.answeredCount);
    if (problem) return { error: problem, status: 400 };
  }

  // Simpan otomatis Admin dicatat sekali per rangkaian, bukan tiap ketikan.
  if (!isOwner) {
    const [last] = await tx
      .select({ action: evaluationEvents.action, actorId: evaluationEvents.actorId })
      .from(evaluationEvents)
      .where(eq(evaluationEvents.evaluationId, id))
      .orderBy(desc(evaluationEvents.createdAt))
      .limit(1);
    if (last?.action !== "edited_by_admin" || last.actorId !== actor.id) {
      await log("edited_by_admin", "");
    }
  }
  if (nextStatus === "completed") await log("completed", describeResult(summary));

  return save({
    ...fields,
    scores: merged.scores,
    evidenceNotes: merged.evidenceNotes,
    status: nextStatus ?? existing.status,
    answeredCount: summary.answeredCount,
    totalScore: summary.totalScore,
    percentage: Number(summary.percentage.toFixed(2)),
    categoryCode: summary.answeredCount > 0 ? summary.category.code : null,
  });
}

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
    const parsed = patchEvaluationSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await getDb().transaction((tx) =>
      updateEvaluation(tx, id, parsed.data, currentUser)
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    metric("tilik.evaluations.updated", 1, {
      outcome: "success",
      status: result.item.status,
    });
    return NextResponse.json({ item: result.item });
  } catch (error) {
    console.error("PATCH /api/evaluations/[id] error:", error);
    metric("tilik.evaluations.updated", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal menyimpan perubahan evaluasi." }, { status: 500 });
  } finally {
    metric("tilik.evaluations.duration_ms", performance.now() - startedAt, { method: "PATCH" });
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
    metric("tilik.evaluations.deleted", 1, { outcome: "success" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/evaluations/[id] error:", error);
    metric("tilik.evaluations.deleted", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal menghapus evaluasi." }, { status: 500 });
  } finally {
    metric("tilik.evaluations.duration_ms", performance.now() - startedAt, { method: "DELETE" });
  }
}
