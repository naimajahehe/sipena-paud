import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  PieChart,
} from "lucide-react";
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
    num: "01",
    icon: ClipboardCheck,
    tone: "bg-plan-soft text-plan-ink",
    title: "Amati & catat bukti",
    text: "Nilai tiap indikator skala 1–4 disertai ruang bukti pengamatan nyata. Setiap perubahan otomatis tersimpan sebagai draf di cloud.",
  },
  {
    num: "02",
    icon: PieChart,
    tone: "bg-act-soft text-act-ink",
    title: "Rekap mutu Kategori A–D",
    text: "Hitung persentase 4 dimensi secara otomatis, kenali kategori status mutu program, dan lihat indikator prioritas perbaikan.",
  },
  {
    num: "03",
    icon: FileText,
    tone: "bg-result-soft text-result-ink",
    title: "Cetak PDF & uji instrumen",
    text: "Cetak laporan resmi lengkap kolom pengesahan kepala sekolah, guru, dan evaluator, atau lakukan uji validitas Aiken's V & Kappa.",
  },
];

const SAMPLE_DIMENSIONS = [
  { label: "Perencanaan (P01–P09)", pct: 94, color: "bg-plan" },
  { label: "Pelaksanaan (L01–L10)", pct: 90, color: "bg-act" },
  { label: "Dukungan (D01–D09)", pct: 92, color: "bg-care" },
  { label: "Hasil Belajar (H01–H10)", pct: 93, color: "bg-result" },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Sticky Warm Editorial Header */}
      <header className="sticky top-0 z-20 border-b border-cream-line bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-9 w-9 shrink-0 rounded-xl border border-cream-line shadow-2xs" />
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-forest">
                Tilik
              </span>
              <span className="hidden rounded-full bg-soft px-2.5 py-0.5 text-xs font-bold text-forest sm:inline-block">
                PAUD · {TOTAL_INDICATORS} Indikator
              </span>
            </div>
          </Link>

          <nav
            aria-label="Bagian halaman"
            className="hidden gap-6 text-sm font-bold text-muted md:flex"
          >
            <a href="#cara-kerja" className="transition hover:text-forest">
              Cara kerja
            </a>
            <a href="#dimensi" className="transition hover:text-forest">
              4 Dimensi
            </a>
            <a href="#telaah" className="transition hover:text-forest">
              Telaah ahli
            </a>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <Link
                href="/beranda"
                className="btn bg-forest text-white hover:bg-forest-deep"
              >
                Buka portal
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="btn border border-cream-line bg-white text-ink hover:bg-cream-soft"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="btn hidden bg-forest text-white hover:bg-forest-deep sm:inline-flex"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="editorial-grain overflow-hidden bg-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.12fr_0.95fr] lg:py-20">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-butter-line bg-butter px-3.5 py-1.5 text-xs font-bold text-butter-ink">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-terracotta"
              />
              <span>Ditelaah Dosen &amp; Guru PAUD · 4 Dimensi Mutu</span>
            </div>

            <h1 className="font-editorial mt-5 text-[2.45rem] font-bold leading-[1.08] text-forest sm:text-[3.35rem]">
              Evaluasi pembelajaran PAUD yang{" "}
              <em className="italic text-terracotta">hangat, runtut,</em> dan
              siap cetak.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Amati perencanaan, pelaksanaan, dukungan, dan hasil belajar anak
              usia dini melalui <strong>{TOTAL_INDICATORS} indikator</strong>.
              Draf tersimpan otomatis ke cloud dan langsung menjadi laporan
              resmi Kategori A–D.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={user ? "/beranda" : "/daftar"}
                className="btn min-h-12 bg-forest px-6 text-base text-white shadow-sm hover:bg-forest-deep"
              >
                {user ? "Masuk ke beranda" : "Mulai evaluasi"}
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </Link>
              <a
                href="#dimensi"
                className="btn min-h-12 border border-cream-line bg-white px-5 text-sm text-ink hover:bg-cream-soft"
              >
                Lihat {TOTAL_INDICATORS} indikator
              </a>
            </div>

            <dl className="mt-9 grid max-w-md grid-cols-3 gap-6 border-t border-cream-line pt-6">
              <div>
                <dt className="text-xs font-semibold text-muted">Indikator</dt>
                <dd className="font-number mt-0.5 text-2xl text-forest">
                  {TOTAL_INDICATORS}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  Skor maksimal
                </dt>
                <dd className="font-number mt-0.5 text-2xl text-forest">
                  {MAX_TOTAL_SCORE}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  Status mutu
                </dt>
                <dd className="font-number mt-0.5 text-2xl text-forest">
                  A – D
                </dd>
              </div>
            </dl>
          </div>

          {/* Sample Editorial Quality Report Preview Card */}
          <div className="relative z-10">
            <div
              aria-hidden="true"
              className="absolute -inset-3 -rotate-2 rounded-[2rem] bg-cream-deep/80"
            />
            <article className="relative rounded-3xl border border-cream-line bg-white p-6 shadow-md sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#efe9dc] pb-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Contoh Laporan Mutu
                  </div>
                  <h2 className="mt-0.5 text-lg font-extrabold text-ink">
                    TK Amal Fauzan · Kelompok B
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-q4-soft px-3.5 py-1 text-xs font-extrabold text-q4-ink">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Kat. A · 92,1%
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                {SAMPLE_DIMENSIONS.map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-ink">{row.label}</span>
                      <span className="tabular-nums text-forest">
                        {row.pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#f0ebe0]">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-butter-line bg-butter/75 p-4 text-xs leading-relaxed text-butter-ink">
                <strong>Catatan Otomatis:</strong> Seluruh dimensi mencapai
                kategori <strong>Mandiri</strong> (140 / {MAX_TOTAL_SCORE}{" "}
                poin). Laporan siap dicetak PDF lengkap dengan kolom pengesahan
                Kepala Sekolah, Guru Kelas, dan Evaluator.
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section
        id="cara-kerja"
        className="scroll-mt-16 border-t border-cream-line bg-white"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Alur Kerja
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight text-forest sm:text-4xl">
            Tiga langkah dari pengamatan kelas ke laporan resmi
          </h2>

          <ol className="mt-9 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <li
                key={step.num}
                className="rounded-3xl border border-[#ece6d8] bg-cream-soft p-6"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-full ${step.tone}`}
                  >
                    <step.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="font-editorial text-2xl font-bold text-terracotta/80">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-extrabold text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4 Dimensions */}
      <section
        id="dimensi"
        className="scroll-mt-16 border-t border-cream-line bg-cream"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
                Struktur Instrumen
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight text-forest sm:text-4xl">
                Empat dimensi, {TOTAL_INDICATORS} indikator
              </h2>
            </div>
            <span className="rounded-full border border-cream-line bg-white px-4 py-1.5 text-sm font-bold text-forest">
              Skor maksimal {MAX_TOTAL_SCORE} poin
            </span>
          </div>

          <ul className="mt-9 grid gap-5 md:grid-cols-2">
            {DIMENSIONS.map((dim) => (
              <li
                key={dim.id}
                className="flex gap-4 rounded-3xl border border-cream-line bg-white p-6"
              >
                <DimensionIcon index={dim.index} className="h-13 w-13" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold text-ink">
                      {dim.name}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-forest">
                    {dim.indicators.length} indikator · {dim.indicators[0].code}
                    –{dim.indicators[dim.indicators.length - 1].code} (maks{" "}
                    {dim.indicators.length * 4} poin)
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {dim.objective}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Validation + Quality Categories */}
      <section
        id="telaah"
        className="scroll-mt-16 border-t border-cream-line bg-white"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Validasi Kualitatif
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight text-forest">
              Ditelaah dosen dan guru PAUD
            </h2>
            <ul className="mt-6 space-y-4">
              {VALIDATION_INFO.map((val) => (
                <li
                  key={val.name}
                  className="rounded-2xl border border-[#ece6d8] bg-cream-soft p-5"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-forest">
                    {val.role} · {val.date}
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-ink">
                    {val.name}
                  </div>
                  <div className="text-xs font-semibold text-muted">
                    {val.institution}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink/85">
                    {val.result}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Penilaian kedua validator bersifat telaah kualitatif, bukan hasil
              uji statistik Aiken&apos;s V.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Interpretasi Skor
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold leading-tight text-forest">
              Hasil dalam empat kategori mutu
            </h2>
            <ul className="mt-6 divide-y divide-[#ece6d8] rounded-2xl border border-[#ece6d8] bg-cream-soft px-5">
              {Object.values(QUALITY_CATEGORIES).map((cat) => (
                <li
                  key={cat.code}
                  className="flex items-center gap-4 py-4"
                >
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl font-extrabold ${cat.badgeClass}`}
                  >
                    {cat.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-ink">
                      {cat.shortLabel}
                    </div>
                    <p className="text-xs text-muted">{cat.description}</p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold tabular-nums text-forest">
                    {cat.rangeLabel}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-cream-line bg-white p-4 text-xs leading-relaxed text-muted">
              <FlaskConical
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-forest"
              />
              <span>
                Untuk keperluan penelitian, Tilik juga menyediakan lembar{" "}
                <strong className="text-ink">Uji Instrumen</strong>: validitas
                isi <strong>Aiken&apos;s V</strong> (dengan koreksi Holm) dan
                kesepakatan evaluator <strong>Cohen&apos;s Kappa</strong>{" "}
                berbobot linear.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Warm Closing CTA Banner with PAUD Illustration */}
      <section className="border-t border-cream-line bg-cream px-4 py-12 sm:px-6 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-end overflow-hidden rounded-3xl border border-[#e5d8b8] bg-cream-deep sm:grid-cols-[1.2fr_1fr]">
          <div className="p-7 sm:self-center sm:p-10">
            <h2 className="font-editorial text-3xl font-bold leading-tight text-forest sm:text-4xl">
              Siap mengevaluasi pembelajaran di satuan PAUD Anda?
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#4f4732]">
              Buat akun evaluator gratis, mulai pengamatan kapan saja dari
              ponsel maupun laptop, dan simpan seluruh laporan dengan aman.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={user ? "/beranda" : "/daftar"}
                className="btn bg-forest px-6 text-white hover:bg-forest-deep"
              >
                {user ? "Buka beranda" : "Daftar & mulai sekarang"}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  href="/masuk"
                  className="btn border border-[#dacba3] bg-white/90 text-ink hover:bg-white"
                >
                  Sudah punya akun
                </Link>
              )}
            </div>
          </div>
          <PlaygroundIllustration className="w-full max-w-[440px] justify-self-end" />
        </div>
      </section>

      <footer className="bg-forest px-4 py-8 text-center text-sm text-white/85">
        Tilik · Sistem Evaluasi Pembelajaran PAUD · {TOTAL_INDICATORS} Indikator
      </footer>
    </div>
  );
}
