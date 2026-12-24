"use client";

import {
  ArrowLeft,
  Download,
  Edit3,
  Loader2,
  Printer,
  Save,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { EvaluationEventRecord, EvaluationRecord } from "@/db/schema";
import { EvaluationHistory, ReopenEvaluation } from "./EvaluationHistory";
import { DIMENSIONS, SCORE_SCALE } from "@/lib/instrument";
import {
  computeEvaluationSummary,
  formatDecimalId,
  QUALITY_CATEGORIES,
} from "@/lib/stats";

interface Props {
  evaluation: EvaluationRecord;
  events: EvaluationEventRecord[];
  canEdit: boolean;
  backHref?: string;
}

export function EvaluationReportClient({
  evaluation,
  events,
  canEdit,
  backHref = "/riwayat",
}: Props) {
  const router = useRouter();
  const [recommendation, setRecommendation] = useState(
    evaluation.recommendation || ""
  );
  const [savingPlan, setSavingPlan] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [reopening, setReopening] = useState(false);

  const summary = useMemo(
    () =>
      computeEvaluationSummary(evaluation.scores, evaluation.evidenceNotes),
    [evaluation.scores, evaluation.evidenceNotes]
  );

  const isFinal = evaluation.status === "completed" && summary.isComplete;
  const revisions = events.filter((event) => event.action === "reopened").length;
  const missingCount = summary.totalIndicators - summary.answeredCount;

  async function handleSaveRecommendation() {
    setSavingPlan(true);
    setSavedNotice("");
    try {
      const res = await fetch(`/api/evaluations/${evaluation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendation }),
      });
      if (res.ok) {
        setSavedNotice("Rekomendasi berhasil disimpan.");
        router.refresh();
      } else {
        setSavedNotice("Gagal menyimpan rekomendasi. Coba lagi.");
      }
    } catch {
      setSavedNotice("Koneksi terputus. Rekomendasi belum tersimpan, coba lagi.");
    } finally {
      setSavingPlan(false);
    }
  }

  function handleExportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      instrumentVersion: "TILIK-38-V1",
      evaluation,
      summary: {
        totalScore: summary.totalScore,
        maxScore: summary.maxScore,
        percentage: Number(summary.percentage.toFixed(2)),
        category: isFinal ? summary.category.title : null,
        isFinal,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tilik-Laporan-${(evaluation.satuanPaud || "PAUD")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .slice(0, 40)}-${evaluation.tanggalEvaluasi || "laporan"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  const formattedDate = evaluation.tanggalEvaluasi
    ? new Date(`${evaluation.tanggalEvaluasi}T00:00:00`).toLocaleDateString(
        "id-ID",
        { day: "numeric", month: "long", year: "numeric" }
      )
    : "........................";

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && evaluation.status !== "completed" && (
            <Link
              href={`/evaluasi/${evaluation.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit Evaluasi</span>
            </Link>
          )}
          {canEdit && evaluation.status === "completed" && (
            <button
              type="button"
              onClick={() => setReopening(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist"
            >
              <Edit3 className="h-4 w-4" />
              <span>Ubah evaluasi</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist"
          >
            <Download className="h-4 w-4" />
            <span>Unduh JSON</span>
          </button>
          {isFinal && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
          )}
        </div>
      </div>

      {!isFinal && (
        <section className="rounded-2xl border border-sun-soft bg-sun-soft p-5 text-sun-ink">
          <h2 className="text-lg font-bold">Draf, bukan laporan resmi</h2>
          <p className="mt-1 text-sm">
            {missingCount > 0
              ? `${missingCount} dari ${summary.totalIndicators} indikator belum diberi skor.`
              : "Semua indikator sudah diberi skor, tetapi evaluasi belum diselesaikan."}{" "}
            Kategori mutu, kolom pengesahan, dan tombol cetak muncul setelah
            evaluasi diselesaikan.
          </p>
          {canEdit && (
            <Link
              href={`/evaluasi/${evaluation.id}`}
              className="no-print mt-3 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Lanjutkan pengisian
            </Link>
          )}
        </section>
      )}

      {reopening && (
        <ReopenEvaluation id={evaluation.id} onCancel={() => setReopening(false)} />
      )}

      {/* Report Header & Identity */}
      <section className="print-card print-break-avoid rounded-3xl bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="text-xs font-bold text-muted">
              {isFinal
                ? "Tilik · Laporan Resmi Evaluasi Pembelajaran PAUD"
                : "Tilik · Draf Evaluasi Pembelajaran PAUD"}
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {evaluation.namaProgram || "Evaluasi Pembelajaran PAUD"}
            </h1>
            <p className="mt-1 text-sm font-medium text-muted">
              {evaluation.satuanPaud || "Satuan PAUD belum diisi"} ·{" "}
              {formattedDate}
            </p>
            {isFinal && revisions > 0 && (
              <p className="mt-1 text-sm text-muted">Revisi ke-{revisions}</p>
            )}
          </div>
          <span
            className={`inline-flex items-center rounded-xl border px-3.5 py-1.5 text-xs font-bold ${isFinal ? summary.category.badgeClass : "border-soft bg-soft text-muted"}`}
          >
            {isFinal ? summary.category.title : "Draf"}
          </span>
        </div>

        {/* Identity Grid + Score Summary */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          {/* Score Overview */}
          <div className="rounded-2xl border border-line bg-mist p-5">
            <div className="flex items-center gap-4">
              <div
                className="gauge-ring grid h-24 w-24 shrink-0 place-items-center rounded-full"
                style={
                  {
                    "--angle": `${Math.min(360, summary.percentage * 3.6)}deg`,
                  } as React.CSSProperties
                }
              >
                <div className="grid h-19.5 w-19.5 place-content-center rounded-full bg-white text-center">
                  <strong className="text-xl font-extrabold text-ink print:text-base">
                    {formatDecimalId(summary.percentage, 1)}%
                  </strong>
                  <span className="text-xs font-bold text-muted">
                    {isFinal ? `Kat. ${summary.category.code}` : "Sementara"}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-muted">
                  Persentase Ketercapaian
                </div>
                <div className="mt-0.5 text-2xl font-extrabold text-ink">
                  {summary.totalScore} / {summary.maxScore}{" "}
                  <span className="text-sm font-medium text-muted">
                    poin
                  </span>
                </div>
                <div className="mt-1 text-xs text-muted">
                  Rata-rata skor:{" "}
                  <strong>{formatDecimalId(summary.average, 2)} / 4,00</strong>{" "}
                  ({summary.answeredCount} / {summary.totalIndicators}{" "}
                  indikator)
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              {isFinal
                ? summary.category.description
                : "Persentase sementara dihitung terhadap skor maksimal seluruh indikator, jadi akan naik selama pengisian."}
            </p>
          </div>

          {/* 8 Identity Fields from DOCX */}
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-muted">
                Nama Satuan PAUD
              </dt>
              <dd className="font-semibold text-ink">
                {evaluation.satuanPaud || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Program / Kegiatan
              </dt>
              <dd className="font-semibold text-ink">
                {evaluation.namaProgram || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Tema / Topik Pembelajaran
              </dt>
              <dd className="font-medium text-ink">
                {evaluation.temaTopik || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Nama Pendidik / Guru
              </dt>
              <dd className="font-medium text-ink">
                {evaluation.namaPendidik || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Kelompok Usia / Kelas
              </dt>
              <dd className="font-medium text-ink">
                {evaluation.kelompokUsia || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Periode Pelaksanaan
              </dt>
              <dd className="font-medium text-ink">
                {evaluation.periodePelaksanaan || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Hari / Tanggal Evaluasi
              </dt>
              <dd className="font-medium text-ink">{formattedDate}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">
                Nama Evaluator
              </dt>
              <dd className="font-medium text-ink">
                {evaluation.namaEvaluator || "—"}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Rekapitulasi 4 Dimensi (sesuai format tabel DOCX) */}
      <section className="print-card print-break-avoid rounded-3xl bg-white p-6">
        <h2 className="text-lg font-bold text-ink">
          Rekapitulasi Skor per Dimensi
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-soft text-xs text-ink">
                <th className="border border-line px-3 py-2 text-left">
                  Dimensi Evaluasi
                </th>
                <th className="border border-line px-3 py-2 text-center">
                  Jumlah Indikator
                </th>
                <th className="border border-line px-3 py-2 text-center">
                  Skor Maksimal
                </th>
                <th className="border border-line px-3 py-2 text-center">
                  Skor Diperoleh
                </th>
                <th className="border border-line px-3 py-2 text-center">
                  Persentase
                </th>
                <th className="border border-line px-3 py-2 text-center">
                  Kategori
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.dimensions.map((dim) => (
                <tr key={dim.id}>
                  <td className="border border-line px-3 py-2 font-semibold">
                    {dim.name}
                  </td>
                  <td className="border border-line px-3 py-2 text-center tabular-nums">
                    {dim.indicatorCount}
                  </td>
                  <td className="border border-line px-3 py-2 text-center tabular-nums">
                    {dim.maxScore}
                  </td>
                  <td className="border border-line px-3 py-2 text-center font-bold tabular-nums">
                    {dim.score}
                  </td>
                  <td className="border border-line px-3 py-2 text-center tabular-nums">
                    {formatDecimalId(dim.percentage, 2)}%
                  </td>
                  <td className="border border-line px-3 py-2 text-center text-xs font-bold">
                    {isFinal
                      ? `${dim.category.code} (${dim.category.shortLabel})`
                      : `${dim.answeredCount} / ${dim.indicatorCount} terisi`}
                  </td>
                </tr>
              ))}
              <tr className="bg-mist font-bold">
                <td className="border border-line px-3 py-2.5">Jumlah</td>
                <td className="border border-line px-3 py-2.5 text-center tabular-nums">
                  {summary.totalIndicators}
                </td>
                <td className="border border-line px-3 py-2.5 text-center tabular-nums">
                  {summary.maxScore}
                </td>
                <td className="border border-line px-3 py-2.5 text-center tabular-nums">
                  {summary.totalScore}
                </td>
                <td className="border border-line px-3 py-2.5 text-center tabular-nums text-brand">
                  {formatDecimalId(summary.percentage, 2)}%
                </td>
                <td className="border border-line px-3 py-2.5 text-center text-xs text-brand">
                  {isFinal ? summary.category.title : "Belum ditetapkan"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-2 rounded-xl bg-mist p-3.5 text-xs text-muted sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(QUALITY_CATEGORIES).map((cat) => (
            <div
              key={cat.code}
              className={`rounded-lg border px-2.5 py-2 ${
                isFinal && cat.code === summary.category.code
                  ? cat.badgeClass
                  : "border-line bg-white"
              }`}
            >
              <div className="font-bold">
                {cat.rangeLabel} · Kategori {cat.code}
              </div>
              <div>{cat.shortLabel}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority Improvement & Recommendation */}
      <section className="print-card rounded-3xl bg-white p-6">
        <h2 className="text-lg font-bold text-ink">
          Prioritas Perbaikan &amp; Rekomendasi Tindak Lanjut
        </h2>

        {summary.weakIndicators.length > 0 ? (
          <div className="mt-3 space-y-2.5">
            <p className="text-xs text-muted">
              Terdapat <strong>{summary.weakIndicators.length} indikator</strong>{" "}
              dengan skor 1 atau 2, diurutkan dari yang terendah
              {summary.weakIndicators.length > 6
                ? " (6 teratas ditampilkan; selebihnya ada di rincian per dimensi)"
                : ""}
              :
            </p>
            {summary.weakIndicators.slice(0, 6).map((item) => (
              <div
                key={item.code}
                className="print-break-avoid rounded-xl border border-line bg-mist p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    {item.code} · {item.aspect} ({item.dimensionName})
                  </strong>
                  <span className="rounded-md bg-soft-hover px-2 py-0.5 font-bold">
                    Skor {item.score}
                  </span>
                </div>
                <p className="mt-1 text-muted">{item.statement}</p>
                {item.note && (
                  <p className="mt-1 italic text-muted">
                    Bukti/Catatan: {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : !isFinal ? (
          <p className="mt-2 text-sm text-muted">
            Prioritas perbaikan muncul setelah ada indikator yang diberi skor 1
            atau 2.
          </p>
        ) : (
          <p className="mt-2 rounded-xl bg-mist p-3.5 text-xs font-medium text-ink">
            Seluruh indikator mencapai skor 3 (Terpenuhi) atau 4 (Sangat
            Terpenuhi). Dokumentasikan praktik baik yang sudah konsisten untuk
            dipertahankan dan dibagikan.
          </p>
        )}

        <div className="mt-5">
          <div className="mb-1.5 text-sm font-bold text-ink">
            Catatan &amp; Rencana Tindak Lanjut
          </div>
          {canEdit ? (
            <div className="no-print space-y-2">
              <textarea
                rows={4}
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                placeholder="Tuliskan rekomendasi perbaikan, penanggung jawab, dan jadwal tindak lanjut..."
                className="w-full rounded-xl border border-control bg-mist px-3.5 py-2.5 text-sm outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveRecommendation}
                  disabled={savingPlan}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
                >
                  {savingPlan ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Simpan Rekomendasi</span>
                </button>
                {savedNotice && (
                  <span className="text-xs font-medium text-brand">
                    {savedNotice}
                  </span>
                )}
              </div>
            </div>
          ) : null}

          <div
            className={`${canEdit ? "hidden print-only" : ""} mt-1 whitespace-pre-wrap rounded-xl border border-line bg-mist p-3.5 text-sm text-ink`}
          >
            {recommendation.trim() || "Belum ada catatan rekomendasi tambahan."}
          </div>
        </div>
      </section>

      {/* Full Indicator Breakdown by Dimension */}
      {DIMENSIONS.map((dim) => {
        const dimSummary = summary.dimensions[dim.index];
        const dimNote = evaluation.dimensionNotes?.[dim.index] || "";
        return (
          <section
            key={dim.id}
            className="print-card rounded-3xl bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Dimensi {dim.index + 1}: {dim.name}
                </h2>
                <p className="text-xs text-muted">
                  Skor {dimSummary.score} / {dimSummary.maxScore} (
                  {formatDecimalId(dimSummary.percentage, 2)}%) ·{" "}
                  {isFinal
                    ? `Kategori ${dimSummary.category.code}`
                    : `${dimSummary.answeredCount} / ${dimSummary.indicatorCount} terisi`}
                </p>
              </div>
            </div>

            {dimNote.trim() && (
              <div className="mt-3 rounded-xl bg-mist p-3 text-xs text-muted">
                <strong>Catatan Dimensi:</strong> {dimNote}
              </div>
            )}

            <div className="mt-4 divide-y divide-line">
              {dim.indicators.map((ind) => {
                const score = evaluation.scores?.[ind.code] || 0;
                const scaleObj = SCORE_SCALE.find((s) => s.value === score);
                const evNote = evaluation.evidenceNotes?.[ind.code] || "";
                return (
                  <div key={ind.code} className="print-break-avoid py-3 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="mr-2 inline-block rounded bg-soft px-1.5 py-0.5 text-xs font-bold text-brand">
                          {ind.code}
                        </span>
                        <span className="font-bold text-ink">
                          {ind.aspect}
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {ind.statement}
                        </p>
                        {evNote.trim() && (
                          <p className="mt-1.5 rounded-lg bg-mist px-2.5 py-1.5 text-xs text-muted">
                            <strong>Bukti/Catatan:</strong> {evNote}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="inline-block rounded-lg bg-mist px-2.5 py-1 text-xs font-bold text-brand">
                          {score > 0 ? `Skor ${score}` : "Kosong"}
                        </span>
                        {scaleObj && (
                          <div className="mt-0.5 text-xs text-muted">
                            {scaleObj.shortLabel}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Signature Block (matching DOCX) */}
      {isFinal && (
      <section className="print-card print-break-avoid rounded-3xl bg-white p-6">
        <div className="text-right text-xs text-muted">
          {evaluation.satuanPaud || "........................"}, {formattedDate}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-8 text-center text-xs sm:grid-cols-3">
          <div>
            <p className="font-semibold text-ink">Kepala Sekolah</p>
            <div className="h-16" />
            <p className="font-bold text-ink">
              {evaluation.namaKepalaSekolah || "........................................"}
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">
              Pendidik / Guru Kelas
            </p>
            <div className="h-16" />
            <p className="font-bold text-ink">
              {evaluation.namaPendidik || "........................................"}
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">Evaluator</p>
            <div className="h-16" />
            <p className="font-bold text-ink">
              {evaluation.namaEvaluator || "........................................"}
            </p>
          </div>
        </div>
      </section>
      )}

      <EvaluationHistory events={events} />
    </div>
  );
}
