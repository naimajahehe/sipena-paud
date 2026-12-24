"use client";

import {
  Building2,
  Download,
  FileCheck2,
  Search,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EvaluationRecord } from "@/db/schema";
import { discardAutosave, evaluationQueueKey } from "@/lib/autosave";
import { DIMENSIONS, TOTAL_INDICATORS } from "@/lib/instrument";
import {
  computeEvaluationSummary,
  formatDecimalId,
  QUALITY_CATEGORIES,
} from "@/lib/stats";

export interface AdminEvaluationItem extends EvaluationRecord {
  ownerName: string;
  ownerEmail: string;
  ownerInstitution: string;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  institution: string;
  createdAt: string;
  evaluationCount: number;
}

interface Props {
  currentUserId: string;
  initialEvaluations: AdminEvaluationItem[];
  initialUsers: AdminUserItem[];
}

export function AdminDashboardClient({
  currentUserId,
  initialEvaluations,
  initialUsers,
}: Props) {
  const [tab, setTab] = useState<"rekap" | "users">("rekap");
  const [evals, setEvals] = useState<AdminEvaluationItem[]>(initialEvaluations);
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const completed = evals.filter((e) => e.status === "completed");
    const uniqueInstitutions = new Set(
      evals
        .map((e) => e.satuanPaud.trim().toLowerCase())
        .filter(Boolean)
    ).size;
    const avgPct =
      completed.length > 0
        ? completed.reduce((sum, e) => sum + e.percentage, 0) / completed.length
        : 0;

    const categoryCounts = { A: 0, B: 0, C: 0, D: 0 };
    const dimPctTotals = [0, 0, 0, 0];

    for (const ev of completed) {
      const s = computeEvaluationSummary(ev.scores);
      categoryCounts[s.category.code]++;
      s.dimensions.forEach((d, idx) => {
        dimPctTotals[idx] += d.percentage;
      });
    }

    const dimAverages = DIMENSIONS.map((dim, idx) => ({
      ...dim,
      avgPct: completed.length > 0 ? dimPctTotals[idx] / completed.length : 0,
    }));

    return {
      total: evals.length,
      completedCount: completed.length,
      draftCount: evals.length - completed.length,
      uniqueInstitutions,
      avgPct,
      categoryCounts,
      dimAverages,
    };
  }, [evals]);

  const filteredEvals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evals.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (catFilter !== "all" && (e.status !== "completed" || e.categoryCode !== catFilter)) {
        return false;
      }
      if (!q) return true;
      return [
        e.satuanPaud,
        e.namaProgram,
        e.temaTopik,
        e.namaEvaluator,
        e.ownerName,
        e.ownerEmail,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [evals, search, statusFilter, catFilter]);

  async function handleDeleteEvaluation(id: string) {
    if (!confirm("Hapus evaluasi ini secara permanen dari sistem?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/evaluations/${id}`, { method: "DELETE" });
      if (res.ok) {
        discardAutosave(evaluationQueueKey(id));
        setEvals((prev) => prev.filter((e) => e.id !== id));
      } else {
        const data = await res.json();
        alert(data?.error || "Gagal menghapus evaluasi.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleRole(u: AdminUserItem) {
    const nextRole = u.role === "admin" ? "evaluator" : "admin";
    if (
      !confirm(
        `Ubah peran "${u.name}" (${u.email}) menjadi ${
          nextRole === "admin" ? "Admin" : "Evaluator"
        }?`
      )
    ) {
      return;
    }
    setBusyId(u.id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || "Gagal mengubah peran.");
        return;
      }
      setUsers((prev) =>
        prev.map((item) =>
          item.id === u.id ? { ...item, role: nextRole } : item
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-[#784812]">
            Panel Administrator SIPENA
          </div>
          <h1 className="mt-0.5 text-3xl font-bold tracking-tight text-[#1e3b32]">
            Rekap Seluruh Satuan PAUD
          </h1>
          <p className="text-sm text-[#586b62]">
            Pantau hasil evaluasi dari semua evaluator terdaftar, ekspor rekap
            CSV, dan kelola hak akses pengguna.
          </p>
        </div>

        <a
          href="/api/admin/export"
          className="inline-flex items-center gap-2 rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0e3d2f]"
        >
          <Download className="h-4 w-4" />
          <span>Unduh Rekap CSV</span>
        </a>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#586b62]">
            <span>Evaluasi Selesai</span>
            <FileCheck2 className="h-4 w-4 text-[#15503d]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1e3b32]">
            {stats.completedCount}
          </div>
          <div className="mt-1 text-xs text-[#586b62]">
            dari {stats.total} total ({stats.draftCount} draf)
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#586b62]">
            <span>Satuan PAUD Terdata</span>
            <Building2 className="h-4 w-4 text-[#d99126]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1e3b32]">
            {stats.uniqueInstitutions}
          </div>
          <div className="mt-1 text-xs text-[#586b62]">
            Lembaga PAUD unik
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#586b62]">
            <span>Rata-rata Ketercapaian</span>
            <Shield className="h-4 w-4 text-[#4f72a8]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#15503d]">
            {formatDecimalId(stats.avgPct, 1)}%
          </div>
          <div className="mt-1 text-xs text-[#586b62]">
            Dari seluruh evaluasi selesai
          </div>
        </div>

        <div className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#586b62]">
            <span>Akun Terdaftar</span>
            <Users className="h-4 w-4 text-[#c9653b]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1e3b32]">
            {users.length}
          </div>
          <div className="mt-1 text-xs text-[#586b62]">
            {users.filter((u) => u.role === "admin").length} Admin ·{" "}
            {users.filter((u) => u.role !== "admin").length} Evaluator
          </div>
        </div>
      </div>

      {/* Category Distribution + Dimension Averages */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <h2 className="text-base font-bold text-[#1e3b32]">
            Distribusi Status Mutu (Evaluasi Selesai)
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["A", "B", "C", "D"] as const).map((code) => {
              const cat = QUALITY_CATEGORIES[code];
              return (
                <div
                  key={code}
                  className={`rounded-xl border p-3 text-center ${cat.badgeClass}`}
                >
                  <div className="text-2xl font-extrabold tabular-nums">
                    {stats.categoryCounts[code]}
                  </div>
                  <div className="text-xs font-bold">Kategori {code}</div>
                  <div className="text-[10px] opacity-80">{cat.rangeLabel}</div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <h2 className="text-base font-bold text-[#1e3b32]">
            Rata-rata Capaian per Dimensi
          </h2>
          <div className="mt-4 space-y-3">
            {stats.dimAverages.map((dim) => (
              <div
                key={dim.id}
                className="grid grid-cols-[120px_1fr_54px] items-center gap-3 text-xs sm:text-sm"
              >
                <span className="truncate font-medium text-[#364d43]">
                  {dim.shortName}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#edf1ed]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${dim.avgPct}%`,
                      backgroundColor: dim.color,
                    }}
                  />
                </div>
                <b className="text-right tabular-nums text-[#1e3b32]">
                  {formatDecimalId(dim.avgPct, 1)}%
                </b>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("rekap")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "rekap"
              ? "bg-[#15503d] text-white"
              : "bg-[#edf1e9] text-[#1e3b32] hover:bg-[#dce8dc]"
          }`}
        >
          Rekap Evaluasi ({evals.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "users"
              ? "bg-[#15503d] text-white"
              : "bg-[#edf1e9] text-[#1e3b32] hover:bg-[#dce8dc]"
          }`}
        >
          Manajemen Akun ({users.length})
        </button>
      </div>

      {tab === "rekap" ? (
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari satuan PAUD, program, atau nama evaluator..."
                className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2 pr-3.5 pl-10 text-sm outline-none focus:border-[#15503d]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#ccdace] bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua status</option>
              <option value="completed">Selesai</option>
              <option value="draft">Draf</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-[#ccdace] bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua kategori</option>
              <option value="A">Kategori A</option>
              <option value="B">Kategori B</option>
              <option value="C">Kategori C</option>
              <option value="D">Kategori D</option>
            </select>
          </div>

          {filteredEvals.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#586b62]">
              Belum ada data evaluasi yang cocok.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e2e4d9] bg-[#f4f8f4] text-xs uppercase text-[#356654]">
                    <th className="px-3 py-2.5">Satuan PAUD &amp; Program</th>
                    <th className="px-3 py-2.5">Evaluator</th>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5 text-center">Skor / %</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2ec]">
                  {filteredEvals.map((ev) => {
                    const cat = ev.categoryCode
                      ? QUALITY_CATEGORIES[
                          ev.categoryCode as keyof typeof QUALITY_CATEGORIES
                        ]
                      : null;
                    return (
                      <tr key={ev.id} className="hover:bg-[#fafcf9]">
                        <td className="px-3 py-3">
                          <div className="font-bold text-[#1e3b32]">
                            {ev.satuanPaud || "Tanpa Satuan PAUD"}
                          </div>
                          <div className="text-xs text-[#586b62]">
                            {ev.namaProgram || "Tanpa Nama Program"}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className="font-semibold text-[#1e3b32]">
                            {ev.namaEvaluator || ev.ownerName || "—"}
                          </div>
                          <div className="text-[#586b62]">{ev.ownerEmail}</div>
                        </td>
                        <td className="px-3 py-3 text-xs tabular-nums text-[#586b62]">
                          {ev.tanggalEvaluasi || "—"}
                        </td>
                        <td className="px-3 py-3 text-center text-xs tabular-nums">
                          <div className="font-bold text-[#1e3b32]">
                            {formatDecimalId(ev.percentage, 1)}%
                          </div>
                          <div className="text-[#586b62]">
                            {ev.totalScore} / 152
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          {ev.status === "completed" && cat ? (
                            <span
                              className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-bold ${cat.badgeClass}`}
                            >
                              Kat. {cat.code}
                            </span>
                          ) : (
                            <span className="inline-block rounded-lg bg-[#fae8bc] px-2 py-0.5 text-xs font-bold text-[#784812]">
                              Draf {ev.answeredCount}/{TOTAL_INDICATORS}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/evaluasi/${ev.id}/laporan?from=admin`}
                              className="rounded-lg bg-[#15503d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0e3d2f]"
                            >
                              Laporan
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === ev.id}
                              onClick={() => handleDeleteEvaluation(ev.id)}
                              className="rounded-lg bg-[#fff3ec] p-1.5 text-[#973f22] hover:bg-[#fde2d3] disabled:opacity-50"
                              title="Hapus evaluasi"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e2e4d9] bg-[#f4f8f4] text-xs uppercase text-[#356654]">
                  <th className="px-3 py-2.5">Nama &amp; Email</th>
                  <th className="px-3 py-2.5">Satuan PAUD / Instansi</th>
                  <th className="px-3 py-2.5 text-center">Evaluasi</th>
                  <th className="px-3 py-2.5 text-center">Peran</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2ec]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-3">
                      <div className="font-bold text-[#1e3b32]">
                        {u.name}
                        {u.id === currentUserId && (
                          <span className="ml-2 text-xs font-normal text-[#586b62]">
                            (Anda)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#586b62]">{u.email}</div>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#4a6056]">
                      {u.institution || "—"}
                    </td>
                    <td className="px-3 py-3 text-center text-xs font-bold tabular-nums">
                      {u.evaluationCount}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold uppercase ${
                          u.role === "admin"
                            ? "bg-[#fae8bc] text-[#784812]"
                            : "bg-[#e3f2e9] text-[#15503d]"
                        }`}
                      >
                        {u.role === "admin" ? "Admin" : "Evaluator"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleRole(u)}
                        className="rounded-lg bg-[#edf1e9] px-3 py-1.5 text-xs font-semibold text-[#1e3b32] hover:bg-[#dce8dc] disabled:opacity-50"
                      >
                        {u.role === "admin"
                          ? "Ubah ke Evaluator"
                          : "Jadikan Admin"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
