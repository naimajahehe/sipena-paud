"use client";

import {
  ArrowRight,
  Building2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SipenaLogoMark } from "@/components/SipenaLogo";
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
  const [isFirstAccount, setIsFirstAccount] = useState(false);

  useEffect(() => {
    fetch("/api/bootstrap-status")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.hasUsers === false) {
          setIsFirstAccount(true);
        }
      })
      .catch(() => {});
  }, []);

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
    <div className="flex min-h-screen flex-col justify-center bg-[#faf9f5] px-4 py-10">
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
            Daftar Akun Baru
          </h1>
          <p className="mt-1.5 text-sm text-[#586b62]">
            Buat akun evaluator untuk mulai mengisi instrumen 38 indikator PAUD
            dan menyimpan hasil secara daring.
          </p>

          {isFirstAccount && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <strong>Pengaturan Awal:</strong> Belum ada akun terdaftar. Akun
                pertama yang Anda daftarkan akan otomatis menjadi{" "}
                <strong>Admin SIPENA</strong> (dapat melihat rekap seluruh
                lembaga dan mengelola peran akun lain).
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="name"
                className="mb-1 block text-sm font-semibold text-[#1e3b32]"
              >
                Nama Lengkap Evaluator
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Wahida, S.Pd."
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="institution"
                className="mb-1 block text-sm font-semibold text-[#1e3b32]"
              >
                Satuan PAUD / Instansi{" "}
                <span className="font-normal text-[#6b7f75]">(opsional)</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
                <input
                  id="institution"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: TK Amal Fauzan / Unismuh Makassar"
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-semibold text-[#1e3b32]"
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="password"
                  className="mb-1 block text-sm font-semibold text-[#1e3b32]"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b7f75]" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] py-2.5 pr-3 pl-10 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1 block text-sm font-semibold text-[#1e3b32]"
                >
                  Ulangi Sandi
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full rounded-xl border border-[#ccdace] bg-[#fafbf9] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15503d] focus:ring-2 focus:ring-[#15503d]/20"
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

          <p className="mt-6 text-center text-sm text-[#586b62]">
            Sudah punya akun?{" "}
            <Link
              href="/masuk"
              className="font-semibold text-[#15503d] underline underline-offset-4 hover:text-[#0e3d2f]"
            >
              Masuk di sini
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
