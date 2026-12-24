import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "Tilik · Sistem Evaluasi Pembelajaran PAUD",
  description:
    "Platform evaluasi mutu pembelajaran PAUD berbasis 38 indikator (Perencanaan, Pelaksanaan, Dukungan, dan Hasil Pembelajaran) serta modul Uji Instrumen Aiken's V & Cohen's Kappa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={nunito.variable}>
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
