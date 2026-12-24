import { metric } from "@vercel/functions";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { evaluations, user as userTable } from "@/db/schema";
import { ALL_INDICATORS } from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";
import { computeEvaluationSummary, formatDecimalId } from "@/lib/stats";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[;"\t,]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return NextResponse.json({ error: "Hanya Admin yang dapat mengekspor rekap seluruh lembaga." }, { status: 403 });
  }

  const db = getDb();
  const rows = await db
    .select({
      evaluation: evaluations,
      ownerName: userTable.name,
      ownerEmail: userTable.email,
    })
    .from(evaluations)
    .leftJoin(userTable, eq(evaluations.userId, userTable.id))
    .orderBy(desc(evaluations.updatedAt));

  const header = [
    "ID",
    "Status",
    "Tanggal Evaluasi",
    "Nama Satuan PAUD",
    "Nama Program",
    "Tema/Topik",
    "Pendidik/Guru",
    "Kelompok Usia",
    "Periode",
    "Nama Evaluator",
    "Akun Evaluator",
    "D1 Perencanaan (Maks 36)",
    "D2 Pelaksanaan (Maks 40)",
    "D3 Dukungan (Maks 36)",
    "D4 Hasil (Maks 40)",
    "Total Skor (Maks 152)",
    "Persentase (%)",
    "Kategori Mutu",
    ...ALL_INDICATORS.map((ind) => ind.code),
  ];

  const lines = [
    header.map(csvCell).join(";"),
    ...rows.map(({ evaluation: ev, ownerName, ownerEmail }) => {
      const summary = computeEvaluationSummary(ev.scores, ev.evidenceNotes);
      const row = [
        ev.id,
        ev.status === "completed" ? "Selesai" : "Draf",
        ev.tanggalEvaluasi,
        ev.satuanPaud,
        ev.namaProgram,
        ev.temaTopik,
        ev.namaPendidik,
        ev.kelompokUsia,
        ev.periodePelaksanaan,
        ev.namaEvaluator,
        ownerEmail ? `${ownerName ?? ""} (${ownerEmail})` : ownerName ?? "",
        summary.dimensions[0].score,
        summary.dimensions[1].score,
        summary.dimensions[2].score,
        summary.dimensions[3].score,
        summary.totalScore,
        formatDecimalId(summary.percentage, 2),
        ev.status === "completed" ? summary.category.title : "Draf",
        ...ALL_INDICATORS.map((ind) => ev.scores?.[ind.code] || ""),
      ];
      return row.map(csvCell).join(";");
    }),
  ];

  metric("sipena.admin.exported", 1, { outcome: "success" });
  const dateStr = new Date().toISOString().slice(0, 10);
  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="SIPENA-Rekap-Semua-Lembaga-${dateStr}.csv"`,
    },
  });
}
