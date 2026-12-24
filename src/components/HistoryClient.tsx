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
          <h1 className="text-3xl font-bold tracking-tight text-[#1e3b32]">
            Riwayat evaluasi saya
          </h1>
          <p className="text-sm text-[#586b62]">
            {items.length} evaluasi tersimpan di akun cloud Anda
          </p>
        </div>
        <NewEvaluationButton />
      </div>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e2e4d9] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama satuan PAUD, program, topik, atau guru..."
            className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2 pr-3.5 pl-10 text-sm outline-none focus:border-[#15503d]"
          />
        </div>
        <select
          aria-label="Filter status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#ccdace] bg-white px-3 py-2 text-sm text-[#1e3b32]"
        >
          <option value="all">Semua status</option>
          <option value="draft">Draf</option>
          <option value="completed">Selesai</option>
        </select>
        <select
          aria-label="Filter kategori mutu"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#ccdace] bg-white px-3 py-2 text-sm text-[#1e3b32]"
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
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-8 text-center">
          <FileText className="mx-auto h-10 w-10 text-[#8ba094]" />
          <h2 className="mt-3 text-lg font-bold text-[#1e3b32]">
            {items.length === 0
              ? "Belum ada evaluasi tersimpan"
              : "Tidak ada evaluasi yang cocok dengan filter"}
          </h2>
          <p className="mt-1 text-sm text-[#586b62]">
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
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e2e4d9] bg-white p-5 transition hover:border-[#c2d4c8]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#586b62]">
                    {item.tanggalEvaluasi || "Tanpa tanggal"}
                    {item.satuanPaud ? ` · ${item.satuanPaud}` : ""}
                    {item.kelompokUsia ? ` · ${item.kelompokUsia}` : ""}
                  </div>
                  <h3 className="mt-1 truncate text-lg font-bold text-[#1e3b32]">
                    {item.namaProgram || "Tanpa Nama Program"}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {item.status === "completed" ? (
                      <>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${cat.badgeClass}`}
                        >
                          Selesai · {formatDecimalId(item.percentage, 1)}% ·
                          Kategori {cat.code}
                        </span>
                        <span className="text-xs text-[#586b62]">
                          {item.totalScore} / {summary.maxScore} poin
                        </span>
                      </>
                    ) : (
                      <span className="rounded-lg bg-[#fae8bc] px-2.5 py-0.5 text-xs font-bold text-[#784812]">
                        Draf · {item.answeredCount} / {TOTAL_INDICATORS}{" "}
                        indikator
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === "completed" ? (
                    <Link
                      href={`/evaluasi/${item.id}/laporan`}
                      className="rounded-xl bg-[#15503d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e3d2f] sm:text-sm"
                    >
                      Buka Laporan
                    </Link>
                  ) : (
                    <Link
                      href={`/evaluasi/${item.id}`}
                      className="rounded-xl bg-[#15503d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e3d2f] sm:text-sm"
                    >
                      Lanjutkan
                    </Link>
                  )}
                  <Link
                    href={`/evaluasi/${item.id}`}
                    className="rounded-xl bg-[#edf1e9] px-3.5 py-2 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc] sm:text-sm"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#fff3ec] px-3 py-2 text-xs font-semibold text-[#973f22] hover:bg-[#fde2d3] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Hapus</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Backup / Import JSON */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-lg font-bold text-[#1e3b32]">
          Cadangan &amp; Impor Data JSON
        </h2>
        <p className="mt-1 text-sm text-[#586b62]">
          Seluruh evaluasi Anda sudah tersimpan aman di database cloud Neon
          Postgres. Anda juga dapat mengunduh arsip salinan JSON atau mengimpor
          cadangan dari perangkat lain.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleBackupAll}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#edf1e9] px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#dce8dc] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Unduh Cadangan JSON</span>
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#ccdace] bg-white px-4 py-2.5 text-sm font-semibold text-[#1e3b32] hover:bg-[#f4f7f2] disabled:opacity-50"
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
