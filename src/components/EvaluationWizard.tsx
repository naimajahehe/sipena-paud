"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Focus,
  IdCard,
  List,
  ListChecks,
  Loader2,
  MessageSquareText,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SaveStatus } from "@/components/SaveStatus";
import { DIMENSION_THEME, SCORE_THEME } from "@/components/theme";
import { DimensionIcon } from "@/components/ui";
import type { EvaluationRecord } from "@/db/schema";
import {
  evaluationQueueKey,
  getNewerLocalCopy,
  sendJson,
  useAutosave,
} from "@/lib/autosave";
import { missingIdentity } from "@/lib/completion";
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
      tanggalEvaluasi: data.tanggalEvaluasi,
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

const AUTO_NEXT_KEY = "tilik:lanjut-otomatis";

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

  const identityGaps = missingIdentity(identity);
  const canComplete = summary.isComplete && identityGaps.length === 0;

  const steps = [
    {
      label: "Identitas",
      icon: IdCard,
      soft: "bg-soft text-brand",
      done: identityGaps.length === 0 ? 1 : 0,
      total: 1,
    },
    ...DIMENSIONS.map((dim) => ({
      label: dim.shortName,
      ...DIMENSION_THEME[dim.index],
      done: summary.dimensions[dim.index].answeredCount,
      total: dim.indicators.length,
    })),
    { label: "Tinjau", icon: ListChecks, soft: "bg-soft text-brand", done: 0, total: 1 },
  ];

  const errorMessage = finishError || autosave.error;
  const missing = firstMissing(form);

  return (
    <div className="flex min-h-dvh flex-col bg-ground">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => void leaveTo("/riwayat")}
            className="btn btn-secondary shrink-0 px-3 sm:px-4"
          >
            <X aria-hidden="true" className="h-5 w-5" />
            <span className="sr-only sm:not-sr-only">Simpan &amp; keluar</span>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg leading-tight">
              {identity.namaProgram || "Evaluasi baru"}
            </h1>
            <p className="truncate text-sm text-muted">
              {summary.answeredCount} dari {TOTAL_INDICATORS} indikator dinilai
            </p>
          </div>
          <SaveStatus status={autosave.status} onRetry={() => void autosave.flush()} />
        </div>
        <div aria-hidden="true" className="h-1.5 bg-soft">
          <div
            className="h-full rounded-r-full bg-brand transition-[width] duration-300"
            style={{ width: `${(summary.answeredCount / TOTAL_INDICATORS) * 100}%` }}
          />
        </div>
        {errorMessage && (
          <p
            role="alert"
            className="bg-danger-soft px-4 py-2.5 text-center text-sm font-bold text-danger"
          >
            {errorMessage}
          </p>
        )}
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-rows-[auto_1fr] gap-x-8 px-4 sm:px-6 lg:grid-cols-[15rem_1fr] lg:grid-rows-1">
        <nav
          aria-label="Langkah evaluasi"
          className="pt-4 lg:sticky lg:top-24 lg:self-start lg:pt-8"
        >
          <ol className="grid grid-cols-6 gap-1 lg:grid-cols-1">
            {steps.map((entry, idx) => {
              const complete = entry.done === entry.total;
              const Icon = complete ? Check : entry.icon;
              return (
                <li key={entry.label}>
                  <button
                    type="button"
                    aria-current={step === idx ? "step" : undefined}
                    onClick={() => goTo({ step: idx, item: 0 })}
                    className={`flex w-full flex-col items-center gap-1 rounded-xl p-1.5 lg:flex-row lg:gap-3 lg:p-2 lg:text-left ${
                      step === idx
                        ? "bg-white shadow-sm ring-1 ring-line"
                        : "text-muted hover:bg-white/70"
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg lg:h-10 lg:w-10 ${
                        complete ? "bg-brand text-white" : entry.soft
                      }`}
                    >
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="sr-only min-w-0 sm:not-sr-only">
                      <span className="block truncate text-xs font-bold lg:text-base">
                        {entry.label}
                      </span>
                      {entry.total > 1 && (
                        <span className="hidden text-sm tabular-nums text-muted lg:block">
                          {entry.done} dari {entry.total} dinilai
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <main className="min-w-0 py-4 lg:py-8">
        {step === 0 && (
          <section className="card p-5 sm:p-8">
            <h2 className="text-2xl">Identitas evaluasi</h2>
            <p className="mt-1 text-muted">
              Kolom bertanda * wajib diisi sebelum laporan diselesaikan. Jangan
              menuliskan identitas pribadi anak.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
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
                    className="field text-base"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {activeDim && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <DimensionIcon index={activeDim.index} className="hidden h-11 w-11 sm:grid" />
                <h2 className="text-2xl">{activeDim.name}</h2>
              </div>
              <div
                className="flex rounded-xl bg-soft p-1"
                role="group"
                aria-label="Cara mengisi"
              >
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
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-bold ${
                      view === key ? "bg-white shadow-sm" : "text-muted hover:text-ink"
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
                  <article key={activeIndicator.code} className="card mt-4 overflow-hidden">
                    <div aria-hidden="true" className={`h-1.5 ${DIMENSION_THEME[activeDim.index].fill}`} />
                    <div className="p-5 sm:p-8">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        <span
                          className={`rounded-lg px-2 py-0.5 ${DIMENSION_THEME[activeDim.index].soft}`}
                        >
                          {activeIndicator.code}
                        </span>
                        {activeIndicator.aspect}
                      </p>
                      <h3 className="mt-3 text-xl leading-snug sm:text-2xl sm:leading-snug">
                        {activeIndicator.statement}
                      </h3>
                      <details className="mt-3 text-sm leading-relaxed text-muted">
                        <summary className="w-fit font-bold text-brand">
                          Di mana mencari buktinya?
                        </summary>
                        <p className="mt-2">{activeDim.evidenceSource}</p>
                      </details>

                      <div
                        role="group"
                        aria-label={`Skor ${activeIndicator.code}`}
                        className="mt-6 grid gap-2.5 sm:grid-cols-2 sm:gap-3"
                      >
                        {SCORE_SCALE.map((option) => {
                          const selected = scores[activeIndicator.code] === option.value;
                          const theme = SCORE_THEME[option.value];
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => chooseScore(activeIndicator.code, option.value)}
                              className={`flex items-start gap-3.5 rounded-xl border-2 p-3.5 text-left transition ${
                                selected
                                  ? theme.selected
                                  : "border-line hover:border-control hover:bg-mist"
                              }`}
                            >
                              <span
                                className={`font-number grid h-11 w-11 shrink-0 place-items-center rounded-lg text-2xl ${
                                  selected ? "bg-white" : theme.soft
                                }`}
                              >
                                {option.value}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-extrabold">{option.shortLabel}</span>
                                <span className="block text-sm leading-snug text-muted">
                                  {option.description}
                                </span>
                              </span>
                              {selected && (
                                <Check aria-hidden="true" className="h-5 w-5 shrink-0" />
                              )}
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
                        className="field text-base"
                      />

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-muted">
                        <label className="inline-flex min-h-11 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={autoNext}
                            onChange={(e) => toggleAutoNext(e.target.checked)}
                            className="h-5 w-5 accent-brand"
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
                    className="card grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.3fr_1fr] lg:items-start"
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
                              className={`font-number h-12 rounded-xl border-2 text-xl ${
                                selected
                                  ? SCORE_THEME[option.value].selected
                                  : "border-line text-muted hover:border-control hover:bg-mist"
                              }`}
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
                        className="field mt-2 field-sizing-content py-2.5 text-base"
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
          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr] xl:items-start">
            <section className="card p-5 sm:p-8">
              <h2 className="text-2xl leading-tight">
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
                      className="btn btn-primary"
                    >
                      Isi indikator yang kosong
                    </button>
                  )}
                  {steps[0].done === 0 && (
                    <button
                      type="button"
                      onClick={() => goTo({ step: 0, item: 0 })}
                      className="btn btn-secondary"
                    >
                      Lengkapi {identityGaps.join(", ")}
                    </button>
                  )}
                </div>
              )}

              <div className="mt-7 space-y-6">
                {DIMENSIONS.map((dim) => {
                  const result = summary.dimensions[dim.index];
                  return (
                    <div key={dim.id}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <h3 className="flex items-center gap-2.5 text-base">
                          <DimensionIcon index={dim.index} className="h-8 w-8" />
                          {dim.name}
                        </h3>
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
                                scored
                                  ? SCORE_THEME[scores[ind.code]].soft
                                  : "border-2 border-dashed border-control text-muted"
                              }`}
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

            <div className="space-y-5">
              <section
                className={`rounded-2xl border p-6 ${
                  summary.isComplete ? summary.category.badgeClass : "border-line bg-white"
                }`}
              >
                <div className="font-number text-5xl leading-none">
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

              <section className="card p-5 sm:p-6">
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
                  className="field text-base"
                />
              </section>
            </div>
          </div>
        )}
        </main>
      </div>

      <footer className="sticky bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="btn btn-secondary min-h-12 px-5 text-base disabled:invisible"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            <span>Sebelumnya</span>
          </button>

          {step < REVIEW_STEP ? (
            <button
              type="button"
              onClick={goNext}
              className="btn btn-primary min-h-12 px-6 text-base"
            >
              <span>Selanjutnya</span>
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canComplete || submitting}
              onClick={handleFinish}
              className="btn btn-primary min-h-12 px-6 text-base"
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
      tone: isScored(scores, ind.code) ? SCORE_THEME[scores[ind.code]].soft : null,
      value: isScored(scores, ind.code) ? String(scores[ind.code]) : "–",
    })),
    { label: "Catatan", title: "Catatan umum", tone: hasNote ? "bg-soft text-brand" : null, value: "✎" },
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
            idx === current ? "ring-2 ring-ink" : ""
          } ${cell.tone ?? "bg-white text-muted"}`}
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
    <section className="card mt-4 p-6 sm:p-8">
      <label htmlFor={`dim-note-${dim.index}`} className="block text-xl font-extrabold">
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
        className="field mt-4 text-base"
      />
    </section>
  );
}
