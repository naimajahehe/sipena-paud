"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Loader2,
  MessageSquareText,
  Save,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EvaluationRecord } from "@/db/schema";
import {
  ALL_INDICATORS,
  DIMENSIONS,
  IDENTITY_FIELDS,
  SCORE_SCALE,
  TOTAL_INDICATORS,
} from "@/lib/instrument";
import { computeEvaluationSummary, formatDecimalId } from "@/lib/stats";

interface Props {
  initialData: EvaluationRecord;
}

type IdentityKey = (typeof IDENTITY_FIELDS)[number]["key"];

export function EvaluationWizard({ initialData }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<number>(0);
  const [identity, setIdentity] = useState<Record<IdentityKey, string>>({
    satuanPaud: initialData.satuanPaud || "",
    namaProgram: initialData.namaProgram || "",
    temaTopik: initialData.temaTopik || "",
    namaPendidik: initialData.namaPendidik || "",
    kelompokUsia: initialData.kelompokUsia || "",
    periodePelaksanaan: initialData.periodePelaksanaan || "",
    tanggalEvaluasi:
      initialData.tanggalEvaluasi || new Date().toISOString().slice(0, 10),
    namaEvaluator: initialData.namaEvaluator || "",
    namaKepalaSekolah: initialData.namaKepalaSekolah || "",
  });
  const [scores, setScores] = useState<Record<string, number>>(
    initialData.scores ?? {}
  );
  const [evidenceNotes, setEvidenceNotes] = useState<Record<string, string>>(
    initialData.evidenceNotes ?? {}
  );
  const [dimensionNotes, setDimensionNotes] = useState<string[]>(
    initialData.dimensionNotes?.length === 4
      ? initialData.dimensionNotes
      : ["", "", "", ""]
  );
  const [recommendation, setRecommendation] = useState<string>(
    initialData.recommendation || ""
  );
  const [openNoteCodes, setOpenNoteCodes] = useState<Record<string, boolean>>(
    () => {
      const initial: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(initialData.evidenceNotes ?? {})) {
        if (v && v.trim()) initial[k] = true;
      }
      return initial;
    }
  );
  const [showRubric, setShowRubric] = useState(false);

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("saved");
  const [saveError, setSaveError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestPayloadRef = useRef({
    identity,
    scores,
    evidenceNotes,
    dimensionNotes,
    recommendation,
  });

  latestPayloadRef.current = {
    identity,
    scores,
    evidenceNotes,
    dimensionNotes,
    recommendation,
  };

  const summary = useMemo(
    () => computeEvaluationSummary(scores, evidenceNotes),
    [scores, evidenceNotes]
  );

  const persist = useCallback(
    async (statusOverride?: "draft" | "completed") => {
      const p = latestPayloadRef.current;
      setSaveState("saving");
      setSaveError("");
      try {
        const res = await fetch(`/api/evaluations/${initialData.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...p.identity,
            scores: p.scores,
            evidenceNotes: p.evidenceNotes,
            dimensionNotes: p.dimensionNotes,
            recommendation: p.recommendation,
            ...(statusOverride ? { status: statusOverride } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSaveState("error");
          setSaveError(data?.error || "Gagal menyimpan perubahan.");
          return false;
        }
        dirtyRef.current = false;
        setSaveState("saved");
        return true;
      } catch {
        setSaveState("error");
        setSaveError("Koneksi terputus saat menyimpan.");
        return false;
      }
    },
    [initialData.id]
  );

  const scheduleSave = useCallback(() => {
    dirtyRef.current = true;
    setSaveState("idle");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void persist();
    }, 650);
  }, [persist]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function updateIdentity(key: IdentityKey, value: string) {
    setIdentity((prev) => ({ ...prev, [key]: value }));
    scheduleSave();
  }

  function setIndicatorScore(code: string, val: number) {
    setScores((prev) => ({ ...prev, [code]: val }));
    scheduleSave();
  }

  function setIndicatorNote(code: string, text: string) {
    setEvidenceNotes((prev) => ({ ...prev, [code]: text }));
    scheduleSave();
  }

  function setDimNote(dimIdx: number, text: string) {
    setDimensionNotes((prev) => {
      const copy = [...prev];
      copy[dimIdx] = text;
      return copy;
    });
    scheduleSave();
  }

  function jumpToFirstMissing() {
    for (const dim of DIMENSIONS) {
      for (const ind of dim.indicators) {
        if (!scores[ind.code] || scores[ind.code] < 1) {
          setStep(dim.index + 1);
          setTimeout(() => {
            const el = document.getElementById(`ind-${ind.code}`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 80);
          return;
        }
      }
    }
    if (!identity.satuanPaud.trim() || !identity.namaProgram.trim()) {
      setStep(0);
    } else {
      setStep(5);
    }
  }

  async function handleSaveAndExit() {
    if (timerRef.current) clearTimeout(timerRef.current);
    await persist();
    router.push("/riwayat");
    router.refresh();
  }

  async function handleFinish() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSubmitting(true);
    const ok = await persist("completed");
    if (ok) {
      router.push(`/evaluasi/${initialData.id}/laporan`);
      router.refresh();
    } else {
      setSubmitting(false);
    }
  }

  const canComplete =
    summary.isComplete &&
    identity.satuanPaud.trim().length > 0 &&
    identity.namaProgram.trim().length > 0;

  const stepLabels = [
    "Identitas",
    ...DIMENSIONS.map((d) => d.shortName),
    "Tinjau",
  ];

  const activeDim = step >= 1 && step <= 4 ? DIMENSIONS[step - 1] : null;

  return (
    <div className="space-y-5">
      {/* Top Wizard Header */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[#356654]">
              Instrumen Evaluasi Pembelajaran PAUD · 38 Indikator
            </div>
            <h1 className="mt-0.5 truncate text-xl font-bold text-[#1e3b32]">
              {identity.namaProgram || "Evaluasi Pembelajaran Baru"}
              {identity.satuanPaud ? ` · ${identity.satuanPaud}` : ""}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f3f6f1] px-3 py-1.5 text-xs font-semibold text-[#3c564a]">
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#15503d]" />
                  <span>Menyimpan...</span>
                </>
              ) : saveState === "error" ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                  <span className="text-rose-700">Gagal simpan</span>
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tersimpan di cloud</span>
                </>
              )}
            </span>
            <strong className="rounded-lg bg-[#e3f2e9] px-3 py-1.5 text-xs font-bold tabular-nums text-[#15503d]">
              {summary.answeredCount} / {TOTAL_INDICATORS} indikator
            </strong>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#edf1ed]">
          <div
            className="h-full rounded-full bg-[#15503d] transition-all duration-300"
            style={{
              width: `${(summary.answeredCount / TOTAL_INDICATORS) * 100}%`,
            }}
          />
        </div>

        {/* Step Navigation Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {stepLabels.map((label, idx) => {
            const dimInfo = idx >= 1 && idx <= 4 ? summary.dimensions[idx - 1] : null;
            const dimDone = dimInfo && dimInfo.answeredCount === dimInfo.indicatorCount;
            const active = step === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setStep(idx);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-[#15503d] text-white"
                    : "bg-[#edf1e9] text-[#2c4a3e] hover:bg-[#dce8dc]"
                }`}
              >
                <span>{label}</span>
                {dimInfo && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : dimDone
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-white/80 text-[#586b62]"
                    }`}
                  >
                    {dimInfo.answeredCount}/{dimInfo.indicatorCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {saveError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
          >
            {saveError}
          </div>
        )}
      </section>

      {/* STEP 0: Identity */}
      {step === 0 && (
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
          <h2 className="text-xl font-bold text-[#1e3b32]">
            I. Identitas Evaluasi
          </h2>
          <p className="mt-1 text-sm text-[#586b62]">
            Lengkapi identitas satuan PAUD dan program pembelajaran. Perubahan
            disimpan otomatis ke database cloud. Hindari menuliskan identitas
            pribadi anak pada catatan pengamatan.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {IDENTITY_FIELDS.map((field) => (
              <div
                key={field.key}
                className={
                  field.key === "namaKepalaSekolah" ? "sm:col-span-2" : ""
                }
              >
                <label
                  htmlFor={`field-${field.key}`}
                  className="mb-1.5 block text-sm font-semibold text-[#1e3b32]"
                >
                  {field.label}
                  {field.required && (
                    <span className="ml-1 text-rose-600">*</span>
                  )}
                </label>
                <input
                  id={`field-${field.key}`}
                  type={field.type}
                  value={identity[field.key]}
                  onChange={(e) => updateIdentity(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* STEPS 1..4: Dimensions */}
      {activeDim && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#356654]">
                  Dimensi {activeDim.index + 1} dari 4 ·{" "}
                  {activeDim.indicators.length} Indikator (Skor Maks{" "}
                  {activeDim.indicators.length * 4})
                </div>
                <h2 className="mt-1 text-2xl font-bold text-[#1e3b32]">
                  {activeDim.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRubric((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf1e9] px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
              >
                <span>Petunjuk Skor 1–4</span>
                {showRubric ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#465b52]">
              <strong>Tujuan:</strong> {activeDim.objective}
            </p>
            <p className="mt-1.5 text-xs text-[#586b62]">
              <strong>Sumber bukti:</strong> {activeDim.evidenceSource}
            </p>

            {showRubric && (
              <div className="mt-4 grid gap-2.5 rounded-xl border border-[#e2eae2] bg-[#f8fbf7] p-4 sm:grid-cols-2">
                {SCORE_SCALE.map((s) => (
                  <div key={s.value} className="text-xs">
                    <span className="font-bold text-[#15503d]">
                      Skor {s.value} · {s.label}
                    </span>
                    <p className="mt-0.5 text-[#586b62]">{s.description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {activeDim.indicators.map((ind) => {
            const currentVal = scores[ind.code] || 0;
            const currentNote = evidenceNotes[ind.code] || "";
            const isNoteOpen = !!openNoteCodes[ind.code] || currentNote.length > 0;

            return (
              <article
                key={ind.code}
                id={`ind-${ind.code}`}
                className={`rounded-2xl border bg-white p-5 transition ${
                  currentVal > 0
                    ? "border-[#cde0d3]"
                    : "border-[#e2e4d9]"
                }`}
              >
                <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr] xl:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-xs font-bold text-white"
                        style={{ backgroundColor: activeDim.color }}
                      >
                        {ind.code}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wide text-[#356654]">
                        {ind.aspect}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[15px] font-semibold leading-snug text-[#1e3b32]">
                      {ind.statement}
                    </h3>
                  </div>

                  <div
                    role="group"
                    aria-label={`Skor indikator ${ind.code} ${ind.aspect}`}
                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    {SCORE_SCALE.map((opt) => {
                      const selected = currentVal === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setIndicatorScore(ind.code, opt.value)}
                          className={`flex flex-col items-center justify-center rounded-xl px-2 py-2.5 text-center transition ${
                            selected
                              ? "bg-[#15503d] text-white shadow-sm"
                              : "bg-[#edf1e9] text-[#1e3b32] hover:bg-[#dce8dc]"
                          }`}
                        >
                          <span className="text-lg font-extrabold leading-none">
                            {opt.value}
                          </span>
                          <span className="mt-1 text-[11px] font-medium leading-tight">
                            {opt.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Per-indicator Evidence / Observation Note */}
                <div className="mt-3 border-t border-[#eef2ec] pt-3">
                  {!isNoteOpen ? (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenNoteCodes((prev) => ({
                          ...prev,
                          [ind.code]: true,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#356654] hover:text-[#15503d] hover:underline"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      <span>Tambah Bukti / Catatan Pengamatan (opsional)</span>
                    </button>
                  ) : (
                    <div>
                      <label
                        htmlFor={`note-${ind.code}`}
                        className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#356654]"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                        <span>Bukti / Catatan Pengamatan ({ind.code})</span>
                      </label>
                      <textarea
                        id={`note-${ind.code}`}
                        rows={2}
                        value={currentNote}
                        onChange={(e) => setIndicatorNote(ind.code, e.target.value)}
                        placeholder="Tuliskan bukti nyata dokumen, aktivitas, atau catatan pengamatan untuk indikator ini..."
                        className="w-full rounded-xl border border-[#d6e0d7] bg-[#fafbf9] px-3 py-2 text-xs outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/15"
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {/* Dimension Summary Note */}
          <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
            <label
              htmlFor={`dim-note-${activeDim.index}`}
              className="mb-1.5 block text-sm font-bold text-[#1e3b32]"
            >
              Catatan Umum {activeDim.name}
            </label>
            <textarea
              id={`dim-note-${activeDim.index}`}
              rows={3}
              value={dimensionNotes[activeDim.index] || ""}
              onChange={(e) => setDimNote(activeDim.index, e.target.value)}
              placeholder={`Ringkasan temuan kuat atau kendala pada dimensi ${activeDim.name}...`}
              className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
            />
          </section>
        </div>
      )}

      {/* STEP 5: Review & Complete */}
      {step === 5 && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <h2 className="text-xl font-bold text-[#1e3b32]">
              Tinjau Kelengkapan &amp; Rekapitulasi Sementara
            </h2>

            {!canComplete ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-semibold">
                  Evaluasi belum lengkap untuk difinalisasi:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
                  {!identity.satuanPaud.trim() && (
                    <li>Nama Satuan PAUD belum diisi (Langkah Identitas).</li>
                  )}
                  {!identity.namaProgram.trim() && (
                    <li>
                      Nama Program / Kegiatan Pembelajaran belum diisi (Langkah
                      Identitas).
                    </li>
                  )}
                  {summary.answeredCount < TOTAL_INDICATORS && (
                    <li>
                      Masih ada{" "}
                      <strong>
                        {TOTAL_INDICATORS - summary.answeredCount} indikator
                      </strong>{" "}
                      yang belum diberi skor.
                    </li>
                  )}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  {summary.answeredCount < TOTAL_INDICATORS && (
                    <button
                      type="button"
                      onClick={jumpToFirstMissing}
                      className="rounded-lg bg-[#15503d] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0e3d2f]"
                    >
                      Cari Indikator Kosong
                    </button>
                  )}
                  {(!identity.satuanPaud.trim() ||
                    !identity.namaProgram.trim()) && (
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#1e3b32] ring-1 ring-[#ccdace]"
                    >
                      Lengkapi Identitas
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  Seluruh <strong>38 indikator</strong> dan identitas wajib
                  sudah lengkap. Anda siap menyelesaikan evaluasi dan mencetak
                  laporan resmi.
                </div>
              </div>
            )}

            {/* Live Recap Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#dfe6de] bg-[#f4f8f4] text-xs uppercase text-[#356654]">
                    <th className="px-3 py-2.5">Dimensi Evaluasi</th>
                    <th className="px-3 py-2.5 text-center">Terisi</th>
                    <th className="px-3 py-2.5 text-center">Skor Diperoleh</th>
                    <th className="px-3 py-2.5 text-center">Skor Maksimal</th>
                    <th className="px-3 py-2.5 text-center">Persentase</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebf0eb]">
                  {summary.dimensions.map((dim) => (
                    <tr key={dim.id}>
                      <td className="px-3 py-3 font-semibold text-[#1e3b32]">
                        {dim.name}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums">
                        {dim.answeredCount} / {dim.indicatorCount}
                      </td>
                      <td className="px-3 py-3 text-center font-bold tabular-nums">
                        {dim.score}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums">
                        {dim.maxScore}
                      </td>
                      <td className="px-3 py-3 text-center font-semibold tabular-nums">
                        {formatDecimalId(dim.percentage, 2)}%
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setStep(dim.index + 1)}
                          className="rounded-lg bg-[#edf1e9] px-3 py-1 text-xs font-semibold text-[#15503d] hover:bg-[#dce8dc]"
                        >
                          Periksa
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#f7faf6] font-bold">
                    <td className="px-3 py-3">Total Keseluruhan</td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {summary.answeredCount} / {summary.totalIndicators}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {summary.totalScore}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {summary.maxScore}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-[#15503d]">
                      {formatDecimalId(summary.percentage, 2)}%
                    </td>
                    <td className="px-3 py-3 text-right text-xs">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 font-bold ${summary.category.badgeClass}`}
                      >
                        Kategori {summary.category.code}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <label
                htmlFor="recommendation-input"
                className="mb-1.5 block text-sm font-bold text-[#1e3b32]"
              >
                Catatan &amp; Rekomendasi Tindak Lanjut
              </label>
              <textarea
                id="recommendation-input"
                rows={4}
                value={recommendation}
                onChange={(e) => {
                  setRecommendation(e.target.value);
                  scheduleSave();
                }}
                placeholder="Tuliskan aspek yang perlu dipertahankan, prioritas perbaikan, penanggung jawab, dan target waktu tindak lanjut..."
                className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
              />
            </div>
          </section>
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-16 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e2e4d9] bg-[#fffefa]/95 px-4 py-3 shadow-sm backdrop-blur lg:bottom-4">
        <button
          type="button"
          onClick={() => {
            if (step > 0) {
              setStep(step - 1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              router.push("/beranda");
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf1e9] px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{step > 0 ? "Sebelumnya" : "Beranda"}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveAndExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ccdace] bg-white px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#f4f7f2]"
          >
            <Save className="h-4 w-4" />
            <span>Simpan &amp; Keluar</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => {
                setStep(step + 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e3d2f]"
            >
              <span>Selanjutnya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canComplete || submitting}
              onClick={handleFinish}
              className="inline-flex items-center gap-2 rounded-xl bg-[#15503d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e3d2f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyelesaikan...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Selesaikan &amp; Buka Laporan</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Hidden quick helper: count check */}
      <span className="sr-only">Total indikator: {ALL_INDICATORS.length}</span>
    </div>
  );
}
