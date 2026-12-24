import crypto from "node:crypto";
import { metric } from "@vercel/functions";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { evaluationEvents, evaluations } from "@/db/schema";
import { completionProblem } from "@/lib/completion";
import { APP_TIME_ZONE, todayIso } from "@/lib/dates";
import {
  ALL_INDICATORS,
  createEmptyEvidenceNotes,
  createEmptyScores,
} from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";
import { computeEvaluationSummary, describeResult } from "@/lib/stats";

export const dynamic = "force-dynamic";

const createEvaluationSchema = z
  .object({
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
  })
  .optional();

export async function GET() {
  const startedAt = performance.now();
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(evaluations)
      .where(eq(evaluations.userId, currentUser.id))
      .orderBy(desc(evaluations.updatedAt));

    metric("tilik.evaluations.list", 1, { outcome: "success", scope: "self" });
    return NextResponse.json({ items: rows });
  } catch (error) {
    console.error("GET /api/evaluations error:", error);
    metric("tilik.evaluations.list", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal memuat daftar evaluasi." }, { status: 500 });
  } finally {
    metric("tilik.evaluations.duration_ms", performance.now() - startedAt, { method: "GET" });
  }
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    let body: unknown = {};
    try {
      const text = await request.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
    }

    const parsed = createEvaluationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data evaluasi tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data ?? {};
    const scores = createEmptyScores();
    if (input.scores) {
      for (const ind of ALL_INDICATORS) {
        const val = input.scores[ind.code];
        if (typeof val === "number" && val >= 0 && val <= 4) {
          scores[ind.code] = val;
        }
      }
    }

    const evidenceNotes = createEmptyEvidenceNotes();
    if (input.evidenceNotes) {
      for (const ind of ALL_INDICATORS) {
        if (typeof input.evidenceNotes[ind.code] === "string") {
          evidenceNotes[ind.code] = input.evidenceNotes[ind.code];
        }
      }
    }

    const summary = computeEvaluationSummary(scores, evidenceNotes);
    const satuanPaud = (input.satuanPaud ?? currentUser.institution ?? "").trim();
    const namaProgram = (input.namaProgram ?? "").trim();
    const namaEvaluator = (input.namaEvaluator ?? currentUser.name ?? "").trim();
    const tanggalEvaluasi = input.tanggalEvaluasi || todayIso(APP_TIME_ZONE);
    const canComplete =
      input.status === "completed" &&
      completionProblem(
        { satuanPaud, namaProgram, namaEvaluator, tanggalEvaluasi },
        summary.answeredCount
      ) === null;

    const id = crypto.randomUUID();
    const now = new Date();
    const db = getDb();

    const [created] = await db
      .insert(evaluations)
      .values({
        id,
        userId: currentUser.id,
        satuanPaud,
        namaProgram,
        temaTopik: (input.temaTopik ?? "").trim(),
        namaPendidik: (input.namaPendidik ?? "").trim(),
        kelompokUsia: (input.kelompokUsia ?? "").trim(),
        periodePelaksanaan: (input.periodePelaksanaan ?? "").trim(),
        tanggalEvaluasi,
        namaEvaluator,
        namaKepalaSekolah: (input.namaKepalaSekolah ?? "").trim(),
        scores,
        evidenceNotes,
        dimensionNotes: input.dimensionNotes ?? ["", "", "", ""],
        recommendation: input.recommendation ?? "",
        status: canComplete ? "completed" : "draft",
        answeredCount: summary.answeredCount,
        totalScore: summary.totalScore,
        percentage: Number(summary.percentage.toFixed(2)),
        categoryCode: summary.answeredCount > 0 ? summary.category.code : null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    // Evaluasi yang langsung selesai hanya berasal dari impor cadangan.
    if (canComplete) {
      await db.insert(evaluationEvents).values({
        id: crypto.randomUUID(),
        evaluationId: id,
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: "completed",
        detail: `Diimpor dari cadangan. ${describeResult(summary)}`,
      });
    }

    metric("tilik.evaluations.created", 1, {
      outcome: "success",
      status: created.status,
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/evaluations error:", error);
    metric("tilik.evaluations.created", 1, { outcome: "error" });
    return NextResponse.json({ error: "Gagal membuat evaluasi baru." }, { status: 500 });
  } finally {
    metric("tilik.evaluations.duration_ms", performance.now() - startedAt, { method: "POST" });
  }
}
