"use client";

import {
  Download,
  FileText,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import type { EvaluationRecord } from "@/db/schema";
import { discardAutosave, evaluationQueueKey } from "@/lib/autosave";
import { TOTAL_INDICATORS } from "@/lib/instrument";
import {
  computeEvaluationSummary,
  formatDateId,
  formatDecimalId,
  QUALITY_CATEGORIES,
} from "@/lib/stats";

interface Props {
  initialItems: EvaluationRecord[];
}

export function HistoryClient({ initialItems }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<EvaluationRecord[]>(initialItems);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (
        categoryFilter !== "all" &&
        (item.status !== "completed" || item.categoryCode !== categoryFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return [
        item.namaProgram,
        item.satuanPaud,
        item.temaTopik,
        item.namaPendidik,
        item.namaEvaluator,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, search, statusFilter, categoryFilter]);

  async function handleDelete(id: string) {
    if (!confirm("Hapus evaluasi ini secara permanen dari database?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/evaluations/${id}`, { method: "DELETE" });
      if (res.ok) {
        discardAutosave(evaluationQueueKey(id));
        setItems((prev) => prev.filter((item) => item.id !== id));
      } else {
        const data = await res.json();
        alert(data?.error || "Gagal menghapus evaluasi.");
      }
    } finally {
      setBusyId(null);
    }
  }

  function handleBackupAll() {
    const payload = {
      version: "SIPENA-38-CLOUD-1",
      exportedAt: new Date().toISOString(),
      evaluations: items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SIPENA-Cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const raw = JSON.parse(await file.text());
      const list = Array.isArray(raw?.evaluations)
        ? raw.evaluations
        : raw?.evaluation
          ? [raw.evaluation]
          : null;
      if (!list || list.length === 0) {
        alert("Format file cadangan SIPENA tidak valid.");
        return;
      }
      if (
        !confirm(
          `Impor ${list.length} evaluasi ke akun cloud Anda (tidak menghapus data lama)?`
        )
      ) {
        return;
      }
      let imported = 0;
      for (const ev of list) {
        const res = await fetch("/api/evaluations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            satuanPaud: ev.satuanPaud || "",
            namaProgram: ev.namaProgram || "",
            temaTopik: ev.temaTopik || "",
            namaPendidik: ev.namaPendidik || "",
            kelompokUsia: ev.kelompokUsia || "",
            periodePelaksanaan: ev.periodePelaksanaan || "",
            tanggalEvaluasi: ev.tanggalEvaluasi || "",
            namaEvaluator: ev.namaEvaluator || "",
            namaKepalaSekolah: ev.namaKepalaSekolah || "",
            scores: ev.scores || {},
            evidenceNotes: ev.evidenceNotes || {},
            dimensionNotes:
              Array.isArray(ev.dimensionNotes) && ev.dimensionNotes.length === 4
                ? ev.dimensionNotes
                : ["", "", "", ""],
            recommendation: ev.recommendation || "",
            status: ev.status === "completed" ? "completed" : "draft",
          }),
        });
        if (res.ok) imported++;
      }
      alert(`Berhasil mengimpor ${imported} evaluasi.`);
      router.refresh();
      const latest = await fetch("/api/evaluations").then((r) => r.json());
      if (Array.isArray(latest?.items)) {
        setItems(latest.items);
      }
    } catch {
      alert("Gagal membaca file cadangan JSON.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl leading-tight">
            Riwayat evaluasi saya
          </h1>
          <p className="text-sm text-muted">
            {items.length} evaluasi di akun Anda
          </p>
        </div>
      </div>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4">
        <div className="relative w-full sm:w-auto sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama satuan PAUD, program, topik, atau guru..."
            className="w-full rounded-xl border border-control bg-mist py-2 pr-3.5 pl-10 text-sm outline-none focus:border-focus"
          />
        </div>
        <select
          aria-label="Filter status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-control bg-white px-3 py-2 text-sm sm:flex-none"
        >
          <option value="all">Semua status</option>
          <option value="draft">Draf</option>
          <option value="completed">Selesai</option>
        </select>
        <select
          aria-label="Filter kategori mutu"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-control bg-white px-3 py-2 text-sm sm:flex-none"
        >
          <option value="all">Semua kategori</option>
          <option value="A">Kategori A (86–100%)</option>
          <option value="B">Kategori B (71–85%)</option>
          <option value="C">Kategori C (56–70%)</option>
          <option value="D">Kategori D (&lt;56%)</option>
        </select>
      </section>

      {/* Evaluation List */}
      {filtered.length === 0 ? (
        <section className="rounded-3xl bg-white p-8 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted" />
          <h2 className="mt-3 text-lg font-bold text-ink">
            {items.length === 0
              ? "Belum ada evaluasi tersimpan"
              : "Tidak ada evaluasi yang cocok dengan filter"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {items.length === 0
              ? "Mulai evaluasi pembelajaran PAUD pertama Anda sekarang."
              : "Ubah kata kunci pencarian atau pilih filter lain."}
          </p>
          {items.length === 0 && (
            <div className="mt-4">
              <NewEvaluationButton label="Mulai evaluasi pertama" />
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const summary = computeEvaluationSummary(item.scores);
            const cat = item.categoryCode
              ? QUALITY_CATEGORIES[item.categoryCode as keyof typeof QUALITY_CATEGORIES]
              : summary.category;

            return (
              <article
                key={item.id}
                className="flex flex-col gap-4 rounded-3xl bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div
                    className={`grid h-20 w-20 shrink-0 place-content-center rounded-2xl text-center ${
                      item.status === "completed" ? cat.badgeClass : "bg-sun-soft text-sun-ink"
                    }`}
                  >
                    <span className={`text-3xl leading-none ${item.status === "completed" ? "font-display" : "font-number"}`}>
                      {item.status === "completed" ? cat.code : item.answeredCount}
                    </span>
                    <span className="mt-1 text-xs font-semibold tabular-nums">
                      {item.status === "completed"
                        ? `${formatDecimalId(item.percentage, 1)}%`
                        : `dari ${TOTAL_INDICATORS}`}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-snug">
                      {item.namaProgram || "Tanpa nama program"}
                    </h3>
                    <p className="text-sm text-muted">
                      {[item.satuanPaud, item.kelompokUsia].filter(Boolean).join(", ") ||
                        "Satuan PAUD belum diisi"}
                    </p>
                    <p className="text-sm text-muted">
                      {item.status === "completed" ? "Selesai" : "Draf"}
                      {item.tanggalEvaluasi ? `, ${formatDateId(item.tanggalEvaluasi)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={
                      item.status === "completed"
                        ? `/evaluasi/${item.id}/laporan`
                        : `/evaluasi/${item.id}`
                    }
                    className="flex-1 rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-white hover:bg-leaf sm:flex-none"
                  >
                    {item.status === "completed" ? "Buka laporan" : "Lanjutkan"}
                  </Link>
                  {item.status === "completed" && (
                    <Link
                      href={`/evaluasi/${item.id}`}
                      className="rounded-full bg-soft px-5 py-3 text-sm font-semibold hover:bg-soft-hover"
                    >
                      Edit
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Hapus ${item.namaProgram || "evaluasi tanpa nama"}`}
                    title="Hapus"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-danger hover:bg-danger-soft disabled:opacity-50"
                  >
                    <Trash2 aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Backup / Import JSON */}
      <section className="rounded-3xl bg-white p-6">
        <h2 className="text-lg font-bold text-ink">
          Cadangan &amp; Impor Data JSON
        </h2>
        <p className="mt-1 text-sm text-muted">
          Unduh salinan semua evaluasi Anda, atau impor cadangan dari perangkat
          lain.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleBackupAll}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-soft px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft-hover disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Unduh Cadangan JSON</span>
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-control bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mist disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>{importing ? "Mengimpor..." : "Impor File JSON"}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportBackup}
          />
        </div>
      </section>
    </div>
  );
}
