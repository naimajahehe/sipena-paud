import {
  ArrowRight,
  BookOpen,
  ChartNoAxesColumn,
  CircleCheckBig,
  Files,
  FlaskConical,
  PencilLine,
  ShieldCheck,
} from "lucide-react";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import { RecentChart } from "@/components/RecentChart";
import { DimensionBars, ResultBadge } from "@/components/ui";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { countAdmins } from "@/lib/admin";
import { APP_TIME_ZONE } from "@/lib/dates";
import { DIMENSIONS, TOTAL_INDICATORS } from "@/lib/instrument";
import { requireUser } from "@/lib/session";
import {
  computeEvaluationSummary,
  formatDecimalId,
  getQualityCategory,
} from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function BerandaPage() {
  const user = await requireUser();
  const db = getDb();

  const userEvaluations = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.userId, user.id))
    .orderBy(desc(evaluations.updatedAt));

  const adminMissing = (await countAdmins(db)) === 0;

  const completed = userEvaluations.filter((e) => e.status === "completed");
  const drafts = userEvaluations.filter((e) => e.status !== "completed");
  const latestDraft = drafts.at(0);
  const average = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
  const averagePercentage = average(completed.map((e) => e.percentage));
  const avgCategory =
    completed.length > 0 ? getQualityCategory(averagePercentage) : null;
  const summaries = completed.map((e) => computeEvaluationSummary(e.scores));
  const dimensionAverages = DIMENSIONS.map((dim) =>
    average(summaries.map((summary) => summary.dimensions[dim.index].percentage))
  );
  const weakest =
    DIMENSIONS[dimensionAverages.indexOf(Math.min(...dimensionAverages))];
  const strongest =
    DIMENSIONS[dimensionAverages.indexOf(Math.max(...dimensionAverages))];
  const chartItems = completed
    .toSorted((a, b) => a.tanggalEvaluasi.localeCompare(b.tanggalEvaluasi))
    .slice(-8);

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });

  return (
    <div className="space-y-7">
      {/* Editorial Warm Greeting & Quality Gauge */}
      <section className="editorial-grain overflow-hidden rounded-3xl border border-[#e5dac0] bg-cream-deep p-6 sm:p-8">
        <div className="relative z-10 grid items-center gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-butter-ink">
              {todayLabel}
            </p>
            <h1 className="font-editorial mt-1.5 text-3xl font-bold leading-tight text-forest sm:text-4xl">
              Halo, {user.name}
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#4f4732]">
              {latestDraft
                ? `${latestDraft.namaProgram || "Evaluasi tanpa nama program"} belum selesai (${latestDraft.answeredCount} dari ${TOTAL_INDICATORS} indikator sudah dinilai). Lanjutkan pengamatan atau mulai evaluasi baru.`
                : completed.length > 0
                  ? `Seluruh ${completed.length} evaluasi Anda telah selesai. Anda dapat meninjau laporan cetak PDF atau memulai penilaian sesi baru.`
                  : `Mulai evaluasi pembelajaran PAUD pertama Anda dengan ${TOTAL_INDICATORS} indikator dalam 4 dimensi.`}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {latestDraft && (
                <Link
                  href={`/evaluasi/${latestDraft.id}`}
                  className="btn bg-forest text-white hover:bg-forest-deep"
                >
                  Lanjutkan mengisi
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              )}
              <NewEvaluationButton
                label="Mulai evaluasi baru"
                className={
                  latestDraft
                    ? "btn border border-[#d8c89e] bg-white/90 text-ink hover:bg-white"
                    : "btn bg-forest text-white hover:bg-forest-deep"
                }
              />
            </div>
          </div>

          {/* Right Quality Summary Card */}
          <div className="rounded-2xl border border-[#e4d7b7] bg-white/95 p-5 shadow-xs">
            {completed.length > 0 && avgCategory ? (
              <div className="flex items-center gap-4">
                <div
                  className="gauge-ring grid h-22 w-22 shrink-0 place-items-center rounded-full"
                  style={
                    {
                      "--angle": `${Math.min(360, averagePercentage * 3.6)}deg`,
                      "--gauge-color": "var(--color-forest)",
                    } as React.CSSProperties
                  }
                >
                  <div className="grid h-17 w-17 place-content-center rounded-full bg-white text-center leading-tight">
                    <span className="font-number text-lg text-forest">
                      {formatDecimalId(averagePercentage, 1)}%
                    </span>
                    <span className="text-[11px] font-bold text-muted">
                      Kat. {avgCategory.code}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Rata-rata Mutu Akun
                  </div>
                  <div className="mt-0.5 text-base font-extrabold text-forest">
                    {avgCategory.shortLabel}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Dari {completed.length} evaluasi selesai · Terkuat:{" "}
                    <strong className="text-ink">{strongest.shortName}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-terracotta">
                  Siap Mengamati
                </div>
                <div className="mt-1 text-base font-extrabold text-forest">
                  {TOTAL_INDICATORS} Indikator · 4 Dimensi PAUD
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Selesaikan satu evaluasi penuh untuk menampilkan grafik
                  capaian, persentase per dimensi, dan Kategori Mutu A–D di sini.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {adminMissing && (
        <div className="rounded-2xl border border-butter-line bg-butter px-5 py-4 text-sm text-butter-ink">
          Aplikasi ini belum punya Admin.{" "}
          <Link
            href="/aktivasi-admin"
            className="font-extrabold underline underline-offset-4"
          >
            Aktifkan akun ini sebagai Admin
          </Link>{" "}
          bila Anda pengelolanya.
        </div>
      )}

      {/* 4 Editorial Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-line bg-cream-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-muted">
            <span>Semua evaluasi</span>
            <Files aria-hidden="true" className="h-4 w-4 text-act" />
          </div>
          <div className="font-number mt-2 text-3xl text-forest">
            {userEvaluations.length}
          </div>
          <div className="mt-0.5 text-xs text-muted">Tersimpan di akun Anda</div>
        </div>

        <div className="rounded-2xl border border-cream-line bg-cream-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-muted">
            <span>Selesai</span>
            <CircleCheckBig aria-hidden="true" className="h-4 w-4 text-q4" />
          </div>
          <div className="font-number mt-2 text-3xl text-forest">
            {completed.length}
          </div>
          <div className="mt-0.5 text-xs text-muted">Laporan siap cetak PDF</div>
        </div>

        <div className="rounded-2xl border border-cream-line bg-cream-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-muted">
            <span>Draf</span>
            <PencilLine aria-hidden="true" className="h-4 w-4 text-plan" />
          </div>
          <div className="font-number mt-2 text-3xl text-forest">
            {drafts.length}
          </div>
          <div className="mt-0.5 text-xs text-muted">Bisa dilanjutkan kapan saja</div>
        </div>

        <div className="rounded-2xl border border-cream-line bg-cream-soft p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-muted">
            <span>Rata-rata capaian</span>
            <ChartNoAxesColumn
              aria-hidden="true"
              className="h-4 w-4 text-result"
            />
          </div>
          <div className="font-number mt-2 text-3xl text-forest">
            {completed.length > 0
              ? `${formatDecimalId(averagePercentage, 1)}%`
              : "–"}
          </div>
          <div className="mt-0.5 text-xs text-muted">Dari evaluasi selesai</div>
        </div>
      </div>

      {/* Analytics Row */}
      {completed.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="rounded-3xl border border-cream-line bg-white p-6">
            <h2 className="font-editorial text-xl font-bold text-forest">
              Capaian evaluasi selesai
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {chartItems.length < completed.length
                ? `${chartItems.length} evaluasi terbaru menurut tanggal`
                : "Menurut tanggal evaluasi"}
            </p>
            <RecentChart items={chartItems} />
          </section>

          <section className="rounded-3xl border border-cream-line bg-white p-6">
            <h2 className="font-editorial text-xl font-bold text-forest">
              Rata-rata per dimensi
            </h2>
            <p className="mb-5 mt-0.5 text-xs text-muted">
              Perlu perhatian utama:{" "}
              <strong className="text-terracotta">{weakest.shortName}</strong>
            </p>
            <DimensionBars values={dimensionAverages} />
          </section>
        </div>
      ) : (
        <section className="rounded-3xl border border-dashed border-cream-line bg-cream-soft p-6 sm:p-8">
          <h2 className="font-editorial text-xl font-bold text-forest">
            Belum ada evaluasi yang selesai
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
            Setelah seluruh {TOTAL_INDICATORS} indikator dinilai dan evaluasi
            diselesaikan, grafik perkembangan capaian serta rata-rata 4 dimensi
            akan tampil otomatis di sini.
          </p>
        </section>
      )}

      {/* Recent Activity + Quick Links */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        <section className="rounded-3xl border border-cream-line bg-white p-6">
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2 className="font-editorial text-xl font-bold text-forest">
              Terakhir diubah
            </h2>
            <Link
              href="/riwayat"
              className="text-xs font-extrabold text-forest hover:underline"
            >
              Lihat semua →
            </Link>
          </div>

          {userEvaluations.length > 0 ? (
            <ul className="divide-y divide-[#efeae0]">
              {userEvaluations.slice(0, 5).map((ev) => (
                <li key={ev.id}>
                  <Link
                    href={
                      ev.status === "completed"
                        ? `/evaluasi/${ev.id}/laporan`
                        : `/evaluasi/${ev.id}`
                    }
                    className="flex items-center gap-4 rounded-xl px-2 py-3 transition hover:bg-cream-soft"
                  >
                    <ResultBadge item={ev} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-ink">
                        {ev.namaProgram || "Tanpa nama program"}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {ev.satuanPaud || "Satuan PAUD belum diisi"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-forest">
                      {ev.status === "completed"
                        ? `${formatDecimalId(ev.percentage, 1)}%`
                        : `${ev.answeredCount}/${TOTAL_INDICATORS}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-sm text-muted">
              Belum ada catatan evaluasi di akun Anda.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-cream-line bg-cream-soft p-6">
          <h2 className="font-editorial text-xl font-bold text-forest">
            Akses cepat
          </h2>
          <div className="mt-4 divide-y divide-[#e8e1d2]">
            <Link
              href="/uji-instrumen"
              className="flex items-center gap-3.5 py-3.5 transition hover:opacity-80"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-plan-soft text-plan-ink">
                <FlaskConical aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold text-ink">
                  Uji instrumen
                </span>
                <span className="block text-xs text-muted">
                  Aiken&apos;s V (Holm) &amp; Cohen&apos;s Kappa
                </span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted" />
            </Link>

            <Link
              href="/panduan"
              className="flex items-center gap-3.5 py-3.5 transition hover:opacity-80"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-result-soft text-result-ink">
                <BookOpen aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold text-ink">
                  Panduan penilaian
                </span>
                <span className="block text-xs text-muted">
                  Rubrik 1–4 &amp; kategori mutu A–D
                </span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted" />
            </Link>

            {user.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-3.5 py-3.5 transition hover:opacity-80"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-butter text-butter-ink">
                  <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-ink">
                    Rekap Admin
                  </span>
                  <span className="block text-xs text-muted">
                    Seluruh satuan PAUD, CSV &amp; akun
                  </span>
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted" />
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
