import { ArrowRight, ClipboardCheck, FileText, PieChart } from "lucide-react";
import Link from "next/link";
import { LogoMark, PlaygroundIllustration } from "@/components/BrandArt";
import { DimensionIcon } from "@/components/ui";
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
    icon: ClipboardCheck,
    tone: "bg-plan-soft text-plan-ink",
    title: "Amati dan beri skor",
    text: "Satu indikator per layar, skala 1–4, dengan ruang untuk mencatat bukti. Draf tersimpan otomatis.",
  },
  {
    icon: PieChart,
    tone: "bg-act-soft text-act-ink",
    title: "Baca hasilnya",
    text: "Persentase per dimensi, kategori mutu A sampai D, dan indikator yang paling perlu diperbaiki.",
  },
  {
    icon: FileText,
    tone: "bg-result-soft text-result-ink",
    title: "Cetak laporannya",
    text: "Laporan siap cetak atau PDF, lengkap dengan kolom pengesahan kepala sekolah, guru, dan evaluator.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="isolate bg-white">
      <header className="sticky top-0 z-20 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-8 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-9 w-9" />
            <span className="text-2xl font-extrabold">Tilik</span>
          </Link>
          <nav aria-label="Bagian halaman" className="hidden gap-6 text-sm font-bold text-muted md:flex">
            <a href="#cara-kerja" className="hover:text-ink">Cara kerja</a>
            <a href="#dimensi" className="hover:text-ink">Dimensi</a>
            <a href="#telaah" className="hover:text-ink">Telaah ahli</a>
          </nav>
          <div className="ml-auto flex gap-2">
            {user ? (
              <Link href="/beranda" className="btn btn-primary">Buka portal</Link>
            ) : (
              <>
                <Link href="/masuk" className="btn btn-secondary">Masuk</Link>
                <Link href="/daftar" className="btn btn-primary hidden sm:inline-flex">Daftar</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Padang rumput di gambar berlanjut ke belakang bagian berikutnya. */}
      <section className="relative -z-10 bg-sky [clip-path:inset(0_0_-30rem)]">
        <div className="mx-auto grid max-w-6xl items-end gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="relative z-10 pb-4 pt-12 lg:self-start lg:pt-16">
            <h1 className="text-[2.5rem] leading-[1.08] sm:text-[3.4rem]">
              Evaluasi pembelajaran PAUD jadi lebih mudah
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed">
              Nilai perencanaan, pelaksanaan, dukungan, dan hasil belajar anak usia
              dini dengan {TOTAL_INDICATORS} indikator, lalu cetak laporannya.
            </p>
            <Link
              href={user ? "/beranda" : "/daftar"}
              className="btn btn-primary mt-7 min-h-13 px-6 text-base"
            >
              {user ? "Masuk ke beranda" : "Mulai evaluasi"}
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
          <PlaygroundIllustration className="w-full max-w-[640px] justify-self-center lg:-mb-14 lg:pt-28" />
        </div>
      </section>

      <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-14 pt-16 sm:px-6 lg:pb-20 lg:pt-28">
        <h2 className="text-3xl leading-tight sm:text-4xl">Tiga langkah dari kelas ke laporan</h2>
        <ol className="mt-9 grid gap-x-12 gap-y-9 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span className={`grid h-14 w-14 place-items-center rounded-full ${step.tone}`}>
                <step.icon aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-xl">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="dimensi" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <h2 className="text-3xl leading-tight sm:text-4xl">
            Empat dimensi, {TOTAL_INDICATORS} indikator
          </h2>
          <p className="mt-2 text-lg text-muted">Skor maksimal {MAX_TOTAL_SCORE} poin.</p>
          <ul className="mt-9 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {DIMENSIONS.map((dim) => (
              <li key={dim.id} className="flex gap-5">
                <DimensionIcon index={dim.index} className="h-14 w-14" />
                <div>
                  <h3 className="text-xl">{dim.name}</h3>
                  <p className="text-sm font-bold text-muted">
                    {dim.indicators.length} indikator, {dim.indicators[0].code}–
                    {dim.indicators[dim.indicators.length - 1].code}
                  </p>
                  <p className="mt-2 leading-relaxed text-muted">{dim.objective}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="telaah"
        className="mx-auto grid max-w-6xl scroll-mt-16 gap-x-14 gap-y-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20"
      >
        <div>
          <h2 className="text-3xl leading-tight">Ditelaah dosen dan guru PAUD</h2>
          <ul className="mt-4 divide-y divide-line">
            {VALIDATION_INFO.map((val) => (
              <li key={val.name} className="py-5">
                <div className="text-lg font-extrabold">{val.name}</div>
                <div className="text-sm text-muted">
                  {val.role}, {val.institution}
                </div>
                <p className="mt-2">{val.result}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Penilaian kedua validator bersifat kualitatif, bukan hasil uji Aiken&apos;s V.
          </p>
        </div>
        <div>
          <h2 className="text-3xl leading-tight">Hasil dalam empat kategori</h2>
          <ul className="mt-4 divide-y divide-line">
            {Object.values(QUALITY_CATEGORIES).map((cat) => (
              <li
                key={cat.code}
                className="flex items-center gap-4 py-3.5"
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl font-extrabold ${cat.badgeClass}`}
                >
                  {cat.code}
                </span>
                <span className="font-bold">{cat.shortLabel}</span>
                <span className="ml-auto shrink-0 text-sm font-bold tabular-nums">
                  {cat.rangeLabel}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Untuk penelitian, tersedia lembar uji instrumen Aiken&apos;s V dengan koreksi
            Holm dan Cohen&apos;s Kappa berbobot linear.
          </p>
        </div>
      </section>

      <footer className="bg-side px-4 py-8 text-center text-sm text-white/85">
        Tilik, Sistem Evaluasi Pembelajaran PAUD
      </footer>
    </div>
  );
}
