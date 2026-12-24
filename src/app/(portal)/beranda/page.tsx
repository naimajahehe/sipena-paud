import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import { GrassEdge, PlaygroundIllustration } from "@/components/BrandArt";
import { RecentChart } from "@/components/RecentChart";
import { DIMENSION_THEME, SCORE_THEME } from "@/components/theme";
import { DimensionRings, ResultBadge } from "@/components/ui";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { countAdmins } from "@/lib/admin";
import { APP_TIME_ZONE } from "@/lib/dates";
import { ALL_INDICATORS, DIMENSIONS, TOTAL_INDICATORS } from "@/lib/instrument";
import { requireUser } from "@/lib/session";
import { computeEvaluationSummary, formatDecimalId } from "@/lib/stats";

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
  const summaries = completed.map((e) => computeEvaluationSummary(e.scores));
  const dimensionAverages = DIMENSIONS.map((dim) =>
    average(summaries.map((summary) => summary.dimensions[dim.index].percentage))
  );
  const byDate = completed.toSorted((a, b) => a.tanggalEvaluasi.localeCompare(b.tanggalEvaluasi));
  const chartItems = byDate.slice(-8);
  const [previous, latest] = byDate.slice(-2);
  // Dihitung dari angka yang tampil supaya selisihnya cocok saat dicek pembaca.
  const change = latest
    ? (Math.round(latest.percentage * 10) - Math.round(previous.percentage * 10)) / 10
    : 0;
  const weakIndicators = ALL_INDICATORS.map((ind, idx) => ({
    ...ind,
    dimension: DIMENSIONS.findIndex((dim) => dim.indicators.some(({ code }) => code === ind.code)),
    order: idx,
    mean: average(completed.map((e) => e.scores[ind.code] ?? 0)),
  }))
    .filter(({ mean }) => mean < 3)
    .sort((a, b) => a.mean - b.mean || a.order - b.order)
    .slice(0, 4);

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });

  return (
    <div className="isolate space-y-10">
      <div>
        {/* Langit melebar sampai tepi layar; clip-path menahannya di tinggi bagian ini. */}
        <section className="-mt-6 bg-sky shadow-[0_0_0_100vmax_var(--color-sky)] [clip-path:inset(0_-100vmax)] lg:-mt-8">
          <div className="grid items-end sm:grid-cols-[1fr_minmax(0,27rem)]">
            <div className="relative z-10 pb-2 pt-8 sm:pb-20 sm:pt-12">
              <p className="text-sm font-bold">{todayLabel}</p>
              <h1 className="mt-1 text-3xl leading-tight sm:text-[2.75rem]">Halo, {user.name}</h1>
              {latestDraft ? (
                <div className="mt-4 max-w-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="min-w-0 truncate font-bold">
                      {latestDraft.namaProgram || "Evaluasi tanpa nama program"}
                    </p>
                    <p className="shrink-0 text-sm tabular-nums">
                      {latestDraft.answeredCount} dari {TOTAL_INDICATORS} dinilai
                    </p>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${(latestDraft.answeredCount / TOTAL_INDICATORS) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-3 max-w-sm text-lg">
                  {completed.length > 0
                    ? "Semua evaluasi Anda sudah selesai."
                    : "Mulai dengan menilai satu kegiatan pembelajaran."}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
                {latestDraft && (
                  <Link href={`/evaluasi/${latestDraft.id}`} className="btn btn-primary min-h-12 px-6 text-base">
                    Lanjutkan mengisi
                    <ArrowRight aria-hidden="true" className="h-5 w-5" />
                  </Link>
                )}
                <NewEvaluationButton
                  label="Mulai evaluasi baru"
                  className={
                    latestDraft
                      ? "inline-flex min-h-11 items-center gap-2 font-bold hover:underline"
                      : "btn btn-primary min-h-12 px-6 text-base"
                  }
                />
              </div>
            </div>
            <PlaygroundIllustration wide className="w-56 justify-self-end sm:w-full sm:pt-6" />
          </div>
        </section>
        <GrassEdge />
      </div>

      {adminMissing && (
        <p className="rounded-2xl bg-sun-soft px-5 py-4 text-sun-ink">
          Aplikasi ini belum punya Admin.{" "}
          <Link href="/aktivasi-admin" className="font-bold underline underline-offset-4">
            Aktifkan akun ini sebagai Admin
          </Link>{" "}
          bila Anda pengelolanya.
        </p>
      )}

      {completed.length > 0 ? (
        <>
          <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.7fr]">
            <section>
              <h2 className="text-xl">Rata-rata capaian</h2>
              <p className="font-number mt-1 text-6xl leading-tight">
                {formatDecimalId(averagePercentage, 1)}%
              </p>
              <p className="text-muted">
                {completed.length} evaluasi selesai, {drafts.length} draf
              </p>
              {latest && (
                <p className="mt-3 flex items-start gap-2 font-bold">
                  {change < 0 ? (
                    <TrendingDown aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-q1" />
                  ) : (
                    <TrendingUp aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-q4" />
                  )}
                  {change === 0
                    ? "Evaluasi terakhir sama dengan sebelumnya"
                    : `Evaluasi terakhir ${change > 0 ? "naik" : "turun"} ${formatDecimalId(Math.abs(change), 1)} poin persen`}
                </p>
              )}
            </section>
            <section aria-label="Rata-rata per dimensi">
              <DimensionRings values={dimensionAverages} />
            </section>
          </div>

          <div className="section grid gap-x-14 gap-y-10 lg:grid-cols-[1.35fr_1fr]">
            <section>
              <h2 className="text-xl">Capaian tiap evaluasi</h2>
              <p className="text-sm text-muted">
                {chartItems.length < completed.length
                  ? `${chartItems.length} evaluasi terbaru, dengan batas kategori A sampai D`
                  : "Menurut tanggal, dengan batas kategori A sampai D"}
              </p>
              <RecentChart items={chartItems} />
            </section>
            <section>
              <h2 className="text-xl">Perlu diperbaiki</h2>
              <p className="text-sm text-muted">
                {weakIndicators.length > 0
                  ? "Indikator dengan rata-rata skor terendah"
                  : "Semua indikator rata-rata mendapat skor 3 atau lebih."}
              </p>
              <ul className="mt-3 divide-y divide-line">
                {weakIndicators.map((ind) => (
                  <li key={ind.code} className="flex items-center gap-4 py-3">
                    <span
                      className={`font-number grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                        SCORE_THEME[Math.max(1, Math.floor(ind.mean))].soft
                      }`}
                    >
                      {formatDecimalId(ind.mean, 1)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold leading-snug">{ind.aspect}</span>
                      <span className={`text-sm font-semibold ${DIMENSION_THEME[ind.dimension].text}`}>
                        {ind.code}, {DIMENSIONS[ind.dimension].shortName}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : (
        <section>
          <h2 className="text-xl">Belum ada evaluasi yang selesai</h2>
          <p className="mt-1 max-w-xl text-muted">
            Setelah {TOTAL_INDICATORS} indikator dinilai, kategori mutu dan capaian tiap dimensi
            tampil di sini.
          </p>
        </section>
      )}

      {userEvaluations.length > 0 && (
        <section className="section">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="text-xl">Terakhir diubah</h2>
            <Link href="/riwayat" className="font-bold text-brand hover:underline">
              Lihat semua
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {userEvaluations.slice(0, 5).map((ev) => {
              const done = ev.status === "completed";
              return (
                <li key={ev.id}>
                  <Link
                    href={done ? `/evaluasi/${ev.id}/laporan` : `/evaluasi/${ev.id}`}
                    className="flex items-center gap-4 py-3.5 hover:bg-mist"
                  >
                    <ResultBadge item={ev} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {ev.namaProgram || "Tanpa nama program"}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {ev.satuanPaud || "Satuan PAUD belum diisi"}
                      </span>
                    </span>
                    <span className="hidden h-2 w-44 overflow-hidden rounded-full bg-soft sm:block">
                      <span
                        className={`block h-full rounded-full ${done ? "bg-brand" : "bg-sun"}`}
                        style={{
                          width: `${done ? ev.percentage : (ev.answeredCount / TOTAL_INDICATORS) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">
                      {done
                        ? `${formatDecimalId(ev.percentage, 1)}%`
                        : `${ev.answeredCount}/${TOTAL_INDICATORS}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
