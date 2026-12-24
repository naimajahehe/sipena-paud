"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Focus,
  List,
  Loader2,
  MessageSquareText,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SaveStatus } from "@/components/SaveStatus";
import type { EvaluationRecord } from "@/db/schema";
import {
  evaluationQueueKey,
  getNewerLocalCopy,
  sendJson,
  useAutosave,
} from "@/lib/autosave";
import {
  DIMENSIONS,
  type DimensionDefinition,
  IDENTITY_FIELDS,
  SCORE_SCALE,
  TOTAL_INDICATORS,
} from "@/lib/instrument";
import { computeEvaluationSummary, formatDecimalId } from "@/lib/stats";

interface Props {
  initialData: EvaluationRecord;
}

type IdentityKey = (typeof IDENTITY_FIELDS)[number]["key"];

interface EvaluationForm {
  identity: Record<IdentityKey, string>;
  scores: Record<string, number>;
  evidenceNotes: Record<string, string>;
  dimensionNotes: string[];
  recommendation: string;
}

function toForm(data: EvaluationRecord): EvaluationForm {
  return {
    identity: {
      satuanPaud: data.satuanPaud || "",
      namaProgram: data.namaProgram || "",
      temaTopik: data.temaTopik || "",
      namaPendidik: data.namaPendidik || "",
      kelompokUsia: data.kelompokUsia || "",
      periodePelaksanaan: data.periodePelaksanaan || "",
      tanggalEvaluasi: data.tanggalEvaluasi || new Date().toISOString().slice(0, 10),
      namaEvaluator: data.namaEvaluator || "",
      namaKepalaSekolah: data.namaKepalaSekolah || "",
    },
    scores: data.scores ?? {},
    evidenceNotes: data.evidenceNotes ?? {},
    dimensionNotes:
      data.dimensionNotes?.length === 4 ? data.dimensionNotes : ["", "", "", ""],
    recommendation: data.recommendation || "",
  };
}

const REVIEW_STEP = DIMENSIONS.length + 1;

interface Position {
  /** 0 = identitas, 1–4 = dimensi, 5 = tinjau. */
  step: number;
  /** Urutan indikator; sama dengan jumlah indikator = layar catatan dimensi. */
  item: number;
}

const isScored = (scores: Record<string, number>, code: string) =>
  (scores[code] ?? 0) >= 1;

function firstMissing(form: EvaluationForm): Position | null {
  for (const dim of DIMENSIONS) {
    const item = dim.indicators.findIndex((ind) => !isScored(form.scores, ind.code));
    if (item >= 0) return { step: dim.index + 1, item };
  }
  return null;
}

/** Draf yang sudah berjalan langsung dibuka di indikator kosong pertama. */
function startPosition(form: EvaluationForm): Position {
  const started = DIMENSIONS.some((dim) =>
    dim.indicators.some((ind) => isScored(form.scores, ind.code))
  );
  return (started && firstMissing(form)) || { step: 0, item: 0 };
}

const AUTO_NEXT_KEY = "sipena:lanjut-otomatis";
const inputClass =
  "w-full rounded-xl border border-control bg-white px-4 py-3 text-base outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/25";

export function EvaluationWizard({ initialData }: Props) {
  const router = useRouter();
  const queueKey = evaluationQueueKey(initialData.id);
  const [form, setForm] = useState<EvaluationForm>(
    () =>
      getNewerLocalCopy<EvaluationForm>(queueKey, initialData.updatedAt) ??
      toForm(initialData)
  );
  const formRef = useRef(form);
  const { identity, scores, evidenceNotes, dimensionNotes, recommendation } = form;

  const autosave = useAutosave<EvaluationForm>(
    queueKey,
    ({ identity: fields, ...rest }, options) =>
      sendJson(
        `/api/evaluations/${initialData.id}`,
        "PATCH",
        { ...fields, ...rest },
        options
      ),
    () => router.refresh()
  );

  function change(update: (prev: EvaluationForm) => EvaluationForm) {
    const next = update(formRef.current);
    formRef.current = next;
    setForm(next);
    autosave.edit(next);
  }

  const [{ step, item }, setPosition] = useState<Position>(() => startPosition(form));
  const [view, setView] = useState<"fokus" | "daftar">("fokus");
  const [autoNext, setAutoNext] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [finishError, setFinishError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(
    () => computeEvaluationSummary(scores, evidenceNotes),
    [scores, evidenceNotes]
  );

  function updateIdentity(key: IdentityKey, value: string) {
    change((prev) => ({ ...prev, identity: { ...prev.identity, [key]: value } }));
  }

  function setIndicatorScore(code: string, val: number) {
    change((prev) => ({ ...prev, scores: { ...prev.scores, [code]: val } }));
  }

  function setIndicatorNote(code: string, text: string) {
    change((prev) => ({
      ...prev,
      evidenceNotes: { ...prev.evidenceNotes, [code]: text },
    }));
  }

  function setDimNote(dimIdx: number, text: string) {
    change((prev) => ({
      ...prev,
      dimensionNotes: prev.dimensionNotes.map((note, i) => (i === dimIdx ? text : note)),
    }));
  }

  const activeDim = step >= 1 && step < REVIEW_STEP ? DIMENSIONS[step - 1] : null;
  const activeIndicator = activeDim?.indicators[item] ?? null;

  const goTo = useCallback((next: Position) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setPosition(next);
    window.scrollTo({ top: 0 });
  }, []);

  function goNext() {
    if (activeDim && view === "fokus" && item < activeDim.indicators.length) {
      goTo({ step, item: item + 1 });
    } else if (step < REVIEW_STEP) {
      goTo({ step: step + 1, item: 0 });
    }
  }

  function goBack() {
    if (activeDim && view === "fokus" && item > 0) {
      goTo({ step, item: item - 1 });
    } else if (step > 0) {
      const previous = DIMENSIONS[step - 2];
      goTo({ step: step - 1, item: previous ? previous.indicators.length : 0 });
    }
  }

  function chooseScore(code: string, value: number) {
    const wasEmpty = !isScored(formRef.current.scores, code);
    setIndicatorScore(code, value);
    if (autoNext && wasEmpty && view === "fokus") {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(goNext, 350);
    }
  }

  useEffect(() => {
    setAutoNext(localStorage.getItem(AUTO_NEXT_KEY) === "1");
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, []);

  function toggleAutoNext(on: boolean) {
    setAutoNext(on);
    localStorage.setItem(AUTO_NEXT_KEY, on ? "1" : "0");
  }

  // Pintasan: 1–4 memberi skor, panah kiri/kanan berpindah indikator.
  const keyHandler = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyHandler.current = (event) => {
      const target = event.target as HTMLElement;
      if (
        !activeDim ||
        view !== "fokus" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target.closest("input, textarea, select")
      ) {
        return;
      }
      if (event.key === "ArrowRight") goNext();
      else if (event.key === "ArrowLeft") goBack();
      else if (activeIndicator && /^[1-4]$/.test(event.key)) {
        chooseScore(activeIndicator.code, Number(event.key));
      }
    };
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandler.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Tetap di halaman bila gagal, supaya isian dan pesan galat masih terlihat.
  async function leaveTo(href: string) {
    if (!(await autosave.flush())) return;
    router.push(href);
    router.refresh();
  }

  async function handleFinish() {
    setSubmitting(true);
    setFinishError("");
    try {
      if (!(await autosave.flush())) return;
      const result = await sendJson(
        `/api/evaluations/${initialData.id}`,
        "PATCH",
        { status: "completed" },
        { leaving: false }
      );
      if (!result.ok) {
        setFinishError(result.error);
        return;
      }
      router.push(`/evaluasi/${initialData.id}/laporan`);
      router.refresh();
    } catch {
      setFinishError("Koneksi terputus. Evaluasi belum diselesaikan, coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const canComplete =
    summary.isComplete &&
    identity.satuanPaud.trim().length > 0 &&
    identity.namaProgram.trim().length > 0;

  const steps = [
    { label: "Identitas", short: "Data", done: 1, total: 1, color: "var(--color-ink)" },
    ...DIMENSIONS.map((dim) => ({
      label: dim.shortName,
      short: dim.codePrefix,
      done: summary.dimensions[dim.index].answeredCount,
      total: dim.indicators.length,
      color: dim.color,
    })),
    { label: "Tinjau", short: "Tinjau", done: 0, total: 1, color: "var(--color-ink)" },
  ];
  steps[0].done =
    identity.satuanPaud.trim() && identity.namaProgram.trim() ? 1 : 0;

  const errorMessage = finishError || autosave.error;
  const missing = firstMissing(form);

  return (
    <div
      className="flex min-h-dvh flex-col transition-colors duration-300"
      style={{
        backgroundColor: activeDim
          ? `color-mix(in srgb, ${activeDim.color} 13%, white)`
          : "color-mix(in srgb, var(--color-sky) 45%, white)",
      }}
    >
      <header className="sticky top-0 z-20 bg-white shadow-[0_1px_0_var(--color-line)]">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => void leaveTo("/riwayat")}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-soft px-3.5 text-sm font-semibold hover:bg-soft-hover sm:px-4"
          >
            <X aria-hidden="true" className="h-5 w-5" />
            <span className="sr-only sm:not-sr-only">Simpan &amp; keluar</span>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg leading-tight">
              {identity.namaProgram || "Evaluasi baru"}
            </h1>
            <p className="truncate text-xs text-muted">
              {summary.answeredCount} dari {TOTAL_INDICATORS} indikator dinilai
              {identity.satuanPaud ? `, ${identity.satuanPaud}` : ""}
            </p>
          </div>
          <SaveStatus status={autosave.status} onRetry={() => void autosave.flush()} />
        </div>

        <nav aria-label="Langkah evaluasi" className="mx-auto max-w-6xl px-3 sm:px-6">
          <ol className="grid grid-cols-6 gap-1.5 sm:gap-4">
            {steps.map((entry, idx) => (
              <li key={entry.label}>
                <button
                  type="button"
                  aria-current={step === idx ? "step" : undefined}
                  onClick={() => goTo({ step: idx, item: 0 })}
                  className={`w-full pb-2.5 pt-1.5 text-left text-xs sm:text-sm ${
                    step === idx ? "font-bold" : "font-medium text-muted hover:text-ink"
                  }`}
                >
                  <span className="block h-2 overflow-hidden rounded-full bg-soft">
                    <span
                      className="block h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${(entry.done / entry.total) * 100}%`,
                        backgroundColor: entry.color,
                      }}
                    />
                  </span>
                  <span className="mt-1.5 flex justify-between gap-1">
                    <span className="hidden truncate sm:inline">{entry.label}</span>
                    <span className="sm:hidden">
                      <span aria-hidden="true">{entry.short}</span>
                      <span className="sr-only">{entry.label}</span>
                    </span>
                    {entry.total > 1 && (
                      <span className="hidden tabular-nums sm:inline">
                        {entry.done}/{entry.total}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {errorMessage && (
          <p
            role="alert"
            className="bg-danger-soft px-4 py-2.5 text-center text-sm font-medium text-danger"
          >
            {errorMessage}
          </p>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
        {step === 0 && (
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-4xl leading-tight">Identitas evaluasi</h2>
              <p className="mt-3 leading-relaxed text-muted">
                Nama satuan PAUD dan program wajib diisi sebelum laporan
                diselesaikan. Jangan menuliskan identitas pribadi anak.
              </p>
            </div>
            <div className="grid gap-5 rounded-3xl bg-white p-5 sm:grid-cols-2 sm:p-8">
              {IDENTITY_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className={field.key === "namaKepalaSekolah" ? "sm:col-span-2" : ""}
                >
                  <label
                    htmlFor={`field-${field.key}`}
                    className="mb-1.5 block text-sm font-semibold"
                  >
                    {field.label}
                    {field.required && <span className="ml-1 text-danger">*</span>}
                  </label>
                  <input
                    id={`field-${field.key}`}
                    type={field.type}
                    value={identity[field.key]}
                    onChange={(e) => updateIdentity(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeDim && (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
              <h2 className="text-2xl sm:text-3xl">{activeDim.name}</h2>
              <div className="flex rounded-full bg-white p-1" role="group" aria-label="Cara mengisi">
                {(
                  [
                    ["fokus", "Satu per satu", Focus],
                    ["daftar", "Daftar", List],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={view === key}
                    onClick={() => setView(key)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${
                      view === key ? "bg-ink text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {view === "fokus" ? (
              <>
                <IndicatorMap
                  dim={activeDim}
                  scores={scores}
                  current={item}
                  hasNote={!!dimensionNotes[activeDim.index]?.trim()}
                  onSelect={(next) => goTo({ step, item: next })}
                />

                {activeIndicator ? (
                  <article
                    key={activeIndicator.code}
                    className="mt-4 overflow-hidden rounded-3xl bg-white lg:grid lg:grid-cols-[1fr_1.25fr]"
                  >
                    <div
                      className="p-5 sm:p-8 lg:p-10"
                      style={{ backgroundColor: activeDim.color, color: activeDim.onColor }}
                    >
                      <p className="text-sm font-semibold">
                        {activeIndicator.code}, {activeIndicator.aspect}
                      </p>
                      <h3 className="font-display mt-2 text-xl leading-snug sm:mt-3 sm:text-3xl sm:leading-snug">
                        {activeIndicator.statement}
                      </h3>
                      <details className="mt-4 text-sm leading-relaxed">
                        <summary className="font-semibold">Di mana mencari buktinya?</summary>
                        <p className="mt-2">{activeDim.evidenceSource}</p>
                      </details>
                    </div>

                    <div className="p-5 sm:p-8">
                      <div
                        role="group"
                        aria-label={`Skor ${activeIndicator.code}`}
                        className="space-y-2.5"
                      >
                        {SCORE_SCALE.map((option) => {
                          const selected = scores[activeIndicator.code] === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => chooseScore(activeIndicator.code, option.value)}
                              className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-left transition ${
                                selected ? "" : "bg-mist hover:bg-soft"
                              }`}
                              style={
                                selected
                                  ? { backgroundColor: activeDim.color, color: activeDim.onColor }
                                  : undefined
                              }
                            >
                              <span className="font-number w-7 shrink-0 text-center text-3xl leading-none">
                                {option.value}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-bold">{option.shortLabel}</span>
                                <span className={`block text-sm ${selected ? "" : "text-muted"}`}>
                                  {option.description}
                                </span>
                              </span>
                              {selected && <Check aria-hidden="true" className="h-6 w-6 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      <label
                        htmlFor={`note-${activeIndicator.code}`}
                        className="mb-1.5 mt-6 flex items-center gap-2 text-sm font-semibold"
                      >
                        <MessageSquareText aria-hidden="true" className="h-4 w-4" />
                        Bukti atau catatan pengamatan (opsional)
                      </label>
                      <textarea
                        id={`note-${activeIndicator.code}`}
                        rows={3}
                        value={evidenceNotes[activeIndicator.code] || ""}
                        onChange={(e) => setIndicatorNote(activeIndicator.code, e.target.value)}
                        placeholder="Dokumen, kegiatan, atau hal yang Anda amati"
                        className={inputClass}
                      />

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-muted">
                        <label className="inline-flex min-h-11 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={autoNext}
                            onChange={(e) => toggleAutoNext(e.target.checked)}
                            className="h-5 w-5 accent-focus"
                          />
                          Lanjut otomatis setelah memberi skor
                        </label>
                        <span className="hidden lg:inline">
                          Papan ketik: 1–4 memberi skor, ← → berpindah
                        </span>
                      </div>
                    </div>
                  </article>
                ) : (
                  <DimensionNote
                    dim={activeDim}
                    value={dimensionNotes[activeDim.index] || ""}
                    onChange={(text) => setDimNote(activeDim.index, text)}
                    unanswered={activeDim.indicators.filter((ind) => !isScored(scores, ind.code)).length}
                  />
                )}
              </>
            ) : (
              <div className="space-y-3">
                {activeDim.indicators.map((ind) => (
                  <article
                    key={ind.code}
                    className="grid gap-4 rounded-2xl bg-white p-4 sm:p-5 lg:grid-cols-[1.3fr_1fr] lg:items-start"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {ind.code}, {ind.aspect}
                      </p>
                      <p className="mt-1 leading-relaxed">{ind.statement}</p>
                    </div>
                    <div>
                      <div
                        role="group"
                        aria-label={`Skor ${ind.code} ${ind.aspect}`}
                        className="grid grid-cols-4 gap-2"
                      >
                        {SCORE_SCALE.map((option) => {
                          const selected = scores[ind.code] === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              aria-label={`${option.value}, ${option.shortLabel}`}
                              title={option.shortLabel}
                              onClick={() => setIndicatorScore(ind.code, option.value)}
                              className={`font-number h-12 rounded-xl text-xl ${
                                selected ? "" : "bg-mist hover:bg-soft"
                              }`}
                              style={
                                selected
                                  ? { backgroundColor: activeDim.color, color: activeDim.onColor }
                                  : undefined
                              }
                            >
                              {option.value}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        aria-label={`Bukti atau catatan ${ind.code}`}
                        rows={1}
                        value={evidenceNotes[ind.code] || ""}
                        onChange={(e) => setIndicatorNote(ind.code, e.target.value)}
                        placeholder="Bukti atau catatan (opsional)"
                        className={`${inputClass} mt-2 field-sizing-content py-2.5`}
                      />
                    </div>
                  </article>
                ))}
                <DimensionNote
                  dim={activeDim}
                  value={dimensionNotes[activeDim.index] || ""}
                  onChange={(text) => setDimNote(activeDim.index, text)}
                  unanswered={0}
                />
              </div>
            )}
          </>
        )}

        {step === REVIEW_STEP && (
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
            <section className="rounded-3xl bg-white p-5 sm:p-8">
              <h2 className="text-3xl leading-tight">
                {canComplete
                  ? "Semua lengkap, siap diselesaikan"
                  : missing
                    ? `${TOTAL_INDICATORS - summary.answeredCount} indikator belum dinilai`
                    : "Identitas belum lengkap"}
              </h2>
              <p className="mt-2 text-muted">
                Tekan kode indikator untuk memeriksa atau mengubah skornya.
              </p>

              {!canComplete && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {missing && (
                    <button
                      type="button"
                      onClick={() => {
                        setView("fokus");
                        goTo(missing);
                      }}
                      className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-leaf"
                    >
                      Isi indikator yang kosong
                    </button>
                  )}
                  {steps[0].done === 0 && (
                    <button
                      type="button"
                      onClick={() => goTo({ step: 0, item: 0 })}
                      className="rounded-full bg-soft px-5 py-3 text-sm font-semibold hover:bg-soft-hover"
                    >
                      Lengkapi nama satuan PAUD dan program
                    </button>
                  )}
                </div>
              )}

              <div className="mt-7 space-y-6">
                {DIMENSIONS.map((dim) => {
                  const result = summary.dimensions[dim.index];
                  return (
                    <div key={dim.id}>
                      <div className="mb-2 flex items-baseline justify-between gap-3">
                        <h3 className="font-bold">{dim.name}</h3>
                        <span className="shrink-0 text-sm tabular-nums text-muted">
                          {result.score} / {result.maxScore} poin
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                        {dim.indicators.map((ind, idx) => {
                          const scored = isScored(scores, ind.code);
                          return (
                            <button
                              key={ind.code}
                              type="button"
                              title={ind.aspect}
                              onClick={() => {
                                setView("fokus");
                                goTo({ step: dim.index + 1, item: idx });
                              }}
                              className={`rounded-xl px-1 py-1.5 text-center ${
                                scored ? "" : "border-2 border-dashed border-control text-muted"
                              }`}
                              style={
                                scored
                                  ? { backgroundColor: dim.color, color: dim.onColor }
                                  : undefined
                              }
                            >
                              <span className="block text-xs font-semibold">{ind.code}</span>
                              <span className="font-number block text-lg leading-tight">
                                {scored ? scores[ind.code] : "–"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="space-y-6">
              <section
                className={`rounded-3xl p-6 sm:p-8 ${
                  summary.isComplete ? summary.category.badgeClass : "bg-white"
                }`}
              >
                <div className="font-number text-6xl leading-none">
                  {formatDecimalId(summary.percentage, 1)}%
                </div>
                <p className="mt-3 font-semibold">
                  {summary.isComplete
                    ? summary.category.title
                    : "Persentase sementara. Kategori ditentukan setelah semua indikator dinilai."}
                </p>
                <p className="mt-1 text-sm tabular-nums">
                  {summary.totalScore} dari {summary.maxScore} poin
                </p>
              </section>

              <section className="rounded-3xl bg-white p-5 sm:p-6">
                <label htmlFor="recommendation-input" className="mb-2 block font-bold">
                  Rekomendasi tindak lanjut
                </label>
                <textarea
                  id="recommendation-input"
                  rows={6}
                  value={recommendation}
                  onChange={(e) => {
                    const text = e.target.value;
                    change((prev) => ({ ...prev, recommendation: text }));
                  }}
                  placeholder="Yang perlu dipertahankan, prioritas perbaikan, penanggung jawab, dan target waktunya"
                  className={inputClass}
                />
              </section>
            </div>
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-line)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-soft px-5 font-semibold hover:bg-soft-hover disabled:invisible"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            <span>Sebelumnya</span>
          </button>

          {step < REVIEW_STEP ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-deep"
            >
              <span>Selanjutnya</span>
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canComplete || submitting}
              onClick={handleFinish}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? (
                <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
              ) : (
                <Check aria-hidden="true" className="h-5 w-5" />
              )}
              <span>{submitting ? "Menyelesaikan…" : "Selesaikan"}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

function IndicatorMap({
  dim,
  scores,
  current,
  hasNote,
  onSelect,
}: {
  dim: DimensionDefinition;
  scores: Record<string, number>;
  current: number;
  hasNote: boolean;
  onSelect: (item: number) => void;
}) {
  const cells = [
    ...dim.indicators.map((ind) => ({
      label: ind.code,
      title: ind.aspect,
      filled: isScored(scores, ind.code),
      value: isScored(scores, ind.code) ? String(scores[ind.code]) : "–",
    })),
    { label: "Catatan", title: "Catatan umum", filled: hasNote, value: "✎" },
  ];
  const currentRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);

  return (
    <div className="flex gap-1.5 overflow-x-auto p-1">
      {cells.map((cell, idx) => (
        <button
          key={cell.label}
          ref={idx === current ? currentRef : undefined}
          type="button"
          title={cell.title}
          aria-current={idx === current ? "true" : undefined}
          onClick={() => onSelect(idx)}
          className={`min-w-13 flex-1 shrink-0 rounded-xl px-2 py-1.5 text-center ${
            idx === current ? "ring-3 ring-ink" : ""
          } ${cell.filled ? "" : "bg-white text-muted"}`}
          style={
            cell.filled ? { backgroundColor: dim.color, color: dim.onColor } : undefined
          }
        >
          <span className="block text-xs font-semibold">{cell.label}</span>
          <span className="block text-base font-bold leading-tight">{cell.value}</span>
        </button>
      ))}
    </div>
  );
}

function DimensionNote({
  dim,
  value,
  onChange,
  unanswered,
}: {
  dim: DimensionDefinition;
  value: string;
  onChange: (text: string) => void;
  unanswered: number;
}) {
  return (
    <section className="mt-4 rounded-3xl bg-white p-6 sm:p-8">
      <label htmlFor={`dim-note-${dim.index}`} className="font-display block text-2xl">
        Catatan umum {dim.name.toLowerCase()}
      </label>
      {unanswered > 0 && (
        <p className="mt-2 text-sm font-semibold text-sun-ink">
          Masih ada {unanswered} indikator di dimensi ini yang belum dinilai.
        </p>
      )}
      <textarea
        id={`dim-note-${dim.index}`}
        rows={5}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Kekuatan atau kendala utama pada dimensi ini (opsional)"
        className={`${inputClass} mt-4`}
      />
    </section>
  );
}
