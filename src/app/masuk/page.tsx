"use client";

import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { authClient } from "@/lib/auth-client";
import { safeNextPath } from "@/lib/safe-path";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = safeNextPath(searchParams.get("next"));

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
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi. Coba beberapa saat lagi.");
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
          <h1 className="text-4xl">
            Masuk ke Akun Anda
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Akses riwayat evaluasi, laporan cetak PDF, dan modul uji instrumen
            PAUD Anda.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@satuanpaud.id"
                  className="w-full rounded-xl border border-control bg-white py-3 pr-3.5 pl-10 text-sm outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-control bg-white py-3 pr-3.5 pl-10 text-sm outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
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

          <p className="mt-6 text-center text-sm">
            <Link
              href="/atur-ulang-sandi"
              className="font-semibold text-brand underline underline-offset-4"
            >
              Lupa kata sandi?
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-muted">
            Belum memiliki akun?{" "}
            <Link
              href="/daftar"
              className="font-semibold text-brand underline underline-offset-4 "
            >
              Daftar sebagai Evaluator
            </Link>
          </p>
    </AuthLayout>
  );
}

export default function MasukPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SignInForm />
    </Suspense>
  );
}
