export type DimensionId = "perencanaan" | "pelaksanaan" | "dukungan" | "hasil";

export interface IndicatorItem {
  code: string;
  dimensionIndex: number;
  dimensionId: DimensionId;
  number: number;
  aspect: string;
  statement: string;
}

export interface DimensionDefinition {
  index: number;
  id: DimensionId;
  codePrefix: "P" | "L" | "D" | "H";
  name: string;
  shortName: string;
  objective: string;
  evidenceSource: string;
  color: string;
  /** Warna teks yang terbaca di atas `color`. */
  onColor: string;
  indicators: Omit<IndicatorItem, "dimensionIndex" | "dimensionId">[];
}

export const SCORE_SCALE = [
  {
    value: 1,
    shortLabel: "Belum Terpenuhi",
    label: "Belum Terpenuhi / Tidak Ada",
    description: "Indikator belum terpenuhi atau bukti pelaksanaan belum tersedia.",
  },
  {
    value: 2,
    shortLabel: "Kurang Terpenuhi",
    label: "Kurang Terpenuhi / Ada tetapi tidak lengkap",
    description: "Indikator terlaksana sebagian kecil atau dokumen/praktik belum lengkap.",
  },
  {
    value: 3,
    shortLabel: "Terpenuhi",
    label: "Terpenuhi / Cukup Lengkap dan Sesuai",
    description: "Indikator terlaksana cukup lengkap, sesuai standar, dan umumnya konsisten.",
  },
  {
    value: 4,
    shortLabel: "Sangat Terpenuhi",
    label: "Sangat Terpenuhi / Sangat Lengkap, Sistematis, dan Efektif",
    description: "Indikator terlaksana sangat lengkap, sistematis, efektif, dan konsisten.",
  },
] as const;

export const RELEVANCE_SCALE = [
  { value: 1, label: "Tidak relevan" },
  { value: 2, label: "Kurang relevan" },
  { value: 3, label: "Relevan" },
  { value: 4, label: "Sangat relevan" },
] as const;

export const IDENTITY_FIELDS = [
  { key: "satuanPaud", label: "Nama Satuan PAUD", placeholder: "Contoh: TK Negeri Pembina Makassar", required: true, type: "text" },
  { key: "namaProgram", label: "Nama Program / Kegiatan Pembelajaran", placeholder: "Contoh: Pembelajaran Proyek Alam Sekitar", required: true, type: "text" },
  { key: "temaTopik", label: "Tema / Topik Pembelajaran", placeholder: "Contoh: Aku Cinta Bumi / Tanaman di Sekitarku", required: false, type: "text" },
  { key: "namaPendidik", label: "Nama Pendidik / Guru", placeholder: "Contoh: Wahida, S.Pd.", required: false, type: "text" },
  { key: "kelompokUsia", label: "Kelompok Usia / Kelas", placeholder: "Contoh: Kelompok B (5–6 Tahun)", required: false, type: "text" },
  { key: "periodePelaksanaan", label: "Periode Pelaksanaan", placeholder: "Contoh: Semester Ganjil 2026/2027", required: false, type: "text" },
  { key: "tanggalEvaluasi", label: "Hari / Tanggal Evaluasi", placeholder: "", required: true, type: "date" },
  { key: "namaEvaluator", label: "Nama Evaluator", placeholder: "Nama lengkap evaluator", required: true, type: "text" },
  { key: "namaKepalaSekolah", label: "Nama Kepala Sekolah (untuk Tanda Tangan Laporan)", placeholder: "Opsional — tampil pada kolom pengesahan cetak", required: false, type: "text" },
] as const;

export const DIMENSIONS: DimensionDefinition[] = [
  {
    index: 0,
    id: "perencanaan",
    codePrefix: "P",
    name: "Perencanaan Pembelajaran",
    shortName: "Perencanaan",
    objective:
      "Menilai kualitas perencanaan pembelajaran yang disusun pendidik agar sesuai kurikulum, tujuan pembelajaran, karakteristik anak, kebutuhan perkembangan, serta pengalaman belajar yang akan diberikan dan sesuai kebutuhan anak.",
    evidenceSource:
      "Telaah dokumen kurikulum operasional, perencanaan pembelajaran (RPPM/RPPH/modul ajar), rancangan asesmen, serta wawancara pendidik atau kepala satuan PAUD.",
    color: "#1b6d54",
    onColor: "#ffffff",
    indicators: [
      {
        code: "P01",
        number: 1,
        aspect: "Kelengkapan Dokumen",
        statement:
          "Satuan PAUD memiliki dokumen kurikulum operasional, perencanaan pembelajaran, dan asesmen yang digunakan sebagai pedoman pelaksanaan dalam kegiatan belajar anak.",
      },
      {
        code: "P02",
        number: 2,
        aspect: "Kesesuaian Tujuan Pembelajaran",
        statement:
          "Tujuan pembelajaran dirumuskan secara jelas, terarah dan dapat diamati melalui aktivitas anak, serta sesuai dengan karakteristik, kebutuhan, dan tahap perkembangan anak.",
      },
      {
        code: "P03",
        number: 3,
        aspect: "Cakupan Aspek Perkembangan",
        statement:
          "Perencanaan pembelajaran mencakup seluruh aspek perkembangan anak serta pengalaman belajar yang relevan dan sesuai.",
      },
      {
        code: "P04",
        number: 4,
        aspect: "Kesesuaian Materi dan Pengalaman Belajar",
        statement:
          "Materi dan pengalaman belajar disesuaikan dengan kehidupan sehari-hari serta lingkungan sekitar anak.",
      },
      {
        code: "P05",
        number: 5,
        aspect: "Belajar Melalui Pengalaman Langsung",
        statement:
          "Rencana pembelajaran memberikan kesempatan kepada anak untuk bermain, memilih, mencoba, dan mengeksplorasi yang sesuai minat dan kebutuhan anak.",
      },
      {
        code: "P06",
        number: 6,
        aspect: "Media dan Sumber Belajar",
        statement:
          "Rencana pembelajaran mencantumkan media, alat, bahan, atau sumber belajar yang aman, sesuai tujuan, kebutuhan, serta selaras dengan tahap perkembangan anak.",
      },
      {
        code: "P07",
        number: 7,
        aspect: "Alur & Alokasi Waktu",
        statement:
          "Urutan kegiatan (awal, inti, penutup) dan alokasi waktu dirancang secara teratur, realistis, serta disesuaikan dengan kondisi anak.",
      },
      {
        code: "P08",
        number: 8,
        aspect: "Kesesuaian Kegiatan dengan Kebutuhan dan Minat Anak",
        statement:
          "Rencana pembelajaran mempertimbangkan penyesuaian kegiatan berdasarkan perbedaan kemampuan, kebutuhan, dan perkembangan anak.",
      },
      {
        code: "P09",
        number: 9,
        aspect: "Rencana Asesmen",
        statement:
          "Perencanaan pembelajaran memuat indikator pengamatan, teknik asesmen, dan format dokumentasi perkembangan anak.",
      },
    ],
  },
  {
    index: 1,
    id: "pelaksanaan",
    codePrefix: "L",
    name: "Pelaksanaan Pembelajaran",
    shortName: "Pelaksanaan",
    objective:
      "Menilai kesesuaian pelaksanaan kegiatan pembelajaran, pengelolaan kelas, interaksi guru dan anak, serta keterlibatan anak melalui kemampuan pendidik dalam mengelola tahapan kegiatan, memfasilitasi pengalaman bermain, membangun interaksi edukatif, dan merespons kebutuhan anak secara optimal.",
    evidenceSource:
      "Observasi langsung saat kegiatan pembelajaran berlangsung mulai dari kesiapan ruang, pembukaan, kegiatan inti, hingga kegiatan penutup.",
    color: "#f2ab2e",
    onColor: "#3b2600",
    indicators: [
      {
        code: "L01",
        number: 1,
        aspect: "Kesiapan Pelaksanaan Pembelajaran",
        statement:
          "Guru menyiapkan alat, bahan, dan media pembelajaran serta memastikan ruang belajar aman dan siap digunakan sebelum kegiatan dimulai.",
      },
      {
        code: "L02",
        number: 2,
        aspect: "Kegiatan Awal / Pembukaan",
        statement:
          "Guru membuka kegiatan dengan membangun kesiapan anak serta mengaitkan materi dengan pengalaman awal anak secara menyenangkan.",
      },
      {
        code: "L03",
        number: 3,
        aspect: "Suasana Belajar",
        statement:
          "Guru menciptakan suasana belajar yang aman, nyaman, inklusif, dan menyenangkan selama kegiatan berlangsung.",
      },
      {
        code: "L04",
        number: 4,
        aspect: "Kesesuaian Pengalaman Belajar dengan Tujuan Pembelajaran",
        statement:
          "Guru mengelola tahapan kegiatan secara runtut menggunakan metode bermain yang bermakna dan sesuai dengan tujuan pembelajaran.",
      },
      {
        code: "L05",
        number: 5,
        aspect: "Komunikasi & Arahan",
        statement:
          "Guru membangun komunikasi yang positif dan santun, serta memberikan arahan yang jelas, singkat, dan mudah dipahami anak.",
      },
      {
        code: "L06",
        number: 6,
        aspect: "Partisipasi Aktif",
        statement:
          "Guru memberikan kesempatan kepada anak untuk bereksplorasi, memilih aktivitas, dan mencoba secara mandiri tanpa mengambil alih tugas anak.",
      },
      {
        code: "L07",
        number: 7,
        aspect: "Pertanyaan Terbuka / Pemantik",
        statement:
          "Guru mengajukan pertanyaan terbuka serta memberikan umpan balik yang mendorong anak berpikir, berekspresi, dan percaya diri.",
      },
      {
        code: "L08",
        number: 8,
        aspect: "Interaksi & Kerja Sama",
        statement:
          "Guru memfasilitasi interaksi positif dan kerja sama antar-anak melalui pengaturan kegiatan yang sesuai.",
      },
      {
        code: "L09",
        number: 9,
        aspect: "Penyesuaian Responsif Kegiatan",
        statement:
          "Guru mengamati respons anak serta menyesuaikan alokasi waktu, tingkat tantangan, atau bantuan sesuai kebutuhan dan minat anak.",
      },
      {
        code: "L10",
        number: 10,
        aspect: "Kegiatan Penutup",
        statement:
          "Guru mengelola kegiatan penutup dengan mengajak anak merefleksikan atau menceritakan kembali pengalaman belajarnya serta memberikan apresiasi.",
      },
    ],
  },
  {
    index: 2,
    id: "dukungan",
    codePrefix: "D",
    name: "Dukungan Pembelajaran",
    shortName: "Dukungan",
    objective:
      "Menilai kelayakan fisik, ketersediaan media, sarana, prasarana, pengaturan waktu dan lingkungan belajar dalam mendukung pembelajaran yang aman, nyaman, dan menyenangkan, serta dukungan inklusif agar anak belajar secara aman dan optimal.",
    evidenceSource:
      "Observasi fisik ruang dan lingkungan belajar, pemeriksaan media/alat main, jadwal kegiatan, serta wawancara pendidik atau kepala satuan PAUD.",
    color: "#c2532a",
    onColor: "#ffffff",
    indicators: [
      {
        code: "D01",
        number: 1,
        aspect: "Keamanan dan Kenyamanan Lingkungan",
        statement:
          "Area belajar bebas dari benda atau kondisi yang membahayakan, serta terjaga kebersihan, kesehatan, dan kenyamanannya.",
      },
      {
        code: "D02",
        number: 2,
        aspect: "Penataan Ruang",
        statement:
          "Penataan ruang belajar teratur dan memungkinkan anak bergerak, berinteraksi, serta bereksplorasi secara aman dan leluasa.",
      },
      {
        code: "D03",
        number: 3,
        aspect: "Ketersediaan Media dan Alat",
        statement:
          "Media, alat, dan bahan pembelajaran tersedia dalam jumlah yang memadai serta sesuai dengan tujuan kegiatan dan kebutuhan anak.",
      },
      {
        code: "D04",
        number: 4,
        aspect: "Kelayakan dan Keamanan Media",
        statement:
          "Alat permainan, media, dan bahan pembelajaran berada dalam kondisi layak pakai, bersih, dan aman digunakan oleh anak.",
      },
      {
        code: "D05",
        number: 5,
        aspect: "Kesesuaian Usia & Eksplorasi Media",
        statement:
          "Media dan bahan pembelajaran sesuai dengan tahap perkembangan anak serta mendorong anak untuk bereksplorasi, berkreasi, dan berimajinasi.",
      },
      {
        code: "D06",
        number: 6,
        aspect: "Aksesibilitas Media",
        statement:
          "Media, alat, dan bahan ditempatkan pada area yang mudah dijangkau sehingga anak dapat mengaksesnya secara mandiri atau dengan dukungan yang sesuai.",
      },
      {
        code: "D07",
        number: 7,
        aspect: "Pemanfaatan Lingkungan Sekitar",
        statement:
          "Lingkungan sekitar dan unsur budaya lokal dimanfaatkan sebagai sumber belajar yang aman, relevan, dan kontekstual bagi anak.",
      },
      {
        code: "D08",
        number: 8,
        aspect: "Pengaturan Waktu",
        statement:
          "Pengaturan jadwal dan alokasi waktu memberi kesempatan yang cukup bagi anak untuk menyelesaikan kegiatan tanpa terburu-buru serta memperhatikan waktu transisi.",
      },
      {
        code: "D09",
        number: 9,
        aspect: "Dukungan Inklusif",
        statement:
          "Tersedia penyesuaian sarana, alat pengganti, serta akses pendampingan bagi anak yang mengalami kesulitan atau memiliki kebutuhan dan kemampuan yang beragam.",
      },
    ],
  },
  {
    index: 3,
    id: "hasil",
    codePrefix: "H",
    name: "Hasil Pembelajaran",
    shortName: "Hasil",
    objective:
      "Menilai keberhasilan pelaksanaan program pembelajaran dalam mendukung perkembangan, pengalaman belajar anak secara menyeluruh, ketercapaian tujuan belajar, pelaksanaan asesmen autentik, refleksi pendidik, serta tindak lanjut perbaikan pembelajaran.",
    evidenceSource:
      "Telaah bukti capaian, catatan anekdot, hasil karya, foto/video kegiatan, catatan refleksi guru, dan wawancara pendidik. Gunakan bukti agregat tanpa mencantumkan identitas pribadi anak.",
    color: "#41659f",
    onColor: "#ffffff",
    indicators: [
      {
        code: "H01",
        number: 1,
        aspect: "Kesesuaian Tujuan & Bukti Capaian",
        statement: "Bukti hasil belajar menunjukkan ketercapaian tujuan pembelajaran.",
      },
      {
        code: "H02",
        number: 2,
        aspect: "Asesmen",
        statement:
          "Guru melaksanakan asesmen terhadap proses dan hasil belajar melalui pengamatan aktivitas serta perilaku nyata anak.",
      },
      {
        code: "H03",
        number: 3,
        aspect: "Teknik Asesmen",
        statement:
          "Guru menggunakan teknik asesmen yang sesuai, seperti observasi, catatan anekdot, dokumentasi foto/video, atau hasil karya anak.",
      },
      {
        code: "H04",
        number: 4,
        aspect: "Dokumentasi Objektif & Berkelanjutan",
        statement:
          "Guru mengumpulkan dan mendokumentasikan bukti perkembangan serta pengalaman belajar anak secara objektif, teratur, dan berkelanjutan.",
      },
      {
        code: "H05",
        number: 5,
        aspect: "Penafsiran Hasil Asesmen",
        statement:
          "Guru mengolah dan menafsirkan bukti asesmen untuk mengidentifikasi capaian, minat, maupun hambatan belajar setiap anak.",
      },
      {
        code: "H06",
        number: 6,
        aspect: "Refleksi Pendidik",
        statement:
          "Guru melakukan refleksi terhadap pelaksanaan kegiatan, kendala yang muncul, serta efektivitas metode, media, dan strategi yang digunakan.",
      },
      {
        code: "H07",
        number: 7,
        aspect: "Rencana Tindak Lanjut",
        statement:
          "Hasil asesmen dan refleksi digunakan sebagai dasar merencanakan kegiatan pembelajaran selanjutnya serta memberikan dukungan sesuai kebutuhan anak.",
      },
      {
        code: "H08",
        number: 8,
        aspect: "Pemantauan Perbaikan",
        statement:
          "Guru melaksanakan tindak lanjut perbaikan pembelajaran dan memantau perkembangannya pada pertemuan berikutnya.",
      },
      {
        code: "H09",
        number: 9,
        aspect: "Penyesuaian Asesmen",
        statement:
          "Guru melaksanakan asesmen dengan mempertimbangkan karakteristik, usia, tahap perkembangan, dan kebutuhan anak.",
      },
      {
        code: "H10",
        number: 10,
        aspect: "Perkembangan Anak",
        statement:
          "Hasil pembelajaran menunjukkan perkembangan anak pada enam aspek perkembangan sesuai dengan tahap usianya.",
      },
    ],
  },
];

export const ALL_INDICATORS: IndicatorItem[] = DIMENSIONS.flatMap((dim) =>
  dim.indicators.map((ind) => ({
    ...ind,
    dimensionIndex: dim.index,
    dimensionId: dim.id,
  }))
);

export const TOTAL_INDICATORS = ALL_INDICATORS.length; // 38
export const MAX_TOTAL_SCORE = TOTAL_INDICATORS * 4; // 152

export const VALIDATION_INFO = [
  {
    role: "Validator Ahli (Dosen)",
    name: "Fadhilah Latief, S.Psi., M.Pd.",
    institution: "Universitas Muhammadiyah Makassar",
    date: "01 Desember 2026",
    result: "38 / 38 indikator dinyatakan Layak (termasuk penyempurnaan redaksi D07).",
  },
  {
    role: "Validator Praktisi (Guru PAUD)",
    name: "Wahida, S.Pd.",
    institution: "Guru Kelas Kelompok B · TK Amal Fauzan",
    date: "30 November 2026",
    result: "38 / 38 indikator dinyatakan Layak dan sesuai praktik pembelajaran PAUD.",
  },
] as const;

export function createEmptyScores(): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const ind of ALL_INDICATORS) {
    scores[ind.code] = 0;
  }
  return scores;
}

export function createEmptyEvidenceNotes(): Record<string, string> {
  const notes: Record<string, string> = {};
  for (const ind of ALL_INDICATORS) {
    notes[ind.code] = "";
  }
  return notes;
}
