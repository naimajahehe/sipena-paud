# SIPENA · Sistem Evaluasi Pembelajaran PAUD

Platform web berbasis **Next.js App Router + Neon Postgres + Drizzle ORM + Better Auth** untuk evaluasi mutu pembelajaran PAUD menggunakan **38 indikator tervalidasi** (Perencanaan, Pelaksanaan, Dukungan, dan Hasil Pembelajaran), laporan cetak PDF Kategori A–D, dasbor rekap Admin, serta modul **Uji Instrumen** (Aiken's V dengan koreksi Holm & Linear Weighted Cohen's Kappa).

## Fitur Utama
- **38 Indikator Tervalidasi Ahli & Praktisi PAUD** (`P01–P09`, `L01–L10`, `D01–D09`, `H01–H10`, skor maksimal 152) sesuai dokumen validasi dosen & guru PAUD.
- **Identitas & Penilaian Lengkap:** 8 field identitas evaluasi, skala 1–4, kolom Bukti/Catatan Pengamatan per indikator, catatan umum dimensi, serta auto-save ke cloud Neon Postgres.
- **Laporan Resmi Siap Cetak PDF:** Persentase ketercapaian, Kategori Mutu **A/B/C/D**, tabel rekapitulasi 4 dimensi, prioritas perbaikan, rencana tindak lanjut, dan kolom pengesahan Kepala Sekolah, Guru Kelas, & Evaluator.
- **Autentikasi & Hak Akses:** Akun **Evaluator** (riwayat & laporan privat) dan **Admin** (rekap semua satuan PAUD, ekspor CSV, manajemen peran akun). Akun pertama yang mendaftar otomatis ditetapkan sebagai **Admin**.
- **Uji Instrumen (38 Indikator):** Validitas isi **Aiken's V** (3–25 ahli, nilai *p* eksak 1-sisi, koreksi Holm) dan **Cohen's Kappa berbobot linear** (2 evaluator, matriks 4×4, salin pasangan dari riwayat, impor/ekspor CSV, mode simulasi).

## Menjalankan Secara Lokal

1. Pastikan sudah login Vercel CLI dan menautkan proyek:
   ```bash
   vercel link
   vercel env pull .env.local --yes
   ```
2. Pasang dependensi dan dorong skema ke Neon Postgres:
   ```bash
   npm install
   npm run db:push
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

## Deploy ke Vercel
```bash
vercel --prod
```
