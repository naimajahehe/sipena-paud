import {
  ArrowRight,
  BookOpen,
  Calendar,
  FlaskConical,
  History,
  ShieldCheck,
} from "lucide-react";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { NewEvaluationButton } from "@/components/NewEvaluationButton";
import { SipenaHeroIllustration } from "@/components/SipenaLogo";
import { getDb } from "@/db";
import { evaluations } from "@/db/schema";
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

  const latestCompleted = userEvaluations.find((e) => e.status === "completed");
  const latestDraft = userEvaluations.find((e) => e.status !== "completed");
  const completedCount = userEvaluations.filter((e) => e.status === "completed").length;

  const profileSummary = latestCompleted
    ? computeEvaluationSummary(latestCompleted.scores, latestCompleted.evidenceNotes)
    : null;

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#1e3b32]">
            Beranda
          </h1>
          <p className="text-sm text-[#586b62]">
            Selamat datang, <strong>{user.name}</strong>
            {user.institution ? ` · ${user.institution}` : ""}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-[#e2e4d9] bg-white px-3.5 py-2 text-xs font-medium text-[#586b62]">
          <Calendar className="h-4 w-4 text-[#15503d]" />
          <span>{todayLabel}</span>
        </div>
      </div>

      {/* Hero Cover */}
      <section className="sipena-grain relative overflow-hidden rounded-3xl bg-[#fae8bc] p-6 sm:p-8 lg:p-10">
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#5f5024]">
            <BookOpen className="h-4 w-4" />
            <span>Evaluasi Pembelajaran PAUD</span>
          </div>
          <h2 className="font-editorial mt-3 text-4xl font-bold leading-[1.02] tracking-tight text-[#1c412f] sm:text-5xl">
            Pembelajaran{" "}
            <em className="text-[#a84021] not-italic">Mendalam</em> PAUD
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#46482e]">
            Amati kegiatan pembelajaran dan nilai mutu program satuan PAUD
            melalui <strong>38 indikator tervalidasi</strong> dalam 4 dimensi
            (Perencanaan, Pelaksanaan, Dukungan, dan Hasil).
          </p>
          <div className="mt-5">
            <NewEvaluationButton label="Mulai evaluasi baru" variant="hero" />
          </div>
        </div>
        <SipenaHeroIllustration className="pointer-events-none mt-4 ml-auto w-full max-w-[360px] md:absolute md:right-0 md:bottom-0 md:mt-0 md:w-[52%] md:max-w-[500px]" />
      </section>

      {/* Continue Draft Banner */}
      {latestDraft && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dfeadf] bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#586b62]">
              Draf tersimpan · {latestDraft.answeredCount} dari {TOTAL_INDICATORS}{" "}
              indikator terisi
            </div>
            <h3 className="mt-0.5 truncate text-lg font-bold text-[#1e3b32]">
              {latestDraft.namaProgram || "Evaluasi Tanpa Nama Program"}
              {latestDraft.satuanPaud ? ` · ${latestDraft.satuanPaud}` : ""}
            </h3>
          </div>
          <Link
            href={`/evaluasi/${latestDraft.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0e3d2f]"
          >
            <span>Lanjutkan Draf</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Main Dashboard Grid */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Quality Profile Card */}
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#1e3b32]">
              Profil mutu terbaru
            </h2>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                latestCompleted
                  ? "bg-[#e3f2e9] text-[#15503d]"
                  : "bg-[#fae8bc] text-[#724817]"
              }`}
            >
              {latestCompleted ? "Hasil Evaluasi" : "Belum Ada Selesai"}
            </span>
          </div>

          {latestCompleted && profileSummary ? (
            <>
              <div className="my-5 flex items-center gap-4">
                <div
                  className="gauge-ring grid h-24 w-24 shrink-0 place-items-center rounded-full"
                  style={
                    {
                      "--angle": `${Math.min(360, profileSummary.percentage * 3.6)}deg`,
                    } as React.CSSProperties
                  }
                >
                  <div className="grid h-[78px] w-[78px] place-content-center rounded-full bg-white text-center leading-tight">
                    <strong className="text-xl font-extrabold tracking-tight text-[#1e3b32]">
                      {formatDecimalId(profileSummary.percentage, 1)}%
                    </strong>
                    <span className="text-[11px] font-semibold text-[#586b62]">
                      Kat. {profileSummary.category.code}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold text-[#1e3b32]">
                    {profileSummary.category.shortLabel}
                  </div>
                  <p className="truncate text-sm text-[#4a6056]">
                    {latestCompleted.namaProgram || "Tanpa nama program"}
                  </p>
                  <p className="truncate text-xs text-[#586b62]">
                    {latestCompleted.satuanPaud || "Tanpa satuan PAUD"} ·{" "}
                    {profileSummary.totalScore} / {profileSummary.maxScore} poin
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {profileSummary.dimensions.map((dim) => (
                  <div
                    key={dim.id}
                    className="grid grid-cols-[120px_1fr_54px] items-center gap-3 text-xs sm:grid-cols-[140px_1fr_58px] sm:text-sm"
                  >
                    <span className="truncate font-medium text-[#364d43]">
                      {dim.shortName}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#edf1ed]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${dim.percentage}%`,
                          backgroundColor: dim.color,
                        }}
                      />
                    </div>
                    <b className="text-right tabular-nums text-[#1e3b32]">
                      {formatDecimalId(dim.percentage, 1)}%
                    </b>
                  </div>
                ))}
              </div>

              <Link
                href={`/evaluasi/${latestCompleted.id}/laporan`}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#15503d] hover:underline"
              >
                <span>Buka laporan lengkap</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-[#d4ded4] bg-[#fafcf9] p-6 text-center">
              <p className="text-sm font-semibold text-[#1e3b32]">
                Belum ada evaluasi yang diselesaikan
              </p>
              <p className="mt-1 text-xs text-[#586b62]">
                Mulai evaluasi pertama Anda dan lengkapi 38 indikator untuk
                melihat profil mutu per dimensi serta status Kategori A–D.
              </p>
              <div className="mt-4">
                <NewEvaluationButton label="Buat evaluasi pertama" />
              </div>
            </div>
          )}
        </section>

        {/* Quick Access Card */}
        <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
          <h2 className="mb-3 text-xl font-bold text-[#1e3b32]">Akses cepat</h2>
          <div className="divide-y divide-[#e2e4d9]">
            <Link
              href="/riwayat"
              className="flex items-center gap-3.5 py-4 transition hover:bg-[#f7f9f3]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#e2efe4] text-[#15503d]">
                <History className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[#1e3b32]">
                  Riwayat evaluasi saya
                </span>
                <span className="block text-xs text-[#586b62]">
                  {userEvaluations.length} tersimpan ({completedCount} selesai)
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#586b62]" />
            </Link>

            <Link
              href="/uji-instrumen"
              className="flex items-center gap-3.5 py-4 transition hover:bg-[#f7f9f3]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fce4ce] text-[#a34124]">
                <FlaskConical className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[#1e3b32]">
                  Uji instrumen (38 indikator)
                </span>
                <span className="block text-xs text-[#586b62]">
                  Validitas isi Aiken&apos;s V &amp; Cohen&apos;s Kappa
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#586b62]" />
            </Link>

            <Link
              href="/panduan"
              className="flex items-center gap-3.5 py-4 transition hover:bg-[#f7f9f3]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eae5f6] text-[#65548e]">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[#1e3b32]">
                  Panduan penilaian &amp; rubrik
                </span>
                <span className="block text-xs text-[#586b62]">
                  Skala 1–4, persentase, dan Kategori A–D
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[#586b62]" />
            </Link>

            {user.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-3.5 py-4 transition hover:bg-[#f7f9f3]"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fae8bc] text-[#784812]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[#1e3b32]">
                    Dasbor Rekap Admin
                  </span>
                  <span className="block text-xs text-[#586b62]">
                    Rekap seluruh lembaga PAUD, ekspor CSV &amp; kelola akun
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#586b62]" />
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
