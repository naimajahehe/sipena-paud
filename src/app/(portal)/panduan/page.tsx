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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#1e3b32]">
          Panduan Evaluasi Pembelajaran PAUD
        </h1>
        <p className="mt-1 text-sm text-[#586b62]">
          Acuan pengisian instrumen {TOTAL_INDICATORS} indikator tervalidasi,
          rubrik skor 1–4, dan interpretasi Kategori Mutu A–D.
        </p>
      </div>

      {/* Petunjuk Pengisian (sesuai DOCX) */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1e3b32]">
          Petunjuk Pengisian Instrumen
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#3e544a]">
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
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1e3b32]">
          Kriteria Skor Penilaian (Skala 1–4)
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SCORE_SCALE.map((s) => (
            <div
              key={s.value}
              className="rounded-xl border border-[#e2eae2] bg-[#f8fbf7] p-4"
            >
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#15503d] text-sm font-bold text-white">
                  {s.value}
                </span>
                <strong className="text-sm text-[#1e3b32]">{s.label}</strong>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#586b62]">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Dimensi */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1e3b32]">
          Struktur 4 Dimensi ({TOTAL_INDICATORS} Indikator)
        </h2>
        <div className="mt-4 space-y-4">
          {DIMENSIONS.map((dim) => (
            <div
              key={dim.id}
              className="rounded-xl border border-[#e5ece5] bg-[#fafcf9] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#1e3b32]">
                  Dimensi {dim.index + 1}: {dim.name}
                </h3>
                <span
                  className="rounded-lg px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: dim.color }}
                >
                  {dim.indicators[0].code}–
                  {dim.indicators[dim.indicators.length - 1].code} ·{" "}
                  {dim.indicators.length} indikator (Maks{" "}
                  {dim.indicators.length * 4})
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#3d5248]">
                <strong>Tujuan:</strong> {dim.objective}
              </p>
              <p className="mt-1 text-xs text-[#586b62]">
                <strong>Sumber Bukti:</strong> {dim.evidenceSource}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Rumus & Kategori Mutu */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1e3b32]">
          Perhitungan Persentase &amp; Kategori Status Mutu Program
        </h2>
        <div className="mt-3 rounded-xl border-l-4 border-[#d0a445] bg-[#faf6e9] p-4 text-sm font-semibold text-[#3f371e]">
          Persentase Ketercapaian = (Total Skor Diperoleh ÷ {MAX_TOTAL_SCORE}) ×
          100%
        </div>
        <p className="mt-2 text-xs text-[#586b62]">
          Skor Maksimal Ideal = {TOTAL_INDICATORS} indikator × 4 ={" "}
          <strong>{MAX_TOTAL_SCORE}</strong>. Penentuan kategori menggunakan
          interval kontinu tanpa celah pembulatan: Kategori A (≥ 86%), Kategori B
          (71% sampai &lt; 86%), Kategori C (56% sampai &lt; 71%), dan Kategori D
          (&lt; 56%).
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {Object.values(QUALITY_CATEGORIES).map((cat) => (
            <div
              key={cat.code}
              className={`rounded-xl border p-4 ${cat.badgeClass}`}
            >
              <div className="text-xs font-bold uppercase tracking-wider">
                {cat.rangeLabel}
              </div>
              <div className="mt-0.5 text-base font-bold">{cat.title}</div>
              <p className="mt-1 text-xs opacity-90">{cat.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Validasi Instrumen */}
      <section className="rounded-2xl border border-[#e2e4d9] bg-white p-6">
        <h2 className="text-xl font-bold text-[#1e3b32]">
          Keterangan Validasi Ahli &amp; Praktisi
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {VALIDATION_INFO.map((val) => (
            <div
              key={val.name}
              className="rounded-xl border border-[#e5ece5] bg-[#fafcf9] p-4 text-sm"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#15503d]">
                {val.role} · {val.date}
              </div>
              <div className="mt-1 font-bold text-[#1e3b32]">{val.name}</div>
              <div className="text-xs text-[#586b62]">{val.institution}</div>
              <p className="mt-2 text-xs text-[#3b5248]">{val.result}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
