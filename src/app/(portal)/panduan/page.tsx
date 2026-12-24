import { SCORE_THEME } from "@/components/theme";
import { DimensionIcon, PageHeader } from "@/components/ui";
import {
  DIMENSIONS,
  MAX_TOTAL_SCORE,
  SCORE_SCALE,
  TOTAL_INDICATORS,
  VALIDATION_INFO,
} from "@/lib/instrument";
import { QUALITY_CATEGORIES } from "@/lib/stats";

export default function PanduanPage() {
  return (
    <div className="space-y-9">
      <PageHeader
        title="Panduan"
        description={`Cara mengisi ${TOTAL_INDICATORS} indikator, arti skor 1–4, dan cara membaca kategori A–D.`}
      />

      {/* Petunjuk Pengisian (sesuai DOCX) */}
      <section className="section">
        <h2 className="text-xl font-bold text-ink">
          Petunjuk Pengisian Instrumen
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li>
            Evaluator melakukan pengamatan langsung, wawancara dengan pendidik,
            atau pemeriksaan dokumen yang berkaitan dengan perencanaan,
            pelaksanaan, dukungan, dan hasil pembelajaran PAUD.
          </li>
          <li>
            Berikan skor <strong>1 hingga 4</strong> pada setiap indikator sesuai
            kondisi nyata berdasarkan kriteria penilaian di bawah ini.
          </li>
          <li>
            Tuliskan bukti nyata atau catatan tambahan pada kolom{" "}
            <strong>Bukti/Catatan Pengamatan</strong> sebagai pendukung
            penilaian terhadap indikator yang dievaluasi. Hindari mencantumkan
            identitas pribadi anak; gunakan bukti agregat.
          </li>
          <li>
            Penilaian dilakukan secara objektif berdasarkan kondisi nyata
            program pembelajaran dengan memperhatikan kebutuhan dan perkembangan
            anak usia dini.
          </li>
          <li>
            Hasil evaluasi digunakan untuk mengetahui kualitas pembelajaran PAUD
            serta menjadi dasar menentukan aspek yang perlu dipertahankan,
            diperbaiki, dan dikembangkan.
          </li>
        </ol>
      </section>

      {/* Rubrik Skor 1-4 */}
      <section className="section">
        <h2 className="text-xl font-bold text-ink">
          Kriteria Skor Penilaian (Skala 1–4)
        </h2>
        <div className="mt-5 grid gap-x-14 gap-y-6 sm:grid-cols-2">
          {SCORE_SCALE.map((s) => (
            <div
              key={s.value}
              >
              <div className="flex items-center gap-3">
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl font-extrabold ${SCORE_THEME[s.value].soft}`}
                >
                  {s.value}
                </span>
                <strong className="text-sm text-ink">{s.label}</strong>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Dimensi */}
      <section className="section">
        <h2 className="text-xl font-bold text-ink">
          Struktur 4 Dimensi ({TOTAL_INDICATORS} Indikator)
        </h2>
        <div className="mt-2 divide-y divide-line">
          {DIMENSIONS.map((dim) => (
            <div
              key={dim.id}
              className="py-5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <DimensionIcon index={dim.index} />
                <h3 className="flex-1 text-base">
                  Dimensi {dim.index + 1}: {dim.name}
                </h3>
                <span
                  className="text-xs font-bold text-muted"
                >
                  {dim.indicators[0].code}–
                  {dim.indicators[dim.indicators.length - 1].code} ·{" "}
                  {dim.indicators.length} indikator (Maks{" "}
                  {dim.indicators.length * 4})
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <strong>Tujuan:</strong> {dim.objective}
              </p>
              <p className="mt-1 text-sm text-muted">
                <strong>Sumber Bukti:</strong> {dim.evidenceSource}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Rumus & Kategori Mutu */}
      <section className="section">
        <h2 className="text-xl font-bold text-ink">
          Perhitungan Persentase &amp; Kategori Status Mutu Program
        </h2>
        <div className="mt-3 text-lg font-bold">
          Persentase Ketercapaian = (Total Skor Diperoleh ÷ {MAX_TOTAL_SCORE}) ×
          100%
        </div>
        <p className="mt-2 text-sm text-muted">
          Skor Maksimal Ideal = {TOTAL_INDICATORS} indikator × 4 ={" "}
          <strong>{MAX_TOTAL_SCORE}</strong>. Penentuan kategori menggunakan
          nilai persentase tanpa pembulatan: Kategori A (≥ 86%), Kategori B
          (71% sampai &lt; 86%), Kategori C (56% sampai &lt; 71%), dan Kategori D
          (&lt; 56%).
        </p>

        <div className="mt-5 grid gap-x-14 gap-y-6 sm:grid-cols-2">
          {Object.values(QUALITY_CATEGORIES).map((cat) => (
            <div
              key={cat.code}
              className="flex gap-4"
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl font-extrabold ${cat.badgeClass}`}
              >
                {cat.code}
              </span>
              <div>
                <div className="font-bold">{cat.title}</div>
                <div className="text-sm font-bold text-muted">{cat.rangeLabel}</div>
                <p className="mt-1 text-sm text-muted">{cat.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Validasi Instrumen */}
      <section className="section">
        <h2 className="text-xl font-bold text-ink">
          Telaah Ahli dan Praktisi
        </h2>
        <p className="mt-2 text-sm text-muted">
          Kedua validator menilai kelayakan isi secara kualitatif. Ini bukan hasil
          uji Aiken&apos;s V, yang di aplikasi ini memerlukan sedikitnya 3 ahli.
        </p>
        <div className="mt-5 grid gap-x-14 gap-y-6 md:grid-cols-2">
          {VALIDATION_INFO.map((val) => (
            <div
              key={val.name}
              className="text-sm"
            >
              <div className="text-xs font-bold text-brand">
                {val.role} · {val.date}
              </div>
              <div className="mt-1 font-bold text-ink">{val.name}</div>
              <div className="text-xs text-muted">{val.institution}</div>
              <p className="mt-2 text-sm text-muted">{val.result}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
