import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/AuthLayout";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

// Token di alamat halaman tidak boleh ikut terkirim ke situs lain.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

export default async function AturUlangSandiPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthLayout>
      {typeof token === "string" && token ? (
        <>
          <h1 className="text-4xl">Buat kata sandi baru</h1>
          <p className="mt-3 text-muted">
            Setelah disimpan, semua perangkat yang memakai akun ini perlu masuk
            lagi.
          </p>
          <ResetPasswordForm token={token} />
        </>
      ) : (
        <>
          <h1 className="text-4xl">Lupa kata sandi</h1>
          <p className="mt-3 leading-relaxed text-muted">
            Hubungi Admin aplikasi ini dan minta tautan atur ulang sandi. Tautannya
            berlaku 24 jam dan hanya bisa dipakai sekali.
          </p>
          <Link
            href="/masuk"
            className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-deep"
          >
            Kembali ke halaman masuk
          </Link>
        </>
      )}
    </AuthLayout>
  );
}
