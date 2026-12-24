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

  const navItems: {
    href: string;
    label: string;
    shortLabel?: string;
    icon: typeof Home;
  }[] = [
    { href: "/beranda", label: "Beranda", icon: Home },
    { href: "/riwayat", label: "Riwayat", icon: History },
    { href: "/uji-instrumen", label: "Uji instrumen", shortLabel: "Uji", icon: FlaskConical },
    { href: "/panduan", label: "Panduan", icon: BookOpen },
    ...(user.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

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

  // Formulir pengisian memakai seluruh layar tanpa menu.
  if (/^\/evaluasi\/[^/]+$/.test(pathname)) return <>{children}</>;

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link href="/beranda" className="flex items-center gap-2.5">
            <SipenaLogoMark className="h-9 w-9 shrink-0" />
            <span className="font-display text-xl">SIPENA</span>
          </Link>

          <nav className="hidden gap-1 lg:flex" aria-label="Navigasi utama">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive(item.href)
                    ? "bg-white text-ink"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right leading-tight xl:block">
              <div className="max-w-44 truncate text-sm font-semibold">{user.name}</div>
              <div className="text-xs text-white/75">
                {user.role === "admin" ? "Admin" : "Evaluator"}
              </div>
            </div>
            <NewEvaluationButton label="Evaluasi baru" variant="compact" />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Keluar akun"
              title="Keluar akun"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/85 hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              <LogOut aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative isolate">
        <div
          aria-hidden="true"
          className={`no-print absolute inset-x-0 top-0 -z-10 overflow-hidden bg-sky ${
            pathname === "/beranda" ? "h-[420px] sm:h-[330px]" : "h-52"
          }`}
        >
          <svg
            viewBox="0 0 1200 60"
            preserveAspectRatio="none"
            className="absolute inset-x-0 -bottom-px h-12 w-full"
          >
            <path d="M0 44Q300 0 640 32T1200 16V60H0Z" fill="var(--color-ground)" />
          </svg>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-28 pt-7 sm:px-6 lg:pb-14 lg:pt-10 print:max-w-none print:p-0">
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
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi seluler"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-white px-1 py-1.5 lg:hidden"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs ${
                isActive(item.href) ? "bg-soft font-bold text-ink" : "font-medium text-muted"
              }`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
              <span>{item.shortLabel ?? item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
