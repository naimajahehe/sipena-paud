"use client";

import {
  BookOpen,
  FlaskConical,
  History,
  Home,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  discardAllAutosaves,
  flushAllAutosaves,
  useFailedAutosaves,
} from "@/lib/autosave";
import type { SessionUser } from "@/lib/session";
import { NewEvaluationButton } from "./NewEvaluationButton";
import { SipenaLogoMark } from "./SipenaLogo";

interface AppShellProps {
  user: SessionUser;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  // Halaman formulir sudah menampilkan status simpannya sendiri.
  const failedElsewhere = useFailedAutosaves().filter((key) =>
    key.startsWith("lab:")
      ? pathname !== "/uji-instrumen"
      : pathname !== `/evaluasi/${key.slice("evaluasi:".length)}`
  );

  const navItems = [
    { href: "/beranda", label: "Beranda", icon: Home },
    { href: "/riwayat", label: "Riwayat", icon: History },
    { href: "/uji-instrumen", label: "Uji Instrumen", icon: FlaskConical },
    { href: "/panduan", label: "Panduan", icon: BookOpen },
    ...(user.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const saved = await flushAllAutosaves();
      if (
        !saved &&
        !confirm("Ada isian yang belum tersimpan dan akan hilang. Tetap keluar?")
      ) {
        return;
      }
      await authClient.signOut();
      discardAllAutosaves();
      router.push("/masuk");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#1e3b32]">
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#e2e4d9] bg-[#fffefa] px-4 py-6 lg:flex">
        <Link href="/beranda" className="flex items-center gap-2.5 px-2">
          <SipenaLogoMark className="h-10 w-10 shrink-0" />
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[#1e3b32]">
              SIPENA
            </div>
            <div className="text-[11px] font-medium text-[#586b62]">
              Evaluasi PAUD · 38 Indikator
            </div>
          </div>
        </Link>

        <nav className="mt-6 flex flex-col gap-1.5" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                  active
                    ? "bg-[#e1ede1] font-bold text-[#15503d]"
                    : "font-medium text-[#51645b] hover:bg-[#eef3ec] hover:text-[#1e3b32]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-5">
          <NewEvaluationButton className="w-full" />
        </div>

        <div className="mt-auto border-t border-[#e2e4d9] pt-4">
          <div className="mb-3 rounded-xl bg-[#f4f7f2] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-[#1e3b32]">
                {user.name}
              </span>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  user.role === "admin"
                    ? "bg-[#fae8bc] text-[#784812]"
                    : "bg-[#dff0e5] text-[#15503d]"
                }`}
              >
                {user.role === "admin" ? "Admin" : "Evaluator"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#586b62]">{user.email}</p>
            {user.institution && (
              <p className="mt-1 truncate text-xs font-medium text-[#3b5549]">
                {user.institution}
              </p>
            )}
            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#2d6d50]">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>Cloud Neon Postgres</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dfe4d9] bg-white px-3 py-2 text-xs font-semibold text-[#586b62] transition hover:bg-[#fff3ec] hover:text-[#973f22]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{signingOut ? "Keluar..." : "Keluar Akun"}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-[#e2e4d9] bg-[#fffefa]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/beranda" className="flex items-center gap-2">
          <SipenaLogoMark className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-tight text-[#1e3b32]">
            SIPENA
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <NewEvaluationButton label="Baru" variant="compact" />
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Keluar akun"
            className="rounded-xl border border-[#e2e4d9] bg-white p-2 text-[#586b62] hover:bg-[#fff3ec] hover:text-[#973f22]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:ml-60 lg:px-10 lg:pb-12 lg:pt-8">
        {failedElsewhere.length > 0 && (
          <div
            role="alert"
            className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <span>
              Isian terakhir Anda belum tersimpan. Jangan tutup tab ini.
            </span>
            <span className="flex gap-2">
              <Link
                href={
                  failedElsewhere[0].startsWith("lab:")
                    ? "/uji-instrumen"
                    : `/evaluasi/${failedElsewhere[0].slice("evaluasi:".length)}`
                }
                className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-rose-200"
              >
                Buka isian
              </Link>
              <button
                type="button"
                onClick={() => void flushAllAutosaves()}
                className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white hover:bg-rose-800"
              >
                Coba lagi
              </button>
            </span>
          </div>
        )}
        {children}
        <footer className="no-print mt-12 border-t border-[#e2e4d9] pt-5 text-center text-xs text-[#66786e]">
          SIPENA · Sistem Evaluasi Pembelajaran PAUD · 38 Indikator Tervalidasi Ahli &amp; Praktisi
        </footer>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi seluler"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid border-t border-[#e2e4d9] bg-[#fffefa] px-1 py-1.5 lg:hidden"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] transition ${
                active
                  ? "bg-[#e1ede1] font-bold text-[#15503d]"
                  : "font-medium text-[#586b62]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
