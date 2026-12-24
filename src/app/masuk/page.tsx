"use client";

import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { SipenaLogoMark } from "@/components/SipenaLogo";
import { authClient } from "@/lib/auth-client";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/beranda";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (result.error) {
        setError(
          result.error.message ||
            "Email atau kata sandi tidak cocok. Silakan periksa kembali."
        );
        setLoading(false);
        return;
      }
      router.push(nextUrl.startsWith("/") ? nextUrl : "/beranda");
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi. Coba beberapa saat lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#faf9f5] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2.5">
          <SipenaLogoMark className="h-10 w-10" />
          <div className="text-left">
            <div className="text-2xl font-extrabold tracking-tight text-[#1e3b32]">
              SIPENA
            </div>
            <div className="text-xs text-[#586b62]">Evaluasi Pembelajaran PAUD</div>
          </div>
        </Link>

        <div className="rounded-3xl border border-[#e2e4d9] bg-white p-7 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#1e3b32]">
            Masuk ke Akun Anda
          </h1>
          <p className="mt-1.5 text-sm text-[#586b62]">
            Akses riwayat evaluasi, laporan cetak PDF, dan modul uji instrumen
            PAUD Anda.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-semibold text-[#1e3b32]"
              >
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@satuanpaud.id"
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-[#1e3b32]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15503d] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0e3d2f] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memeriksa akun...</span>
                </>
              ) : (
                <>
                  <span>Masuk</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#586b62]">
            Belum memiliki akun?{" "}
            <Link
              href="/daftar"
              className="font-semibold text-[#15503d] underline underline-offset-4 hover:text-[#0e3d2f]"
            >
              Daftar sebagai Evaluator
            </Link>
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-[#6b7f75]">
          <Link href="/" className="hover:underline">
            ← Kembali ke halaman utama
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function MasukPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf9f5]" />}>
      <SignInForm />
    </Suspense>
  );
}
