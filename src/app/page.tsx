import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { SipenaHeroIllustration, SipenaLogoMark } from "@/components/SipenaLogo";
import { DIMENSIONS, VALIDATION_INFO } from "@/lib/instrument";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#1e3b32]">
      <header className="sticky top-0 z-20 border-b border-[#e2e4d9] bg-[#fffefa]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <SipenaLogoMark className="h-9 w-9" />
            <div>
              <span className="text-xl font-extrabold tracking-tight text-[#1e3b32]">
                SIPENA
              </span>
              <span className="ml-2 hidden rounded-md bg-[#e3f2e9] px-2 py-0.5 text-xs font-semibold text-[#15503d] sm:inline-block">
                Evaluasi PAUD
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href="/beranda"
                className="inline-flex items-center gap-2 rounded-xl bg-[#15503d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0e3d2f]"
              >
                <span>Buka Portal ({user.name.split(" ")[0]})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#1e3b32] transition hover:bg-[#e8efe9]"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15503d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0e3d2f]"
                >
                  <span>Daftar Akun</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Hero */}
        <section className="sipena-grain relative overflow-hidden rounded-3xl bg-[#fae8bc] px-6 py-10 sm:px-10 lg:px-12 lg:py-14">
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5f5024]">
              <ClipboardCheck className="h-3.5 w-3.5 text-[#15503d]" />
              <span>Instrumen Tervalidasi Ahli &amp; Praktisi PAUD</span>
            </div>
            <h1 className="font-editorial mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-[#1c412f] sm:text-5xl lg:text-[56px]">
              Evaluasi Pembelajaran{" "}
              <em className="text-[#a84021] not-italic">PAUD</em> Secara Objektif
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#46482e]">
              Platform daring untuk mengevaluasi mutu perencanaan, pelaksanaan,
              dukungan, dan hasil pembelajaran anak usia dini melalui{" "}
              <strong>38 indikator tervalidasi</strong>, rekap otomatis Kategori
              A–D, laporan siap cetak PDF, dan modul uji instrumen statistik.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={user ? "/beranda" : "/daftar"}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#15503d] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e3d2f]"
              >
                <span>{user ? "Masuk ke Beranda" : "Mulai Evaluasi Sekarang"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  href="/masuk"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/85 px-5 py-3 text-sm font-semibold text-[#1c412f] transition hover:bg-white"
                >
                  Sudah Punya Akun? Masuk
                </Link>
              )}
            </div>
          </div>

          <SipenaHeroIllustration className="pointer-events-none mt-6 ml-auto w-full max-w-[460px] lg:absolute lg:right-0 lg:bottom-0 lg:mt-0 lg:w-[50%] lg:max-w-[540px]" />
        </section>

        {/* 4 Dimensions */}
        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#356654]">
              Struktur Instrumen · Skor Maksimal 152
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1e3b32]">
              4 Dimensi · 38 Indikator Pembelajaran Mendalam PAUD
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DIMENSIONS.map((dim) => (
              <article
                key={dim.id}
                className="flex flex-col rounded-2xl border border-[#e2e4d9] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: dim.color }}
                  >
                    {dim.codePrefix}
                  </span>
                  <span className="rounded-lg bg-[#eff5f0] px-2.5 py-1 text-xs font-bold text-[#15503d]">
                    {dim.indicators.length} indikator
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1e3b32]">
                  {dim.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#586b62]">
                  {dim.objective}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Key Features */}
        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e3f2e9] text-[#15503d]">
              <Database className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold">
              Tersimpan Aman di Database Cloud
            </h3>
            <p className="mt-2 text-sm text-[#586b62]">
              Setiap draf, skor, bukti pengamatan, dan laporan evaluasi tersimpan
              otomatis di Neon Postgres sehingga dapat dilanjutkan kapan saja
              dari perangkat mana pun.
            </p>
          </div>

          <div className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fce8d2] text-[#a84021]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold">
              Hak Akses Evaluator &amp; Dasbor Admin
            </h3>
            <p className="mt-2 text-sm text-[#586b62]">
              Setiap evaluator mengelola riwayat dan laporan miliknya sendiri
              secara privat, sementara Admin dapat memantau rekap seluruh satuan
              PAUD dan mengekspor data CSV.
            </p>
          </div>

          <div className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ebe6f7] text-[#5e4d8a]">
              <FlaskConical className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold">
              Uji Instrumen &amp; Laporan Cetak Resmi
            </h3>
            <p className="mt-2 text-sm text-[#586b62]">
              Dilengkapi format laporan rekapitulasi siap cetak PDF (Kategori A–D
              &amp; kolom pengesahan) serta kalkulator statistik{" "}
              <strong>Aiken&apos;s V (koreksi Holm)</strong> dan{" "}
              <strong>Cohen&apos;s Kappa</strong>.
            </p>
          </div>
        </section>

        {/* Validation Proof */}
        <section className="mt-10 rounded-2xl border border-[#e2e4d9] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#356654]">
                Dasar Validasi Instrumen
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#1e3b32]">
                Dinyatakan Layak oleh Ahli Akademik &amp; Praktisi PAUD
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              38 / 38 Indikator Layak
            </span>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {VALIDATION_INFO.map((val) => (
              <div
                key={val.name}
                className="rounded-xl border border-[#e6ece4] bg-[#fafcf9] p-4"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-[#15503d]">
                  {val.role} · {val.date}
                </div>
                <div className="mt-1 text-base font-bold text-[#1e3b32]">
                  {val.name}
                </div>
                <div className="text-xs text-[#586b62]">{val.institution}</div>
                <p className="mt-2 text-xs leading-relaxed text-[#3b5248]">
                  {val.result}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[#586b62]">
            <FileSpreadsheet className="h-4 w-4 text-[#15503d]" />
            <span>
              Kategori Mutu: <strong>A</strong> (86%–100% Mandiri) ·{" "}
              <strong>B</strong> (71%–85% Berkembang) · <strong>C</strong>{" "}
              (56%–70% Rintisan) · <strong>D</strong> (&lt;56% Perlu Pendampingan
              Khusus).
            </span>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e2e4d9] py-6 text-center text-xs text-[#66786e]">
        SIPENA · Sistem Evaluasi Pembelajaran PAUD · Dapat diakses publik secara daring
      </footer>
    </div>
  );
}
