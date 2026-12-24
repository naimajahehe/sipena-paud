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
  formatDateId,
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
          <h1 className="mt-0.5 text-4xl leading-tight">
            Rekap Seluruh Satuan PAUD
          </h1>
          <p className="text-sm text-muted">
            Pantau hasil evaluasi dari semua evaluator terdaftar, ekspor rekap
            CSV, dan kelola hak akses pengguna.
          </p>
        </div>

        <a
          href="/api/admin/export"
          className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
        >
          <Download className="h-4 w-4" />
          <span>Unduh Rekap CSV</span>
        </a>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Evaluasi Selesai</span>
            <FileCheck2 className="h-4 w-4 text-leaf" />
          </div>
          <div className="font-number mt-2 text-4xl text-ink">
            {stats.completedCount}
          </div>
          <div className="mt-1 text-xs text-muted">
            dari {stats.total} total ({stats.draftCount} draf)
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Satuan PAUD Terdata</span>
            <Building2 className="h-4 w-4 text-muted" />
          </div>
          <div className="font-number mt-2 text-4xl text-ink">
            {stats.uniqueInstitutions}
          </div>
          <div className="mt-1 text-xs text-muted">
            Lembaga PAUD unik
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Rata-rata Ketercapaian</span>
            <Shield className="h-4 w-4 text-muted" />
          </div>
          <div className="font-number mt-2 text-4xl text-leaf">
            {formatDecimalId(stats.avgPct, 1)}%
          </div>
          <div className="mt-1 text-xs text-muted">
            Dari seluruh evaluasi selesai
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Akun Terdaftar</span>
            <Users className="h-4 w-4 text-muted" />
          </div>
          <div className="font-number mt-2 text-4xl text-ink">
            {users.length}
          </div>
          <div className="mt-1 text-xs text-muted">
            {users.filter((u) => u.role === "admin").length} Admin ·{" "}
            {users.filter((u) => u.role !== "admin").length} Evaluator
          </div>
        </div>
      </div>

      {/* Category Distribution + Dimension Averages */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-base font-bold text-ink">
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
                  <div className="text-xs opacity-80">{cat.rangeLabel}</div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-base font-bold text-ink">
            Rata-rata Capaian per Dimensi
          </h2>
          <div className="mt-4 space-y-3">
            {stats.dimAverages.map((dim) => (
              <div
                key={dim.id}
                className="grid grid-cols-[120px_1fr_54px] items-center gap-3 text-xs sm:text-sm"
              >
                <span className="truncate font-medium text-muted">
                  {dim.shortName}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-soft">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${dim.avgPct}%`,
                      backgroundColor: dim.color,
                    }}
                  />
                </div>
                <b className="text-right tabular-nums text-ink">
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
              ? "bg-brand text-white"
              : "bg-soft text-ink hover:bg-soft-hover"
          }`}
        >
          Rekap Evaluasi ({evals.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "users"
              ? "bg-brand text-white"
              : "bg-soft text-ink hover:bg-soft-hover"
          }`}
        >
          Manajemen Akun ({users.length})
        </button>
      </div>

      {tab === "rekap" ? (
        <section className="rounded-3xl bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari satuan PAUD, program, atau nama evaluator..."
                className="w-full rounded-xl border border-control bg-mist py-2 pr-3.5 pl-10 text-sm outline-none focus:border-focus"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-control bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua status</option>
              <option value="completed">Selesai</option>
              <option value="draft">Draf</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-control bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua kategori</option>
              <option value="A">Kategori A</option>
              <option value="B">Kategori B</option>
              <option value="C">Kategori C</option>
              <option value="D">Kategori D</option>
            </select>
          </div>

          {filteredEvals.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              Belum ada data evaluasi yang cocok.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-mist text-xs text-muted">
                    <th className="px-3 py-2.5">Satuan PAUD &amp; Program</th>
                    <th className="px-3 py-2.5">Evaluator</th>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5 text-center">Skor / %</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredEvals.map((ev) => {
                    const cat = ev.categoryCode
                      ? QUALITY_CATEGORIES[
                          ev.categoryCode as keyof typeof QUALITY_CATEGORIES
                        ]
                      : null;
                    return (
                      <tr key={ev.id} className="hover:bg-mist">
                        <td className="px-3 py-3">
                          <div className="font-bold text-ink">
                            {ev.satuanPaud || "Tanpa Satuan PAUD"}
                          </div>
                          <div className="text-xs text-muted">
                            {ev.namaProgram || "Tanpa Nama Program"}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className="font-semibold text-ink">
                            {ev.namaEvaluator || ev.ownerName || "—"}
                          </div>
                          <div className="text-muted">{ev.ownerEmail}</div>
                        </td>
                        <td className="px-3 py-3 text-xs tabular-nums text-muted">
                          {formatDateId(ev.tanggalEvaluasi) || "—"}
                        </td>
                        <td className="px-3 py-3 text-center text-xs tabular-nums">
                          <div className="font-bold text-ink">
                            {formatDecimalId(ev.percentage, 1)}%
                          </div>
                          <div className="text-muted">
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
                            <span className="inline-block rounded-lg bg-sun-soft px-2 py-0.5 text-xs font-bold text-sun-ink">
                              Draf {ev.answeredCount}/{TOTAL_INDICATORS}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/evaluasi/${ev.id}/laporan?from=admin`}
                              className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-deep"
                            >
                              Laporan
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === ev.id}
                              onClick={() => handleDeleteEvaluation(ev.id)}
                              className="rounded-full bg-danger-soft p-1.5 text-danger hover:bg-danger-line disabled:opacity-50"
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
        <section className="rounded-3xl bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-mist text-xs text-muted">
                  <th className="px-3 py-2.5">Nama &amp; Email</th>
                  <th className="px-3 py-2.5">Satuan PAUD / Instansi</th>
                  <th className="px-3 py-2.5 text-center">Evaluasi</th>
                  <th className="px-3 py-2.5 text-center">Peran</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-3">
                      <div className="font-bold text-ink">
                        {u.name}
                        {u.id === currentUserId && (
                          <span className="ml-2 text-xs font-normal text-muted">
                            (Anda)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted">{u.email}</div>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">
                      {u.institution || "—"}
                    </td>
                    <td className="px-3 py-3 text-center text-xs font-bold tabular-nums">
                      {u.evaluationCount}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                          u.role === "admin"
                            ? "bg-sun-soft text-sun-ink"
                            : "bg-soft text-leaf"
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
                        className="rounded-full bg-soft px-3 py-1.5 text-xs font-semibold text-ink hover:bg-soft-hover disabled:opacity-50"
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
