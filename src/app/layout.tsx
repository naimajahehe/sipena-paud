import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Young_Serif } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});
const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-young-serif",
});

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
    <html lang="id" className={`${jakarta.variable} ${youngSerif.variable}`}>
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
