import { ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  BlocksIllustration,
  LogoMark,
} from "@/components/BrandArt";
import {
  DIMENSIONS,
  MAX_TOTAL_SCORE,
  TOTAL_INDICATORS,
  VALIDATION_INFO,
} from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";
import { QUALITY_CATEGORIES } from "@/lib/stats";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    title: "Amati dan beri skor",
    text: "Satu indikator per layar dengan skala 1–4 dan ruang untuk mencatat bukti. Draf tersimpan otomatis dan bisa dilanjutkan dari perangkat lain.",
  },
  {
    title: "Baca hasilnya",
    text: "Persentase per dimensi, kategori mutu A–D, dan indikator yang paling perlu diperbaiki dihitung untuk Anda.",
  },
  {
    title: "Cetak laporannya",
    text: "Laporan siap dicetak atau disimpan sebagai PDF, lengkap dengan kolom pengesahan kepala sekolah, guru, dan evaluator.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-soft">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-10 w-10" />
            <span className="font-display text-2xl">Tilik</span>
          </Link>
          {user ? (
            <Link
              href="/beranda"
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              Buka portal
            </Link>
          ) : (
            <Link
              href="/masuk"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold hover:bg-ground"
            >
              Masuk
            </Link>
          )}
        </header>

        <div className="mx-auto grid max-w-6xl items-end px-4 sm:px-6 lg:min-h-[560px] lg:grid-cols-[1fr_1.15fr]">
          <div className="relative z-10 pb-6 pt-8 lg:self-center lg:pb-24 lg:pt-0">
            <h1 className="text-[2.6rem] leading-[1.06] sm:text-6xl">
              Evaluasi pembelajaran PAUD secara objektif
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed">
              Nilai perencanaan, pelaksanaan, dukungan, dan hasil belajar anak
              usia dini dengan {TOTAL_INDICATORS} indikator yang telah ditelaah
              ahli dan praktisi PAUD.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={user ? "/beranda" : "/daftar"}
                className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 font-semibold text-white hover:bg-brand-deep"
              >
                {user ? "Masuk ke beranda" : "Mulai evaluasi"}
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </Link>
            </div>
          </div>
          <BlocksIllustration className="relative z-10 -mb-px w-full max-w-[680px] justify-self-center lg:justify-self-end" />
        </div>
      </section>

      <section className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <h2 className="max-w-2xl text-3xl leading-tight sm:text-4xl">
            Tiga langkah dari kelas ke laporan
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="font-number text-5xl">{i + 1}</span>
                <h3 className="mt-3 text-xl font-bold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-white/85">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="dimensi">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-6 lg:pt-20">
          <h2 id="dimensi" className="text-3xl leading-tight sm:text-4xl">
            Empat dimensi, {TOTAL_INDICATORS} indikator
          </h2>
          <p className="mt-3 max-w-2xl text-muted">
            Skor maksimal {MAX_TOTAL_SCORE}. Setiap dimensi punya tujuan dan
            sumber bukti sendiri.
          </p>
        </div>
        <ul className="mx-auto max-w-6xl px-4 sm:px-6">
          {DIMENSIONS.map((dim) => (
            <li
              key={dim.id}
              className="grid gap-x-8 gap-y-2 border-t border-line py-7 sm:grid-cols-[5rem_1fr] lg:grid-cols-[5rem_18rem_1fr]"
            >
              <span className="font-number text-5xl leading-none text-brand">
                {dim.indicators.length}
              </span>
              <div>
                <h3 className="text-xl font-bold">{dim.name}</h3>
                <p className="mt-1 text-sm text-muted">
                  Indikator {dim.indicators[0].code} sampai{" "}
                  {dim.indicators[dim.indicators.length - 1].code}
                </p>
              </div>
              <p className="leading-relaxed text-muted sm:col-start-2 lg:col-start-3">
                {dim.objective}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <h2 className="text-3xl leading-tight">
            Dinyatakan layak oleh dosen dan guru PAUD
          </h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {VALIDATION_INFO.map((val) => (
              <li key={val.name} className="py-5">
                <div className="text-lg font-bold">{val.name}</div>
                <div className="text-sm text-muted">
                  {val.role}, {val.institution}
                </div>
                <p className="mt-2 text-sm">{val.result}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Penilaian kedua validator bersifat kualitatif, bukan hasil uji
            Aiken&apos;s V.
          </p>
        </div>
        <div>
          <h2 className="text-3xl leading-tight">Hasil dibaca dalam empat kategori</h2>
          <ul className="mt-6 space-y-2">
            {Object.values(QUALITY_CATEGORIES).map((cat) => (
              <li
                key={cat.code}
                className="flex items-center gap-4 rounded-2xl bg-soft px-5 py-3.5"
              >
                <span className="font-display w-9 text-4xl leading-none text-brand">{cat.code}</span>
                <span className="font-semibold">{cat.shortLabel}</span>
                <span className="ml-auto shrink-0 text-sm tabular-nums">
                  {cat.rangeLabel}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-muted">
            Untuk penelitian, tersedia lembar uji instrumen Aiken&apos;s V dengan
            koreksi Holm dan Cohen&apos;s Kappa berbobot linear.
          </p>
        </div>
      </section>

      <footer className="border-t border-line bg-white py-8 text-center text-sm text-muted">
        Tilik, Sistem Evaluasi Pembelajaran PAUD
      </footer>
    </div>
  );
}
