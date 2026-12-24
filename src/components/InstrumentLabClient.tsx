"use client";

import {
  ArrowLeft,
  Download,
  Eraser,
  Printer,
  Upload,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { SaveStatus } from "@/components/SaveStatus";
import { getNewerLocalCopy, labQueueKey, sendJson, useAutosave } from "@/lib/autosave";
import {
  ALL_INDICATORS,
  DIMENSIONS,
  RELEVANCE_SCALE,
  SCORE_SCALE,
  TOTAL_INDICATORS,
} from "@/lib/instrument";
import {
  computeAikenV,
  computeLinearWeightedKappa,
  formatDecimalId,
  formatProbId,
  getHolmFeasibility,
  isValidScore,
} from "@/lib/stats";

export interface LabState {
  title: string;
  raterCount: number;
  rows: number[][];
  updatedAt?: string;
}

export interface CompletedEvalOption {
  id: string;
  label: string;
  title: string;
  scores: Record<string, number>;
}

interface Props {
  initialAiken: LabState;
  initialKappa: LabState;
  completedEvaluations: CompletedEvalOption[];
  isAdmin: boolean;
}

function makeSimulation(mode: "aiken" | "kappa"): LabState {
  if (mode === "aiken") {
    const patterns = [
      [4, 4, 4, 3, 4],
      [4, 3, 4, 4, 3],
      [4, 4, 4, 4, 4],
      [3, 4, 3, 4, 4],
      [3, 3, 4, 3, 2],
    ];
    return {
      title: "Simulasi Validasi Ahli · Instrumen PAUD 38 Indikator",
      raterCount: 5,
      rows: ALL_INDICATORS.map((_, idx) => [...patterns[idx % patterns.length]]),
    };
  }

  // 38 pairs with high linear weighted agreement
  const pairs: number[][] = [];
  const dist: Array<[number, number, number]> = [
    [1, 1, 2],
    [1, 2, 1],
    [2, 1, 1],
    [2, 2, 6],
    [2, 3, 2],
    [3, 2, 2],
    [3, 3, 12],
    [3, 4, 2],
    [4, 3, 2],
    [4, 4, 8],
  ];
  for (const [a, b, count] of dist) {
    for (let k = 0; k < count; k++) pairs.push([a, b]);
  }
  return {
    title: "Simulasi Kesepakatan 2 Evaluator · Sesi Observasi PAUD",
    raterCount: 2,
    rows: pairs.slice(0, TOTAL_INDICATORS),
  };
}

function countCompleteRows(lab: LabState): number {
  return lab.rows.filter(
    (r) => r.length === lab.raterCount && r.every(isValidScore)
  ).length;
}

export function InstrumentLabClient({
  initialAiken,
  initialKappa,
  completedEvaluations,
  isAdmin,
}: Props) {
  const [view, setView] = useState<"hub" | "aiken" | "kappa">("hub");
  const [isSimulation, setIsSimulation] = useState(false);

  const [savedAiken, setSavedAiken] = useState<LabState>(
    () => getNewerLocalCopy<LabState>(labQueueKey("aiken"), initialAiken.updatedAt) ?? initialAiken
  );
  const [savedKappa, setSavedKappa] = useState<LabState>(
    () => getNewerLocalCopy<LabState>(labQueueKey("kappa"), initialKappa.updatedAt) ?? initialKappa
  );
  const aikenSave = useAutosave<LabState>(labQueueKey("aiken"), (lab, options) =>
    sendJson("/api/labs/aiken", "PUT", lab, options)
  );
  const kappaSave = useAutosave<LabState>(labQueueKey("kappa"), (lab, options) =>
    sendJson("/api/labs/kappa", "PUT", lab, options)
  );
  const [simState, setSimState] = useState<LabState | null>(null);

  const [dimFilter, setDimFilter] = useState<number>(-1);
  const [pastedText, setPastedText] = useState("");
  const [labMessage, setLabMessage] = useState("");
  const [pickA, setPickA] = useState("");
  const [pickB, setPickB] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeLab: LabState | null =
    view === "hub"
      ? null
      : isSimulation && simState
        ? simState
        : view === "aiken"
          ? savedAiken
          : savedKappa;

  function updateActiveLab(updater: (prev: LabState) => LabState) {
    if (view === "hub" || !activeLab) return;
    const next = updater(activeLab);
    if (isSimulation) {
      setSimState(next);
      return;
    }
    if (view === "aiken") {
      setSavedAiken(next);
      aikenSave.edit(next);
    } else {
      setSavedKappa(next);
      kappaSave.edit(next);
    }
  }

  function openMode(mode: "aiken" | "kappa", simulation = false) {
    setView(mode);
    setIsSimulation(simulation);
    setDimFilter(-1);
    setLabMessage("");
    setPastedText("");
    if (simulation) {
      setSimState(makeSimulation(mode));
    } else {
      setSimState(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCellChange(rowIdx: number, colIdx: number, raw: string) {
    const cleaned = raw.trim();
    if (cleaned !== "" && !/^[1-4]$/.test(cleaned)) {
      setLabMessage("Masukkan angka 1, 2, 3, atau 4 saja.");
      return;
    }
    setLabMessage("");
    const num = cleaned === "" ? 0 : Number(cleaned);
    updateActiveLab((prev) => {
      const rows = prev.rows.map((r, i) =>
        i === rowIdx ? r.map((val, j) => (j === colIdx ? num : val)) : r
      );
      return { ...prev, rows };
    });
  }

  function handleResizeExperts(nextCount: number) {
    if (!activeLab || view !== "aiken") return;
    if (
      nextCount < activeLab.raterCount &&
      activeLab.rows.some((r) => r.slice(nextCount).some(Boolean)) &&
      !confirm("Hapus skor pada kolom ahli terakhir?")
    ) {
      return;
    }
    updateActiveLab((prev) => ({
      ...prev,
      raterCount: nextCount,
      rows: prev.rows.map((r) =>
        Array.from({ length: nextCount }, (_, j) => r[j] || 0)
      ),
    }));
  }

  function handleResetLab() {
    if (!activeLab) return;
    if (!confirm("Kosongkan seluruh skor dan nama studi pada lembar ini?")) {
      return;
    }
    updateActiveLab((prev) => ({
      ...prev,
      title: "",
      rows: ALL_INDICATORS.map(() => Array<number>(prev.raterCount).fill(0)),
    }));
    setLabMessage("");
  }

  function jumpToFirstEmpty() {
    if (!activeLab) return;
    for (let i = 0; i < ALL_INDICATORS.length; i++) {
      if (dimFilter >= 0 && ALL_INDICATORS[i].dimensionIndex !== dimFilter) {
        continue;
      }
      const emptyCol = activeLab.rows[i].findIndex((v) => !isValidScore(v));
      if (emptyCol >= 0) {
        const el = document.getElementById(`cell-${i}-${emptyCol}`);
        el?.focus();
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    alert("Semua skor pada tampilan ini sudah terisi.");
  }

  function handleCopyPairFromHistory() {
    const evalA = completedEvaluations.find((e) => e.id === pickA);
    const evalB = completedEvaluations.find((e) => e.id === pickB);
    if (!evalA || !evalB || evalA.id === evalB.id) {
      alert("Pilih dua evaluasi selesai yang berbeda.");
      return;
    }
    if (
      !confirm(
        "Konfirmasi bahwa dua evaluator berbeda menilai sesi dan bukti yang sama. Ganti seluruh data pasangan?"
      )
    ) {
      return;
    }
    const rows = ALL_INDICATORS.map((ind) => [
      evalA.scores[ind.code] || 0,
      evalB.scores[ind.code] || 0,
    ]);
    updateActiveLab((prev) => ({
      ...prev,
      title: evalA.title || prev.title,
      rows,
    }));
    setLabMessage("Skor pasangan berhasil disalin dari riwayat evaluasi.");
  }

  function sheetHeader(mode: "aiken" | "kappa", raterCount: number): string[] {
    return [
      "Kode",
      "Aspek",
      "Indikator",
      ...Array.from({ length: raterCount }, (_, i) =>
        mode === "aiken" ? `Ahli ${i + 1}` : `Evaluator ${i === 0 ? "A" : "B"}`
      ),
    ];
  }

  function handleDownloadCsv(withResults: boolean) {
    if (!activeLab || view === "hub") return;
    const isV = view === "aiken";
    const header = sheetHeader(view, activeLab.raterCount);
    const rows: (string | number)[][] = ALL_INDICATORS.map((ind, i) => [
      ind.code,
      ind.aspect.replace(/[;,\t"]/g, " "),
      ind.statement.replace(/[;,\t"]/g, " "),
      ...activeLab.rows[i].map((v) => (v > 0 ? v : "")),
    ]);

    if (withResults) {
      if (isV) {
        const stats = computeAikenV(activeLab.rows, activeLab.raterCount);
        header.push("S", "V", "p", "p Holm", "Sumber");
        rows.forEach((line, i) => {
          const o = stats.results[i];
          line.push(
            o ? o.s : "",
            o ? o.v.toFixed(6) : "",
            o ? o.p : "",
            o?.holm !== null && o?.holm !== undefined ? o.holm : "",
            isSimulation ? "Simulasi" : "Lembar kerja"
          );
        });
      } else {
        const stats = computeLinearWeightedKappa(activeLab.rows);
        header.push("Selisih", "Kappa seluruh sesi", "Proporsi sama", "Sumber");
        rows.forEach((line, i) => {
          const pair = activeLab.rows[i];
          const bothValid = isValidScore(pair[0]) && isValidScore(pair[1]);
          line.push(
            bothValid ? Math.abs(pair[0] - pair[1]) : "",
            stats.n === TOTAL_INDICATORS && i === 0
              ? stats.k === null
                ? "Tidak terdefinisi"
                : stats.k.toFixed(6)
              : "",
            stats.n === TOTAL_INDICATORS && i === 0
              ? (stats.same / TOTAL_INDICATORS).toFixed(6)
              : "",
            isSimulation ? "Simulasi" : "Lembar kerja"
          );
        });
      }
    }

    const csv = `\uFEFF${[header, ...rows].map((r) => r.join(";")).join("\r\n")}`;
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `SIPENA-${isSimulation ? "simulasi-" : ""}${
      isV ? "Aiken" : "Kappa"
    }-${withResults ? "hasil" : "skor"}-38.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function importScoresText(rawText: string) {
    if (!activeLab || view === "hub") return;
    try {
      const lines = rawText
        .replace(/^\uFEFF/, "")
        .replace(/\r/g, "")
        .split("\n")
        .filter((l, idx, arr) => !(idx === arr.length - 1 && l.trim() === ""));

      if (lines.length === 0) throw new Error("Teks skor kosong.");

      const sep = lines[0].includes("\t")
        ? "\t"
        : lines[0].includes(";")
          ? ";"
          : ",";
      const parsed = lines.map((line) =>
        line.split(sep).map((cell) => cell.trim().replace(/^"(.*)"$/, "$1"))
      );

      let hasHeader = false;
      let scoreStartCol = 0;
      if (parsed[0]?.[0] === "Kode") {
        hasHeader = true;
        const head = parsed.shift()!;
        const expected = sheetHeader(view, activeLab.raterCount);
        if (head.length === activeLab.raterCount + 3 && head[1] === "Aspek") {
          scoreStartCol = 3;
        } else if (head.length === activeLab.raterCount + 2) {
          scoreStartCol = 2;
        } else {
          throw new Error(
            `Header CSV tidak sesuai. Harapkan ${expected.length} kolom untuk ${activeLab.raterCount} penilai.`
          );
        }
      }

      if (parsed.length !== TOTAL_INDICATORS) {
        throw new Error(
          `Dibutuhkan tepat ${TOTAL_INDICATORS} baris indikator. Terbaca ${parsed.length} baris.`
        );
      }

      const nextRows = parsed.map((cols, i) => {
        if (hasHeader && cols[0] !== ALL_INDICATORS[i].code) {
          throw new Error(
            `Urutan kode berbeda pada baris ${i + 1}: terbaca "${cols[0]}", seharusnya "${ALL_INDICATORS[i].code}".`
          );
        }
        const scoreCols = hasHeader ? cols.slice(scoreStartCol) : cols;
        if (
          scoreCols.length !== activeLab.raterCount ||
          scoreCols.some((x) => !/^[1-4]?$/.test(x))
        ) {
          throw new Error(
            `Periksa baris ${ALL_INDICATORS[i].code}. Gunakan ${activeLab.raterCount} kolom berisi angka 1–4 atau kosong.`
          );
        }
        return scoreCols.map((x) => (x ? Number(x) : 0));
      });

      if (!nextRows.flat().some(Boolean)) {
        throw new Error("Tidak ada skor angka 1–4 yang ditemukan.");
      }

      if (
        !confirm(
          `Impor ${TOTAL_INDICATORS} baris skor sesuai urutan P01–H10 dan ganti skor pada lembar ini?`
        )
      ) {
        return;
      }

      updateActiveLab((prev) => ({ ...prev, rows: nextRows }));
      setPastedText("");
      setLabMessage("Berhasil mengimpor skor untuk 38 indikator.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Format impor tidak valid.";
      setLabMessage(msg);
      alert(msg);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importScoresText(text);
    } catch {
      alert("File gagal dibaca. Simpan kembali sebagai CSV UTF-8.");
    } finally {
      e.target.value = "";
    }
  }

  const aikenSummary = useMemo(() => {
    if (view !== "aiken" || !activeLab) return null;
    return computeAikenV(activeLab.rows, activeLab.raterCount);
  }, [view, activeLab]);

  const kappaSummary = useMemo(() => {
    if (view !== "kappa" || !activeLab) return null;
    return computeLinearWeightedKappa(activeLab.rows);
  }, [view, activeLab]);

  // HUB VIEW
  if (view === "hub") {
    const aikenComplete = countCompleteRows(savedAiken);
    const kappaComplete = countCompleteRows(savedKappa);

    return (
      <div className="space-y-6">
        <section className="rounded-3xl bg-[#174735] p-7 text-white sm:p-9">
          <div className="text-xs font-bold uppercase tracking-widest text-[#d6ebdd]">
            SIPENA · Metode Penelitian &amp; Psikometrika
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Uji Instrumen ({TOTAL_INDICATORS} Indikator)
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#e0eedd]">
            Uji validitas isi setiap indikator oleh panel ahli (Aiken&apos;s V +
            koreksi Holm) atau ukur kesepakatan antarpenilai dari dua evaluator
            independen (Cohen&apos;s Kappa berbobot linear). Lembar kerja Anda
            tersimpan otomatis di database cloud terpisah dari laporan mutu PAUD.
          </p>
        </section>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Aiken's V Card */}
          <section className="flex flex-col rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#def1e4] font-serif text-3xl font-bold italic text-[#145444]">
                V
              </span>
              <span className="rounded-lg bg-[#eff5f0] px-2.5 py-1 text-xs font-semibold text-[#356654]">
                {aikenComplete} / {TOTAL_INDICATORS} indikator lengkap
              </span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#1e3b32]">
              Validitas Isi
            </h2>
            <p className="text-sm font-semibold text-[#15503d]">
              Aiken&apos;s V &amp; Koreksi Holm ({savedAiken.raterCount} ahli)
            </p>
            <p className="mt-2 text-sm text-[#586b62]">
              Ukur tingkat relevansi tiap indikator terhadap dimensinya
              berdasarkan penilaian independen dari 3 hingga 25 ahli/praktisi.
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <button
                type="button"
                onClick={() => openMode("aiken", false)}
                className="rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e3d2f]"
              >
                {savedAiken.rows.flat().some(Boolean)
                  ? "Lanjutkan Lembar Kerja"
                  : "Masukkan Data"}
              </button>
              <button
                type="button"
                onClick={() => openMode("aiken", true)}
                className="rounded-xl bg-[#edf1e9] px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
              >
                Lihat Simulasi
              </button>
            </div>
          </section>

          {/* Kappa Card */}
          <section className="flex flex-col rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fae8bd] font-serif text-3xl font-bold italic text-[#724817]">
                κ
              </span>
              <span className="rounded-lg bg-[#faf2de] px-2.5 py-1 text-xs font-semibold text-[#724817]">
                {kappaComplete} / {TOTAL_INDICATORS} indikator lengkap
              </span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#1e3b32]">
              Kesepakatan Evaluator
            </h2>
            <p className="text-sm font-semibold text-[#8c5216]">
              Kappa Cohen Berbobot Linear (2 Evaluator)
            </p>
            <p className="mt-2 text-sm text-[#586b62]">
              Bandingkan skor dua evaluator independen yang mengamati sesi
              pembelajaran dan bukti yang sama (termasuk ambil langsung dari
              riwayat evaluasi selesai).
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <button
                type="button"
                onClick={() => openMode("kappa", false)}
                className="rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e3d2f]"
              >
                {savedKappa.rows.flat().some(Boolean)
                  ? "Lanjutkan Lembar Kerja"
                  : "Masukkan Data"}
              </button>
              <button
                type="button"
                onClick={() => openMode("kappa", true)}
                className="rounded-xl bg-[#edf1e9] px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
              >
                Lihat Simulasi
              </button>
            </div>
          </section>
        </div>

        {/* Order & References */}
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6 text-sm text-[#4a6056]">
          <h2 className="text-lg font-bold text-[#1e3b32]">
            Urutan 38 Indikator &amp; Alur Kerja Tim
          </h2>
          <p className="mt-2">
            <strong>Urutan kode:</strong> P01–P09 Perencanaan (9) · L01–L10
            Pelaksanaan (10) · D01–D09 Dukungan (9) · H01–H10 Hasil Pembelajaran
            (10).
          </p>
          <p className="mt-2">
            Untuk mengisi bersama tim ahli, unduh lembar skor CSV kosong lalu
            bagikan kepada masing-masing penilai, gabungkan kolom skornya, dan
            impor kembali ke SIPENA. Untuk dokumentasi skripsi/jurnal, klik{" "}
            <strong>Cetak / Simpan PDF</strong> atau{" "}
            <strong>Unduh Hasil CSV</strong>.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6 text-xs text-[#4a6056] space-y-2">
          <h3 className="text-sm font-bold text-[#1e3b32]">Rujukan Metodologi</h3>
          <p>
            Aiken, L. R. (1985).{" "}
            <a
              href="https://doi.org/10.1177/0013164485451012"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#15503d] underline"
            >
              Three Coefficients for Analyzing the Reliability and Validity of
              Ratings
            </a>
            . <em>Educational and Psychological Measurement</em>, 45(1), 131–142.
          </p>
          <p>
            Holm, S. (1979).{" "}
            <a
              href="https://www.jstor.org/stable/4615733"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#15503d] underline"
            >
              A Simple Sequentially Rejective Multiple Test Procedure
            </a>
            . <em>Scandinavian Journal of Statistics</em>, 6(2), 65–70.
          </p>
          <p>
            Cohen, J. (1968).{" "}
            <a
              href="https://doi.org/10.1037/h0026256"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#15503d] underline"
            >
              Weighted kappa: Nominal scale agreement with provision for scaled
              disagreement or partial credit
            </a>
            . <em>Psychological Bulletin</em>, 70(4), 213–220.
          </p>
          <p>
            de Raadt, A., Warrens, M. J., Bosker, R. J., &amp; Kiers, H. A. L.
            (2021).{" "}
            <a
              href="https://doi.org/10.1007/s00357-021-09386-5"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#15503d] underline"
            >
              A Comparison of Reliability Coefficients for Ordinal Rating Scales
            </a>
            . <em>Journal of Classification</em>, 38, 519–543.
          </p>
        </section>
      </div>
    );
  }

  // WORKSHEET VIEW (Aiken or Kappa)
  if (!activeLab) return null;
  const isV = view === "aiken";
  const activeSave = isV ? aikenSave : kappaSave;
  const holmFeasibility = getHolmFeasibility(activeLab.raterCount, TOTAL_INDICATORS);
  const completedRows = countCompleteRows(activeLab);

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setView("hub")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf1e9] px-4 py-2 text-sm font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Uji Instrumen</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!isSimulation && (
            <SaveStatus status={activeSave.status} onRetry={() => void activeSave.flush()} />
          )}
          <button
            type="button"
            onClick={() => openMode(view, !isSimulation)}
            className="rounded-xl bg-[#edf1e9] px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
          >
            {isSimulation ? "Buka Data Saya" : "Lihat Simulasi"}
          </button>
          <button
            type="button"
            onClick={() => handleDownloadCsv(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ccdace] bg-white px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#f4f7f2]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Hasil CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15503d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e3d2f]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {!isSimulation && activeSave.error && (
        <p
          role="alert"
          className="no-print rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {activeSave.error}
        </p>
      )}

      {/* Header & Controls */}
      <section
        className={`print-card rounded-2xl border p-6 ${
          isSimulation
            ? "border-[#e9d4a1] bg-[#fff7df]"
            : "border-[#e2e4d9] bg-white"
        }`}
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#356654]">
          {isSimulation
            ? "Data Simulasi · Perubahan Tidak Disimpan ke Cloud"
            : "SIPENA · Lembar Kerja Uji Instrumen (38 Indikator)"}
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#1e3b32]">
          {isV ? "Validitas Isi — Aiken's V" : "Kesepakatan Evaluator — Kappa Linear"}
        </h1>
        <p className="mt-1 text-sm text-[#586b62]">
          {isV
            ? `Penilaian relevansi tiap indikator oleh ${activeLab.raterCount} ahli independen (skala 1–4) dengan nilai p eksak satu sisi dan koreksi Holm untuk ${TOTAL_INDICATORS} uji.`
            : "Bandingkan skor 2 evaluator independen (A dan B) pada sesi observasi dan bukti yang sama."}
        </p>

        <div className="no-print mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label
              htmlFor="lab-study-title"
              className="mb-1 block text-xs font-semibold text-[#1e3b32]"
            >
              Nama Studi / Kode Sesi
            </label>
            <input
              id="lab-study-title"
              type="text"
              value={activeLab.title}
              onChange={(e) =>
                updateActiveLab((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Misalnya: Validasi Instrumen PAUD · Putaran 1"
              className="w-full rounded-xl border border-[#ccdace] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#15503d]"
            />
          </div>

          {isV && (
            <div>
              <label
                htmlFor="expert-count"
                className="mb-1 block text-xs font-semibold text-[#1e3b32]"
              >
                Jumlah Ahli
              </label>
              <select
                id="expert-count"
                value={activeLab.raterCount}
                onChange={(e) => handleResizeExperts(Number(e.target.value))}
                className="rounded-xl border border-[#ccdace] bg-white px-3.5 py-2 text-sm font-semibold text-[#1e3b32]"
              >
                {Array.from({ length: 23 }, (_, i) => i + 3).map((n) => (
                  <option key={n} value={n}>
                    {n} Ahli
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="no-print mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownloadCsv(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf1e9] px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Lembar CSV</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf1e9] px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Impor CSV</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={handleResetLab}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#fff3ec] px-3.5 py-2 text-xs font-semibold text-[#973f22] hover:bg-[#fde2d3]"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Kosongkan</span>
          </button>
        </div>

        {/* Paste from Excel */}
        <details className="no-print mt-4 rounded-xl border border-[#e3e9e2] bg-white/80 p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-[#1e3b32]">
            Tempel skor langsung dari Excel / Google Sheets
          </summary>
          <p className="mt-2 text-[#586b62]">
            Tempel {TOTAL_INDICATORS} baris × {activeLab.raterCount} kolom angka
            (1–4) tanpa judul, atau tempel langsung isi file CSV SIPENA.
          </p>
          <textarea
            rows={4}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Tempel seluruh baris skor di sini..."
            className="mt-2 w-full rounded-lg border border-[#ccdace] bg-white p-2.5 text-xs outline-none focus:border-[#15503d]"
          />
          <button
            type="button"
            onClick={() => importScoresText(pastedText)}
            className="mt-2 rounded-lg bg-[#15503d] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0e3d2f]"
          >
            Gunakan Skor
          </button>
        </details>

        {/* Copy 2 evaluations from history (Kappa only) */}
        {!isV && !isSimulation && completedEvaluations.length >= 2 && (
          <details className="no-print mt-3 rounded-xl border border-[#e3e9e2] bg-white/80 p-3 text-xs">
            <summary className="cursor-pointer font-semibold text-[#1e3b32]">
              Ambil 2 evaluasi selesai dari riwayat{" "}
              {isAdmin ? "(seluruh evaluator)" : "(akun Anda)"}
            </summary>
            <p className="mt-1.5 text-[#586b62]">
              Pastikan dua evaluator berbeda mengamati sesi dan bukti yang sama.
              Skor disalin ke lembar Kappa tanpa mengubah laporan asli.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <select
                value={pickA}
                onChange={(e) => setPickA(e.target.value)}
                className="rounded-lg border border-[#ccdace] bg-white px-2.5 py-2 text-xs"
              >
                <option value="">Pilih Evaluasi A</option>
                {completedEvaluations.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.label}
                  </option>
                ))}
              </select>
              <select
                value={pickB}
                onChange={(e) => setPickB(e.target.value)}
                className="rounded-lg border border-[#ccdace] bg-white px-2.5 py-2 text-xs"
              >
                <option value="">Pilih Evaluasi B</option>
                {completedEvaluations.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleCopyPairFromHistory}
              className="mt-2.5 rounded-lg bg-[#15503d] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0e3d2f]"
            >
              Salin Pasangan Skor
            </button>
          </details>
        )}

        {labMessage && (
          <p role="alert" className="mt-3 text-xs font-semibold text-[#954215]">
            {labMessage}
          </p>
        )}
      </section>

      {/* Summary Results */}
      <section className="print-card rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#1e3b32]">
            {completedRows === TOTAL_INDICATORS ? "Hasil Uji" : "Hasil Sementara"}
          </h2>
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
              completedRows === TOTAL_INDICATORS
                ? "bg-[#e3f2e9] text-[#15503d]"
                : "bg-[#fae8bc] text-[#784812]"
            }`}
          >
            {isSimulation ? "Simulasi · " : ""}
            {completedRows} / {TOTAL_INDICATORS} indikator
          </span>
        </div>

        {isV && aikenSummary && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#f1f6f1] p-4">
                <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                  {formatDecimalId(aikenSummary.criticalV, 4)}
                </div>
                <div className="text-xs text-[#586b62]">
                  V minimum per indikator (α = 0,05)
                </div>
              </div>
              <div className="rounded-xl bg-[#f1f6f1] p-4">
                <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                  {aikenSummary.completedCount > 0
                    ? `${aikenSummary.rawSignificantCount} / ${aikenSummary.completedCount}`
                    : "—"}
                </div>
                <div className="text-xs text-[#586b62]">
                  p ≤ 0,05 sebelum koreksi
                </div>
              </div>
              <div className="rounded-xl bg-[#f1f6f1] p-4">
                <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                  {aikenSummary.completedCount === TOTAL_INDICATORS
                    ? `${aikenSummary.holmSignificantCount} / ${TOTAL_INDICATORS}`
                    : "—"}
                </div>
                <div className="text-xs text-[#586b62]">
                  p Holm ≤ 0,05 ({TOTAL_INDICATORS} uji)
                </div>
              </div>
            </div>

            {holmFeasibility !== "reachable" && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#8a4314]">
                {holmFeasibility === "impossible"
                  ? `Dengan ${activeLab.raterCount} ahli, skor maksimum pun belum dapat melewati ambang pertama koreksi Holm untuk ${TOTAL_INDICATORS} uji. Gunakan nilai V dan alasan ahli sebagai bukti deskriptif.`
                  : `Dengan ${activeLab.raterCount} ahli, koreksi Holm untuk ${TOTAL_INDICATORS} uji sangat ketat: harus ada indikator yang diberi skor 4 oleh semua ahli agar hasilnya bisa signifikan. Sertakan nilai V dan alasan ahli sebagai pendukung.`}
              </p>
            )}

            {aikenSummary.lowestItems.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#1e3b32]">
                  Indikator dengan V terendah
                </h3>
                <div className="mt-2 space-y-1.5 text-xs text-[#4a6056]">
                  {aikenSummary.lowestItems.slice(0, 3).map((item) => {
                    const ind = ALL_INDICATORS[item.index];
                    return (
                      <p key={ind.code}>
                        <strong className="text-[#1e3b32]">
                          {ind.code} · V = {formatDecimalId(item.v, 4)}
                        </strong>{" "}
                        ({ind.aspect}) — {ind.statement}
                      </p>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {!isV && kappaSummary && (
          <div className="mt-4 space-y-4">
            {kappaSummary.n < TOTAL_INDICATORS ? (
              <p className="text-sm text-[#586b62]">
                Lengkapi{" "}
                <strong>{TOTAL_INDICATORS - kappaSummary.n} pasangan</strong>{" "}
                lagi untuk menghitung Kappa Cohen berbobot linear. Skor kosong
                tidak dianggap nol.
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#f1f6f1] p-4">
                    <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                      {kappaSummary.k === null
                        ? "N/A"
                        : formatDecimalId(kappaSummary.k, 4)}
                    </div>
                    <div className="text-xs text-[#586b62]">
                      Kappa Berbobot Linear (κ)
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#f1f6f1] p-4">
                    <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                      {formatDecimalId(kappaSummary.exactAgreementPct, 1)}%
                    </div>
                    <div className="text-xs text-[#586b62]">
                      Skor identik ({kappaSummary.same} dari {TOTAL_INDICATORS})
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#f1f6f1] p-4">
                    <div className="text-2xl font-extrabold tabular-nums text-[#1e3b32]">
                      {kappaSummary.n - kappaSummary.same}
                    </div>
                    <div className="text-xs text-[#586b62]">
                      Indikator berbeda skor
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#4a6056]">
                  {kappaSummary.k === null
                    ? "Kedua evaluator hanya memakai satu kategori skor yang sama sehingga penyebut E = 0 dan κ tidak terdefinisi."
                    : `κ = 1 − (${TOTAL_INDICATORS} × ${kappaSummary.obs}) / ${kappaSummary.exp}.`}
                </p>

                <div>
                  <h3 className="mb-2 text-sm font-bold text-[#1e3b32]">
                    Matriks Kontingensi (Baris = A, Kolom = B)
                  </h3>
                  <table className="w-full max-w-md border-collapse text-center text-xs tabular-nums">
                    <thead>
                      <tr className="bg-[#e8f3e9]">
                        <th className="border border-[#dae5de] p-2">A / B</th>
                        {[1, 2, 3, 4].map((n) => (
                          <th key={n} className="border border-[#dae5de] p-2">
                            {n}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {kappaSummary.matrix.map((row, rIdx) => (
                        <tr key={rIdx}>
                          <th className="border border-[#dae5de] bg-[#e8f3e9] p-2">
                            {rIdx + 1}
                          </th>
                          {row.map((val, cIdx) => (
                            <td
                              key={cIdx}
                              className={`border border-[#dae5de] p-2 ${
                                rIdx === cIdx ? "bg-[#e8f3e9] font-bold" : ""
                              }`}
                            >
                              {val}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-2 text-xs text-[#586b62]">
                    Selisih ≥ 2 tingkat:{" "}
                    <strong>
                      {kappaSummary.majorDiffCodes.length > 0
                        ? kappaSummary.majorDiffCodes.join(", ")
                        : "tidak ada"}
                    </strong>
                    .
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Sticky Filter Shelf */}
      <div className="no-print sticky top-14 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e2e4d9] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur lg:top-2">
        <strong className="text-xs text-[#15503d]">
          {completedRows} / {TOTAL_INDICATORS} lengkap
        </strong>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter dimensi"
            value={dimFilter}
            onChange={(e) => setDimFilter(Number(e.target.value))}
            className="rounded-lg border border-[#ccdace] bg-white px-2.5 py-1.5 text-xs"
          >
            <option value={-1}>Semua dimensi (38)</option>
            {DIMENSIONS.map((d) => (
              <option key={d.id} value={d.index}>
                {d.shortName} ({d.indicators.length})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={jumpToFirstEmpty}
            className="rounded-lg bg-[#edf1e9] px-3 py-1.5 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc]"
          >
            Cari Kosong
          </button>
        </div>
      </div>

      {/* Indicator Matrix Table */}
      <section className="print-card rounded-2xl border border-[#e2e4d9] bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[#1e3b32]">
          Skor per Indikator (P01–H10)
        </h2>
        <p className="mt-1 text-xs text-[#586b62]">
          {isV
            ? RELEVANCE_SCALE.map((r) => `${r.value} ${r.label}`).join(" · ")
            : SCORE_SCALE.map((s) => `${s.value} ${s.shortLabel}`).join(" · ")}
        </p>

        <div className="mt-4 divide-y divide-[#e4ece5]">
          {ALL_INDICATORS.map((ind, rowIdx) => {
            if (dimFilter >= 0 && ind.dimensionIndex !== dimFilter) return null;
            const dim = DIMENSIONS[ind.dimensionIndex];
            const rowValues = activeLab.rows[rowIdx] ?? [];
            const vRes = aikenSummary?.results[rowIdx];

            return (
              <div
                key={ind.code}
                className="print-break-avoid grid gap-3 py-3.5 md:grid-cols-[1.15fr_1fr] md:items-center"
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#356654]">
                    {ind.code} · {dim.shortName} · {ind.aspect}
                  </div>
                  <p className="mt-0.5 text-sm text-[#1e3b32]">
                    {ind.statement}
                  </p>
                </div>

                <div>
                  <div className="no-print flex flex-wrap gap-1.5">
                    {rowValues.map((val, colIdx) => (
                      <label
                        key={colIdx}
                        className="flex flex-col items-center text-[11px] font-semibold text-[#53695f]"
                      >
                        <span>
                          {isV ? `A${colIdx + 1}` : colIdx === 0 ? "A" : "B"}
                        </span>
                        <input
                          id={`cell-${rowIdx}-${colIdx}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={val > 0 ? String(val) : ""}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleCellChange(rowIdx, colIdx, e.target.value)
                          }
                          aria-label={`${ind.code} ${isV ? `Ahli ${colIdx + 1}` : colIdx === 0 ? "A" : "B"}`}
                          className="mt-1 h-10 w-10 rounded-lg border border-[#ccdace] bg-[#fafbf9] text-center text-base font-bold text-[#15503d] outline-none focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/25"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-1.5 text-xs tabular-nums text-[#4a6056]">
                    <span className="hidden print-only font-semibold">
                      Skor: {rowValues.map((x) => x || "–").join(" / ")} ·{" "}
                    </span>
                    {isV ? (
                      vRes ? (
                        <span>
                          S = {vRes.s} · V = {formatDecimalId(vRes.v, 4)} · p ={" "}
                          {formatProbId(vRes.p)}
                          {vRes.holm !== null
                            ? ` · p Holm = ${formatProbId(vRes.holm)}`
                            : ""}
                        </span>
                      ) : (
                        <span>Belum lengkap</span>
                      )
                    ) : isValidScore(rowValues[0]) && isValidScore(rowValues[1]) ? (
                      rowValues[0] === rowValues[1] ? (
                        <span className="text-emerald-700 font-medium">
                          Skor sama
                        </span>
                      ) : (
                        <span className="text-amber-800 font-medium">
                          Selisih {Math.abs(rowValues[0] - rowValues[1])}
                        </span>
                      )
                    ) : (
                      <span>Belum lengkap</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
