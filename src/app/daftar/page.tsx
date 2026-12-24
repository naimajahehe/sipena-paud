"use client";

import {
  ArrowRight,
  Building2,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { PasswordInput } from "@/components/PasswordInput";
import { authClient } from "@/lib/auth-client";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Kata sandi harus terdiri dari minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
        // Custom additional field registered in Better Auth server config
        ...({ institution: institution.trim() } as Record<string, string>),
      });

      if (result.error) {
        setError(
          result.error.message ||
            "Pendaftaran gagal. Pastikan email belum terdaftar."
        );
        setLoading(false);
        return;
      }

      router.push("/beranda");
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi saat mendaftar.");
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
          <h1 className="text-3xl leading-tight">
            Daftar Akun Baru
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Buat akun evaluator untuk mulai mengisi instrumen 38 indikator PAUD
            dan menyimpan hasil secara daring.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="name"
                className="mb-1 block text-sm font-bold text-ink"
              >
                Nama Lengkap Evaluator
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Wahida, S.Pd."
                  className="field pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="institution"
                className="mb-1 block text-sm font-bold text-ink"
              >
                Satuan PAUD / Instansi{" "}
                <span className="font-normal text-muted">(opsional)</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="institution"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: TK Amal Fauzan / Unismuh Makassar"
                  className="field pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-bold text-ink"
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
                  className="field pl-10"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="password"
                  className="mb-1 block text-sm font-bold text-ink"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute z-10 top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                  <PasswordInput
                    id="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    className="field pl-10"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1 block text-sm font-bold text-ink"
                >
                  Ulangi Sandi
                </label>
                <PasswordInput
                  id="confirmPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="field"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary mt-2 w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Membuat akun...</span>
                </>
              ) : (
                <>
                  <span>Daftar &amp; Masuk</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Sudah punya akun?{" "}
            <Link
              href="/masuk"
              className="font-bold text-brand underline underline-offset-4 "
            >
              Masuk di sini
            </Link>
          </p>
    </AuthLayout>
  );
}
