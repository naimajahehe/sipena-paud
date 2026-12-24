# Tilik · Sistem Evaluasi Pembelajaran PAUD

Platform web berbasis **Next.js App Router + Neon Postgres + Drizzle ORM + Better Auth** untuk evaluasi mutu pembelajaran PAUD menggunakan **38 indikator** (Perencanaan, Pelaksanaan, Dukungan, dan Hasil Pembelajaran), laporan cetak PDF Kategori A–D, dasbor rekap Admin, serta modul **Uji Instrumen** (Aiken's V dengan koreksi Holm & Linear Weighted Cohen's Kappa).

## Fitur Utama
- **38 indikator yang ditelaah dua validator, dosen dan guru PAUD** (`P01–P09`, `L01–L10`, `D01–D09`, `H01–H10`, skor maksimal 152) sesuai dokumen validasi. Telaahnya kualitatif, bukan hasil uji Aiken's V.
- **Identitas & Penilaian Lengkap:** 8 field identitas evaluasi, skala 1–4, kolom Bukti/Catatan Pengamatan per indikator, catatan umum dimensi, serta auto-save ke cloud Neon Postgres.
- **Laporan Resmi Siap Cetak PDF:** Persentase ketercapaian, Kategori Mutu **A/B/C/D**, tabel rekapitulasi 4 dimensi, prioritas perbaikan, rencana tindak lanjut, dan kolom pengesahan Kepala Sekolah, Guru Kelas, & Evaluator.
- **Autentikasi & Hak Akses:** Akun **Evaluator** (riwayat & laporan privat) dan **Admin** (rekap semua satuan PAUD, ekspor CSV, manajemen peran akun). Admin pertama diaktifkan dengan kode `ADMIN_SETUP_CODE`. Pengguna yang lupa sandi meminta tautan atur ulang ke Admin.
- **Riwayat perubahan:** evaluasi yang selesai terkunci. Membukanya kembali memerlukan alasan, dan setiap perubahan tercatat di laporan.
- **Uji Instrumen (38 Indikator):** Validitas isi **Aiken's V** (3–25 ahli, nilai *p* eksak 1-sisi, koreksi Holm) dan **Cohen's Kappa berbobot linear** (2 evaluator, matriks 4×4, salin pasangan dari riwayat, impor/ekspor CSV, mode simulasi).

## Menjalankan Secara Lokal

1. Pastikan sudah login Vercel CLI dan menautkan proyek:
   ```bash
   vercel link
   vercel env pull .env.local --yes
   ```
2. Isi `ADMIN_SETUP_CODE` di `.env.local` (minimal 12 karakter, sulit ditebak).
3. Pasang dependensi dan terapkan migrasi database:
   ```bash
   npm install
   npm run db:migrate
   ```
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

5. Daftar akun, lalu buka `/aktivasi-admin` dan masukkan kode tadi untuk menjadi Admin pertama.

## Mengubah skema database
Setelah mengubah `src/db/schema.ts`, buat berkas migrasi dengan `npm run db:generate`, periksa SQL di folder `drizzle/`, lalu jalankan `npm run db:migrate`. Migrasi pertama aman untuk database lama yang dibuat dengan `drizzle-kit push`.

## Tes
```bash
npm test
```
Tes API memerlukan server yang berjalan dengan database **kosong**, jangan arahkan ke database asli:
```bash
BASE_URL=http://localhost:3000 ADMIN_SETUP_CODE=... npm run test:api
```

## Deploy ke Vercel
Jalankan migrasi dulu, karena versi baru memerlukan tabel riwayat perubahan:
```bash
npm run db:migrate
vercel --prod
```
