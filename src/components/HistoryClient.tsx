"use client";

import {
  ChevronRight,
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
import { usePortal } from "@/components/PortalProvider";
import { PageHeader, ResultBadge } from "@/components/ui";
import type { EvaluationRecord } from "@/db/schema";
import { todayIso } from "@/lib/dates";
import { discardAutosave, evaluationQueueKey } from "@/lib/autosave";
import { TOTAL_INDICATORS } from "@/lib/instrument";
import {
  formatDateId,
  formatDecimalId,
  QUALITY_CATEGORIES,
} from "@/lib/stats";

interface Props {
  initialItems: EvaluationRecord[];
}

const PAGE_SIZE = 15;

export function HistoryClient({ initialItems }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<EvaluationRecord[]>(initialItems);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { confirm, toast } = usePortal();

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
    const name = items.find((item) => item.id === id)?.namaProgram || "Evaluasi tanpa nama";
    const ok = await confirm({
      title: "Hapus evaluasi?",
      message: `${name} beserta skor dan catatannya akan hilang permanen.`,
      confirmLabel: "Hapus",
      danger: true,
    });
    if (!ok) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/evaluations/${id}`, { method: "DELETE" });
      if (res.ok) {
        discardAutosave(evaluationQueueKey(id));
        setItems((prev) => prev.filter((item) => item.id !== id));
        toast("Evaluasi dihapus.");
      } else {
        const data = await res.json().catch(() => null);
        toast(data?.error || "Gagal menghapus evaluasi.", "error");
      }
    } catch {
      toast("Koneksi terputus. Evaluasi belum dihapus.", "error");
    } finally {
      setBusyId(null);
    }
  }

  function handleBackupAll() {
    const payload = {
      version: "TILIK-38-CLOUD-1",
      exportedAt: new Date().toISOString(),
      evaluations: items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tilik-Cadangan-${todayIso()}.json`;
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
        toast("Format file cadangan Tilik tidak valid.", "error");
        return;
      }
      if (
        !(await confirm({
          title: "Impor cadangan?",
          message: `${list.length} evaluasi akan ditambahkan. Data lama tidak dihapus.`,
          confirmLabel: "Impor",
        }))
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
      toast(
        imported === list.length
          ? `${imported} evaluasi berhasil diimpor.`
          : `${imported} dari ${list.length} evaluasi berhasil diimpor. Sisanya ditolak karena datanya tidak valid.`,
        imported === list.length ? "success" : "error"
      );
      router.refresh();
      const latest = await fetch("/api/evaluations").then((r) => r.json());
      if (Array.isArray(latest?.items)) {
        setItems(latest.items);
      }
    } catch {
      toast("Gagal membaca file cadangan JSON.", "error");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  const completedCount = items.filter((item) => item.status === "completed").length;
  const tabs = [
    { value: "all", label: "Semua", count: items.length },
    { value: "draft", label: "Draf", count: items.length - completedCount },
    { value: "completed", label: "Selesai", count: completedCount },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Riwayat evaluasi" description="Semua evaluasi di akun Anda.">
        <button
          type="button"
          disabled={importing}
          onClick={() => fileRef.current?.click()}
          className="btn btn-secondary"
        >
          <Upload aria-hidden="true" className="h-4 w-4" />
          {importing ? "Mengimpor…" : "Impor"}
        </button>
        <button
          type="button"
          onClick={handleBackupAll}
          disabled={items.length === 0}
          className="btn btn-secondary"
        >
          <Download aria-hidden="true" className="h-4 w-4" />
          Unduh cadangan
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json"
          aria-label="File cadangan JSON"
          className="hidden"
          onChange={handleImportBackup}
        />
      </PageHeader>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div role="group" aria-label="Filter status" className="flex rounded-xl bg-soft p-1">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={statusFilter === tab.value}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`min-h-9 rounded-lg px-3 text-sm font-bold ${
                  statusFilter === tab.value ? "bg-white shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {tab.label} <span className="tabular-nums text-muted">{tab.count}</span>
              </button>
            ))}
          </div>
          <div className="relative min-w-52 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              aria-label="Cari evaluasi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari program, sekolah, atau guru"
              className="field py-2.5 pl-10"
            />
          </div>
          <select
            aria-label="Filter kategori mutu"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="field w-full py-2.5 sm:w-auto"
          >
            <option value="all">Semua kategori</option>
            {Object.values(QUALITY_CATEGORIES).map((cat) => (
              <option key={cat.code} value={cat.code}>
                Kategori {cat.code} ({cat.rangeLabel})
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-act-soft text-act-ink">
              <FileText aria-hidden="true" className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg">
              {items.length === 0 ? "Belum ada evaluasi" : "Tidak ada yang cocok"}
            </h2>
            <p className="mt-1 text-muted">
              {items.length === 0
                ? "Evaluasi yang Anda buat akan tersimpan di sini."
                : "Ubah kata kunci atau pilih filter lain."}
            </p>
            {items.length === 0 && (
              <NewEvaluationButton label="Mulai evaluasi pertama" className="btn btn-primary mt-5" />
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {filtered.slice(0, visibleCount).map((item) => {
              const done = item.status === "completed";
              const name = item.namaProgram || "Tanpa nama program";
              return (
                <li
                  key={item.id}
                  className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-mist sm:px-5 md:grid-cols-[auto_1fr_11rem_8.5rem_auto]"
                >
                  <ResultBadge item={item} />
                  <div className="min-w-0">
                    <h2 className="truncate text-base leading-snug">
                      <Link
                        href={done ? `/evaluasi/${item.id}/laporan` : `/evaluasi/${item.id}`}
                        className="after:absolute after:inset-0"
                      >
                        {name}
                      </Link>
                    </h2>
                    <p className="truncate text-sm text-muted">
                      {[item.satuanPaud, formatDateId(item.tanggalEvaluasi)]
                        .filter(Boolean)
                        .join(", ") || "Satuan PAUD belum diisi"}
                    </p>
                  </div>
                  <div className="order-last col-span-2 col-start-2 md:order-none md:col-span-1 md:col-start-auto">
                    <div className="flex justify-between text-xs font-bold tabular-nums">
                      <span>{done ? "Capaian" : "Terisi"}</span>
                      <span>
                        {done
                          ? `${formatDecimalId(item.percentage, 1)}%`
                          : `${item.answeredCount}/${TOTAL_INDICATORS}`}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-soft">
                      <div
                        className={`h-full rounded-full ${done ? "bg-brand" : "bg-sun"}`}
                        style={{
                          width: `${done ? item.percentage : (item.answeredCount / TOTAL_INDICATORS) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="hidden items-center justify-end gap-1 text-sm font-bold text-brand md:flex"
                  >
                    {done ? "Buka laporan" : "Lanjutkan"}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Hapus ${name}`}
                    title="Hapus"
                    className="relative z-10 grid h-11 w-11 place-items-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 aria-hidden="true" className="h-5 w-5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {filtered.length > visibleCount && (
          <div className="border-t border-line p-4 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="btn btn-secondary"
            >
              Tampilkan lagi ({filtered.length - visibleCount})
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
