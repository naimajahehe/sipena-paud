import {
  ArrowRight,
  ChartNoAxesColumn,
  CircleCheckBig,
  Files,
  PencilLine,
} from "lucide-react";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import { PlaygroundIllustration } from "@/components/BrandArt";
import { RecentChart } from "@/components/RecentChart";
import { DimensionBars, ResultBadge, StatCard } from "@/components/ui";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { countAdmins } from "@/lib/admin";
import { APP_TIME_ZONE } from "@/lib/dates";
import { DIMENSIONS, TOTAL_INDICATORS } from "@/lib/instrument";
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
  const weakest = DIMENSIONS[dimensionAverages.indexOf(Math.min(...dimensionAverages))];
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
    <div className="space-y-5 sm:space-y-6">
      <section className="grid items-end overflow-hidden rounded-2xl bg-sky sm:grid-cols-[1.25fr_1fr]">
        <div className="p-6 sm:self-center sm:p-8">
          <p className="text-sm font-bold">{todayLabel}</p>
          <h1 className="mt-1 text-3xl leading-tight sm:text-4xl">Halo, {user.name}</h1>
          <p className="mt-2 max-w-sm">
            {latestDraft
              ? `Ada ${drafts.length} draf yang belum selesai.`
              : completed.length > 0
                ? "Semua evaluasi Anda sudah selesai."
                : "Mulai dengan menilai satu kegiatan pembelajaran."}
          </p>
          <NewEvaluationButton label="Mulai evaluasi baru" className="btn btn-primary mt-5" />
        </div>
        <PlaygroundIllustration className="hidden w-full max-w-md justify-self-end sm:block" />
      </section>

      {adminMissing && (
        <p className="rounded-2xl bg-sun-soft px-5 py-4 text-sun-ink">
          Aplikasi ini belum punya Admin.{" "}
          <Link href="/aktivasi-admin" className="font-bold underline underline-offset-4">
            Aktifkan akun ini sebagai Admin
          </Link>{" "}
          bila Anda pengelolanya.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={Files}
          tone="bg-act-soft text-act-ink"
          label="Semua evaluasi"
          value={userEvaluations.length}
          hint="Di akun Anda"
        />
        <StatCard
          icon={CircleCheckBig}
          tone="bg-q4-soft text-q4-ink"
          label="Selesai"
          value={completed.length}
          hint="Laporan siap cetak"
        />
        <StatCard
          icon={PencilLine}
          tone="bg-sun-soft text-sun-ink"
          label="Draf"
          value={drafts.length}
          hint="Bisa dilanjutkan"
        />
        <StatCard
          icon={ChartNoAxesColumn}
          tone="bg-result-soft text-result-ink"
          label="Rata-rata capaian"
          value={completed.length > 0 ? `${formatDecimalId(averagePercentage, 1)}%` : "–"}
          hint="Dari evaluasi selesai"
        />
      </div>

      {latestDraft && (
        <Link
          href={`/evaluasi/${latestDraft.id}`}
          className="card group flex flex-wrap items-center gap-x-5 gap-y-3 p-5 transition hover:border-brand"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sun-soft text-sun-ink">
            <PencilLine aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg leading-tight">
              Lanjutkan: {latestDraft.namaProgram || "Evaluasi tanpa nama program"}
            </h2>
            <p className="text-sm text-muted">
              {latestDraft.answeredCount} dari {TOTAL_INDICATORS} indikator dinilai
            </p>
          </div>
          <div className="order-last h-2.5 w-full overflow-hidden rounded-full bg-soft sm:order-none sm:w-52">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${(latestDraft.answeredCount / TOTAL_INDICATORS) * 100}%` }}
            />
          </div>
          <ArrowRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-brand transition group-hover:translate-x-1"
          />
        </Link>
      )}

      {completed.length > 0 ? (
        <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg">Capaian evaluasi selesai</h2>
            <p className="text-sm text-muted">
              {chartItems.length < completed.length
                ? `${chartItems.length} evaluasi terbaru menurut tanggal`
                : "Menurut tanggal evaluasi"}
            </p>
            <RecentChart items={chartItems} />
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg">Rata-rata per dimensi</h2>
            <p className="mb-5 text-sm text-muted">Terendah: {weakest.shortName}</p>
            <DimensionBars values={dimensionAverages} />
          </section>
        </div>
      ) : (
        <section className="card p-6">
          <h2 className="text-lg">Belum ada evaluasi yang selesai</h2>
          <p className="mt-1 max-w-xl text-muted">
            Setelah {TOTAL_INDICATORS} indikator dinilai, kategori mutu dan capaian
            tiap dimensi tampil di sini.
          </p>
        </section>
      )}

      {userEvaluations.length > 0 && (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
            <h2 className="text-lg">Terakhir diubah</h2>
            <Link href="/riwayat" className="text-sm font-bold text-brand hover:underline">
              Lihat semua
            </Link>
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {userEvaluations.slice(0, 5).map((ev) => (
              <li key={ev.id}>
                <Link
                  href={
                    ev.status === "completed" ? `/evaluasi/${ev.id}/laporan` : `/evaluasi/${ev.id}`
                  }
                  className="flex items-center gap-4 px-5 py-3 hover:bg-mist sm:px-6"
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
                  <span className="shrink-0 text-sm font-bold tabular-nums">
                    {ev.status === "completed"
                      ? `${formatDecimalId(ev.percentage, 1)}%`
                      : `${ev.answeredCount}/${TOTAL_INDICATORS}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
