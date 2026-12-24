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
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  AdminEvaluationRow,
  AdminFilters,
  AdminStats,
} from "@/lib/admin-evaluations";
import { discardAutosave, evaluationQueueKey } from "@/lib/autosave";
import { DIMENSIONS, TOTAL_INDICATORS } from "@/lib/instrument";
import {
  formatDateId,
  formatDecimalId,
  QUALITY_CATEGORIES,
} from "@/lib/stats";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  institution: string;
  evaluationCount: number;
}

interface Props {
  currentUserId: string;
  stats: AdminStats;
  /** null berarti tab Manajemen Akun yang terbuka. */
  evaluations: {
    rows: AdminEvaluationRow[];
    total: number;
    page: number;
    pageCount: number;
    filters: AdminFilters;
  } | null;
  users: AdminUserItem[];
}

function adminHref(filters: AdminFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.category !== "all") params.set("kategori", filters.category);
  if (page > 1) params.set("hal", String(page));
  const query = params.toString();
  return query ? `/admin?${query}` : "/admin";
}

export function AdminDashboardClient({
  currentUserId,
  stats,
  evaluations,
  users,
}: Props) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<{ userId: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleDeleteEvaluation(id: string) {
    if (!confirm("Hapus evaluasi ini secara permanen dari sistem?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/evaluations/${id}`, { method: "DELETE" });
      if (res.ok) {
        discardAutosave(evaluationQueueKey(id));
        router.refresh();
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
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetLink(u: AdminUserItem) {
    setBusyId(u.id);
    try {
      const res = await fetch("/api/admin/reset-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.path) {
        alert(data?.error || "Gagal membuat tautan. Coba lagi.");
        return;
      }
      setCopied(false);
      setResetLink({ userId: u.id, url: `${window.location.origin}${data.path}` });
    } catch {
      alert("Koneksi terputus. Coba lagi.");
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
            <FileCheck2 className="h-4 w-4 text-brand" />
          </div>
          <div className="font-number mt-2 text-4xl text-ink">
            {stats.completed}
          </div>
          <div className="mt-1 text-xs text-muted">
            dari {stats.total} total ({stats.total - stats.completed} draf)
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Satuan PAUD Terdata</span>
            <Building2 className="h-4 w-4 text-muted" />
          </div>
          <div className="font-number mt-2 text-4xl text-ink">
            {stats.institutions}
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
          <div className="font-number mt-2 text-4xl text-brand">
            {formatDecimalId(stats.average, 1)}%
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
            {stats.accounts.total}
          </div>
          <div className="mt-1 text-xs text-muted">
            {stats.accounts.admins} Admin ·{" "}
            {stats.accounts.total - stats.accounts.admins} Evaluator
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
                  className={`rounded-xl bg-mist p-3 text-center`}
                >
                  <div className="text-2xl font-extrabold tabular-nums">
                    {stats.categories[code]}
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
            {DIMENSIONS.map((dim) => (
              <div
                key={dim.id}
                className="grid grid-cols-[120px_1fr_54px] items-center gap-3 text-xs sm:text-sm"
              >
                <span className="truncate font-medium text-muted">
                  {dim.shortName}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-soft">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${stats.dimensions[dim.index]}%` }}
                  />
                </div>
                <b className="text-right tabular-nums text-ink">
                  {formatDecimalId(stats.dimensions[dim.index], 1)}%
                </b>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Tabs */}
      <nav aria-label="Bagian Admin" className="flex gap-2">
        {[
          { href: "/admin", label: `Rekap Evaluasi (${stats.total})`, active: !!evaluations },
          {
            href: "/admin?tab=akun",
            label: `Manajemen Akun (${stats.accounts.total})`,
            active: !evaluations,
          },
        ].map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            scroll={false}
            aria-current={tab.active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              tab.active ? "bg-brand text-white" : "bg-soft hover:bg-soft-hover"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {evaluations ? (
        <section className="rounded-3xl bg-white p-5">
          <Form
            key={adminHref(evaluations.filters, 1)}
            action="/admin"
            scroll={false}
            className="mb-4 flex flex-wrap items-center gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                aria-label="Cari evaluasi"
                defaultValue={evaluations.filters.q}
                placeholder="Cari satuan PAUD, program, atau nama evaluator..."
                className="w-full rounded-xl border border-control bg-mist py-2 pr-3.5 pl-10 text-sm outline-none focus:border-focus"
              />
            </div>
            <select
              name="status"
              aria-label="Filter status"
              defaultValue={evaluations.filters.status}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="rounded-xl border border-control bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua status</option>
              <option value="completed">Selesai</option>
              <option value="draft">Draf</option>
            </select>
            <select
              name="kategori"
              aria-label="Filter kategori"
              defaultValue={evaluations.filters.category}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="rounded-xl border border-control bg-white px-3 py-2 text-sm"
            >
              <option value="all">Semua kategori</option>
              {(["A", "B", "C", "D"] as const).map((code) => (
                <option key={code} value={code}>
                  Kategori {code}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-full bg-soft px-4 py-2 text-sm font-semibold hover:bg-soft-hover"
            >
              Cari
            </button>
          </Form>

          {evaluations.rows.length === 0 ? (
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
                  {evaluations.rows.map((ev) => {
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
                            <span className="inline-block rounded-lg bg-soft px-2 py-0.5 text-xs font-bold text-muted">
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

          {evaluations.pageCount > 1 && (
            <nav
              aria-label="Halaman rekap"
              className="mt-4 flex items-center justify-between gap-3 text-sm"
            >
              <PageLink
                label="Sebelumnya"
                href={adminHref(evaluations.filters, evaluations.page - 1)}
                disabled={evaluations.page <= 1}
              />
              <span className="tabular-nums text-muted">
                Halaman {evaluations.page} dari {evaluations.pageCount} (
                {evaluations.total} evaluasi)
              </span>
              <PageLink
                label="Berikutnya"
                href={adminHref(evaluations.filters, evaluations.page + 1)}
                disabled={evaluations.page >= evaluations.pageCount}
              />
            </nav>
          )}
        </section>
      ) : (
        <section className="rounded-3xl bg-white p-5">
          {resetLink && (
            <div role="status" className="mb-4 rounded-2xl bg-soft p-4 text-sm">
              <p className="font-semibold">
                Tautan sandi baru untuk{" "}
                {users.find((u) => u.id === resetLink.userId)?.name}
              </p>
              <p className="mt-1 text-muted">
                Kirim hanya ke pemilik akun. Berlaku 24 jam dan sekali pakai.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  readOnly
                  aria-label="Tautan atur ulang sandi"
                  value={resetLink.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border border-control bg-white px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard.writeText(resetLink.url).then(
                      () => setCopied(true),
                      () => alert("Salin tautan secara manual dari kolom di samping.")
                    )
                  }
                  className="rounded-full bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-deep"
                >
                  {copied ? "Tersalin" : "Salin"}
                </button>
              </div>
            </div>
          )}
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
                            ? "bg-ink text-white"
                            : "bg-soft text-brand"
                        }`}
                      >
                        {u.role === "admin" ? "Admin" : "Evaluator"}
                      </span>
                    </td>
                    <td className="space-y-1.5 px-3 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleResetLink(u)}
                        className="mr-1.5 rounded-full bg-soft px-3 py-1.5 text-xs font-semibold hover:bg-soft-hover disabled:opacity-50"
                      >
                        Atur ulang sandi
                      </button>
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

function PageLink({
  label,
  href,
  disabled,
}: {
  label: string;
  href: string;
  disabled: boolean;
}) {
  if (disabled) return <span className="px-4 py-2 text-muted opacity-50">{label}</span>;
  return (
    <Link
      href={href}
      scroll={false}
      className="rounded-full bg-soft px-4 py-2 font-semibold hover:bg-soft-hover"
    >
      {label}
    </Link>
  );
}
