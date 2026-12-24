import { ArrowRight } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import { BlocksIllustration } from "@/components/BrandArt";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
import { countAdmins } from "@/lib/admin";
import { APP_TIME_ZONE } from "@/lib/dates";
import { TOTAL_INDICATORS } from "@/lib/instrument";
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

  const latestCompleted = userEvaluations.find((e) => e.status === "completed");
  const latestDraft = userEvaluations.find((e) => e.status !== "completed");

  const profileSummary = latestCompleted
    ? computeEvaluationSummary(latestCompleted.scores, latestCompleted.evidenceNotes)
    : null;

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  });

  return (
    <div className="space-y-8">
      <section className="relative -mt-7 grid items-end gap-4 pt-8 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:bg-soft sm:grid-cols-[1.2fr_1fr] lg:-mt-10">
        <div className="sm:pb-12 sm:pt-4">
          <p className="text-sm font-semibold">{todayLabel}</p>
          <h1 className="mt-2 text-4xl leading-[1.08] sm:text-5xl">
            Selamat datang, {user.name}
          </h1>
          <div className="mt-6">
            <NewEvaluationButton label="Mulai evaluasi baru" variant="hero" />
          </div>
        </div>
        <BlocksIllustration className="mx-auto w-full max-w-[330px] sm:max-w-[440px]" />
      </section>

      {adminMissing && (
        <p className="rounded-3xl bg-sun-soft px-6 py-5 text-sun-ink">
          Aplikasi ini belum punya Admin.{" "}
          <Link href="/aktivasi-admin" className="font-semibold underline underline-offset-4">
            Aktifkan akun ini sebagai Admin
          </Link>{" "}
          bila Anda pengelolanya.
        </p>
      )}

      {latestDraft && (
        <Link
          href={`/evaluasi/${latestDraft.id}`}
          className="group block rounded-3xl bg-brand p-6 text-white transition hover:bg-brand-deep sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold">Lanjutkan draf terakhir</p>
              <h2 className="mt-1 text-3xl leading-tight">
                {latestDraft.namaProgram || "Evaluasi tanpa nama program"}
              </h2>
              {latestDraft.satuanPaud && <p className="mt-1">{latestDraft.satuanPaud}</p>}
            </div>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-brand transition group-hover:translate-x-1">
              <ArrowRight aria-hidden="true" className="h-6 w-6" />
            </span>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-sun"
                style={{ width: `${(latestDraft.answeredCount / TOTAL_INDICATORS) * 100}%` }}
              />
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {latestDraft.answeredCount} dari {TOTAL_INDICATORS}
            </span>
          </div>
        </Link>
      )}

      {latestCompleted && profileSummary ? (
        <section className="grid overflow-hidden rounded-3xl bg-white lg:grid-cols-[1fr_1.6fr]">
          <div className={`p-6 sm:p-8 ${profileSummary.category.badgeClass}`}>
            <h2 className="text-xl">Hasil terbaru</h2>
            <div className="font-display mt-4 text-8xl leading-none">
              {profileSummary.category.code}
            </div>
            <p className="mt-3 text-lg font-bold">{profileSummary.category.shortLabel}</p>
            <p className="tabular-nums">
              {formatDecimalId(profileSummary.percentage, 1)}%, {profileSummary.totalScore}{" "}
              dari {profileSummary.maxScore} poin
            </p>
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-xl font-bold">
              {latestCompleted.namaProgram || "Tanpa nama program"}
            </p>
            <p className="text-muted">{latestCompleted.satuanPaud}</p>
            <div className="mt-6 space-y-4">
              {profileSummary.dimensions.map((dim) => (
                <div key={dim.id}>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>{dim.shortName}</span>
                    <span className="tabular-nums">{formatDecimalId(dim.percentage, 1)}%</span>
                  </div>
                  <div className="mt-1.5 h-4 overflow-hidden rounded-full bg-soft">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${dim.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <Link
              href={`/evaluasi/${latestCompleted.id}/laporan`}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Buka laporan
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-white p-6 sm:p-8">
          <h2 className="text-2xl">Belum ada evaluasi yang selesai</h2>
          <p className="mt-2 max-w-xl text-muted">
            Setelah {TOTAL_INDICATORS} indikator dinilai, kategori mutu dan capaian
            tiap dimensi tampil di sini.
          </p>
        </section>
      )}

      {userEvaluations.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-2xl">Evaluasi terakhir</h2>
            <Link href="/riwayat" className="text-sm font-semibold text-focus underline underline-offset-4">
              Lihat semua ({userEvaluations.length})
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line rounded-3xl bg-white px-5 sm:px-7">
            {userEvaluations.slice(0, 5).map((ev) => {
              const done = ev.status === "completed";
              return (
                <li key={ev.id}>
                  <Link
                    href={done ? `/evaluasi/${ev.id}/laporan` : `/evaluasi/${ev.id}`}
                    className="flex items-center gap-4 py-4 hover:text-focus"
                  >
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                        done
                          ? `font-display text-xl ${computeEvaluationSummary(ev.scores).category.badgeClass}`
                          : "bg-soft text-sm font-bold text-muted"
                      }`}
                    >
                      {done ? ev.categoryCode : "Draf"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {ev.namaProgram || "Tanpa nama program"}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {ev.satuanPaud || "Satuan PAUD belum diisi"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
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
