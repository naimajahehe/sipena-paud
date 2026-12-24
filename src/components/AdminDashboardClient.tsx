"use client";

import {
  Building2,
  ChartNoAxesColumn,
  Download,
  FileCheck2,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { usePortal } from "@/components/PortalProvider";
import { DimensionBars, PageHeader, StatCard } from "@/components/ui";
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
import { TOTAL_INDICATORS } from "@/lib/instrument";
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

const CATEGORY_CODES = ["A", "B", "C", "D"] as const;
const CATEGORY_FILL = { A: "bg-q4", B: "bg-q3", C: "bg-q2", D: "bg-q1" };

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
  const { confirm, toast } = usePortal();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<{ userId: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleDeleteEvaluation(id: string) {
    const ok = await confirm({
      title: "Hapus evaluasi?",
      message: "Skor, catatan, dan riwayatnya akan hilang permanen.",
      confirmLabel: "Hapus",
      danger: true,
    });
    if (!ok) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/evaluations/${id}`, { method: "DELETE" });
      if (res.ok) {
        discardAutosave(evaluationQueueKey(id));
        toast("Evaluasi dihapus.");
        router.refresh();
      } else {
        const data = await res.json();
        toast(data?.error || "Gagal menghapus evaluasi.", "error");
      }
    } catch {
      toast("Koneksi terputus. Evaluasi belum dihapus.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleRole(u: AdminUserItem) {
    const nextRole = u.role === "admin" ? "evaluator" : "admin";
    const nextLabel = nextRole === "admin" ? "Admin" : "Evaluator";
    const ok = await confirm({
      title: `Jadikan ${nextLabel}?`,
      message:
        nextRole === "admin"
          ? `${u.name} (${u.email}) akan bisa melihat semua evaluasi dan mengelola akun.`
          : `${u.name} (${u.email}) hanya akan melihat evaluasinya sendiri.`,
      confirmLabel: `Jadikan ${nextLabel}`,
    });
    if (!ok) return;
    setBusyId(u.id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data?.error || "Gagal mengubah peran.", "error");
        return;
      }
      toast(`${u.name} sekarang ${nextLabel}.`);
      router.refresh();
    } catch {
      toast("Koneksi terputus. Peran belum diubah.", "error");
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
        toast(data?.error || "Gagal membuat tautan. Coba lagi.", "error");
        return;
      }
      setCopied(false);
      setResetLink({ userId: u.id, url: `${window.location.origin}${data.path}` });
    } catch {
      toast("Koneksi terputus. Coba lagi.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rekap Admin"
        description="Hasil evaluasi dari semua evaluator dan pengelolaan akun."
      >
        <a href="/api/admin/export" className="btn btn-primary">
          <Download aria-hidden="true" className="h-4 w-4" />
          Unduh rekap CSV
        </a>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={FileCheck2}
          tone="bg-q4-soft text-q4-ink"
          label="Evaluasi selesai"
          value={stats.completed}
          hint={`${stats.total - stats.completed} masih draf`}
        />
        <StatCard
          icon={Building2}
          tone="bg-plan-soft text-plan-ink"
          label="Satuan PAUD"
          value={stats.institutions}
          hint="Nama lembaga berbeda"
        />
        <StatCard
          icon={ChartNoAxesColumn}
          tone="bg-result-soft text-result-ink"
          label="Rata-rata capaian"
          value={stats.completed > 0 ? `${formatDecimalId(stats.average, 1)}%` : "–"}
          hint="Dari evaluasi selesai"
        />
        <StatCard
          icon={Users}
          tone="bg-act-soft text-act-ink"
          label="Akun"
          value={stats.accounts.total}
          hint={`${stats.accounts.admins} Admin, ${stats.accounts.total - stats.accounts.admins} Evaluator`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg">Kategori mutu</h2>
          <p className="text-sm text-muted">{stats.completed} evaluasi selesai</p>
          <div aria-hidden="true" className="mt-5 flex h-6 gap-0.5 overflow-hidden rounded bg-white">
            {stats.completed === 0 && <div className="flex-1 bg-soft" />}
            {CATEGORY_CODES.filter((code) => stats.categories[code] > 0).map((code) => (
              <div
                key={code}
                title={`Kategori ${code}: ${stats.categories[code]}`}
                className={CATEGORY_FILL[code]}
                style={{ flexGrow: stats.categories[code] }}
              />
            ))}
          </div>
          <ul className="mt-4 divide-y divide-line">
            {CATEGORY_CODES.map((code) => (
              <li key={code} className="flex items-center gap-3 py-2">
                <span aria-hidden="true" className={`h-3 w-3 rounded-sm ${CATEGORY_FILL[code]}`} />
                <span className="font-bold">Kategori {code}</span>
                <span className="text-sm text-muted">{QUALITY_CATEGORIES[code].rangeLabel}</span>
                <span className="font-number ml-auto">{stats.categories[code]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg">Rata-rata per dimensi</h2>
          <p className="mb-5 text-sm text-muted">Dari semua evaluasi selesai</p>
          <DimensionBars values={stats.dimensions} />
        </section>
      </div>

      <nav aria-label="Bagian Admin" className="flex w-fit max-w-full rounded-xl bg-soft p-1">
        {[
          { href: "/admin", label: `Semua evaluasi (${stats.total})`, active: !!evaluations },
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
            className={`grid min-h-10 place-items-center rounded-lg px-4 text-center text-sm font-bold ${
              tab.active ? "bg-white shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {evaluations ? (
        <section className="card p-5">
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
                className="field py-2.5 pl-10"
              />
            </div>
            <select
              name="status"
              aria-label="Filter status"
              defaultValue={evaluations.filters.status}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="field w-auto flex-1 py-2.5 sm:flex-none"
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
              className="field w-auto flex-1 py-2.5 sm:flex-none"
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
              className="btn btn-secondary"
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
              <table className="w-full min-w-3xl border-collapse text-left text-sm">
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
                          <div className="font-bold text-ink">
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
                              Kategori {cat.code}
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
                              className="btn btn-sm btn-primary"
                            >
                              Laporan
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === ev.id}
                              onClick={() => handleDeleteEvaluation(ev.id)}
                              className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                              title="Hapus evaluasi"
                              aria-label={`Hapus ${ev.namaProgram || "evaluasi tanpa nama"}`}
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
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
        <section className="card p-5">
          {resetLink && (
            <div role="status" className="mb-4 rounded-2xl bg-soft p-4 text-sm">
              <p className="font-bold">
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
                      () => toast("Salin tautan secara manual dari kolom di samping.", "error")
                    )
                  }
                  className="btn btn-primary"
                >
                  {copied ? "Tersalin" : "Salin"}
                </button>
              </div>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-3xl border-collapse text-left text-sm">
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
                            ? "bg-result-soft text-result-ink"
                            : "bg-act-soft text-act-ink"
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
                        className="btn btn-sm btn-secondary mr-1.5"
                      >
                        Atur ulang sandi
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleRole(u)}
                        className="btn btn-sm btn-secondary"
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
      className="btn btn-secondary"
    >
      {label}
    </Link>
  );
}
