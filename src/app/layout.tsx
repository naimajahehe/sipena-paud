import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIPENA · Sistem Evaluasi Pembelajaran PAUD",
  description:
    "Platform evaluasi mutu pembelajaran PAUD berbasis 38 indikator tervalidasi (Perencanaan, Pelaksanaan, Dukungan, dan Hasil Pembelajaran) serta modul Uji Instrumen Aiken's V & Cohen's Kappa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#faf9f5] text-[#1e3b32] antialiased">
        {children}
      </body>
    </html>
  );
}
