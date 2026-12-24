"use client";

import {
  BookOpen,
  FlaskConical,
  History,
  Home,
  LogOut,
  Plus,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  discardAllAutosaves,
  flushAllAutosaves,
  useFailedAutosaves,
} from "@/lib/autosave";
import type { SessionUser } from "@/lib/session";
import { LogoMark } from "./BrandArt";
import { NewEvaluationButton } from "./NewEvaluationButton";
import { usePortal } from "./PortalProvider";

interface AppShellProps {
  user: SessionUser;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: typeof Home;
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-sm font-extrabold text-sun-ink"
    >
      {initials}
    </span>
  );
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { confirm, startEvaluation } = usePortal();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Halaman formulir sudah menampilkan status simpannya sendiri.
  const failedElsewhere = useFailedAutosaves().filter((key) =>
    key.startsWith("lab:")
      ? pathname !== "/uji-instrumen"
      : pathname !== `/evaluasi/${key.slice("evaluasi:".length)}`
  );

  const mainItems: NavItem[] = [
    { href: "/beranda", label: "Beranda", icon: Home },
    { href: "/riwayat", label: "Riwayat", icon: History },
    { href: "/uji-instrumen", label: "Uji instrumen", shortLabel: "Uji", icon: FlaskConical },
    { href: "/panduan", label: "Panduan", icon: BookOpen },
  ];
  const adminItems: NavItem[] =
    user.role === "admin" ? [{ href: "/admin", label: "Rekap Admin", icon: ShieldCheck }] : [];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const saved = await flushAllAutosaves();
      if (
        !saved &&
        !(await confirm({
          title: "Tetap keluar?",
          message: "Ada isian yang belum tersimpan dan akan hilang.",
          confirmLabel: "Keluar",
          danger: true,
        }))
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

  const roleLabel = user.role === "admin" ? "Admin" : "Evaluator";
  const renderSideLink = (item: NavItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-bold transition ${
          active ? "bg-white text-side" : "text-white/80 hover:bg-side-soft hover:text-white"
        }`}
      >
        <item.icon aria-hidden="true" className="h-5 w-5" />
        {item.label}
      </Link>
    );
  };

  const renderTab = (item: NavItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs ${
          active ? "bg-soft font-extrabold text-brand" : "font-semibold text-muted"
        }`}
      >
        <item.icon aria-hidden="true" className="h-5 w-5" />
        {item.shortLabel ?? item.label}
      </Link>
    );
  };

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-side p-4 text-white lg:flex">
        <Link href="/beranda" className="flex items-center gap-3 rounded-xl px-2 py-1">
          <LogoMark className="h-10 w-10 shrink-0" />
          <span className="leading-tight">
            <span className="block text-xl font-extrabold">Tilik</span>
            <span className="block text-xs text-white/75">Evaluasi PAUD</span>
          </span>
        </Link>

        <NewEvaluationButton className="btn mt-6 bg-sun text-sun-ink hover:brightness-95" />

        <nav className="mt-6 space-y-1" aria-label="Navigasi utama">
          {mainItems.map(renderSideLink)}
          {adminItems.length > 0 && (
            <div className="mt-4 border-t border-white/15 pt-4">{adminItems.map(renderSideLink)}</div>
          )}
        </nav>

        <div className="mt-auto flex items-center gap-3 border-t border-white/15 pt-4">
          <Avatar name={user.name} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate font-bold">{user.name}</div>
            <div className="text-xs text-white/75">{roleLabel}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Keluar akun"
            title="Keluar akun"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/80 hover:bg-side-soft hover:text-white disabled:opacity-60"
          >
            <LogOut aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </aside>

      <header className="no-print sticky top-0 z-30 flex items-center justify-between bg-side px-4 py-2.5 text-white lg:hidden">
        <Link href="/beranda" className="flex items-center gap-2.5">
          <LogoMark className="h-9 w-9" />
          <span className="text-xl font-extrabold">Tilik</span>
        </Link>
        <button
          type="button"
          popoverTarget="menu-akun"
          aria-label="Menu akun"
          className="rounded-full"
        >
          <Avatar name={user.name} />
        </button>
      </header>
      <div
        ref={menuRef}
        id="menu-akun"
        popover="auto"
        className="fixed inset-auto right-3 top-16 m-0 w-64 rounded-2xl border border-line bg-white p-2 text-ink shadow-xl"
      >
        <div className="border-b border-line px-3 pb-3 pt-2 leading-tight">
          <div className="truncate font-bold">{user.name}</div>
          <div className="truncate text-sm text-muted">{user.email}</div>
        </div>
        <div className="pt-2">
          {adminItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => menuRef.current?.hidePopover()}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-bold hover:bg-soft"
            >
              <item.icon aria-hidden="true" className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-bold hover:bg-soft"
          >
            <LogOut aria-hidden="true" className="h-5 w-5" />
            Keluar
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8 print:max-w-none print:p-0">
        {failedElsewhere.length > 0 && (
          <div
            role="alert"
            className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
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
                className="btn btn-sm btn-secondary"
              >
                Buka isian
              </Link>
              <button
                type="button"
                onClick={() => void flushAllAutosaves()}
                className="btn btn-sm btn-danger"
              >
                Coba lagi
              </button>
            </span>
          </div>
        )}
        {children}
      </main>

      <nav
        aria-label="Navigasi seluler"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-end border-t border-line bg-white px-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
      >
        {mainItems.slice(0, 2).map(renderTab)}
        <button
          type="button"
          onClick={startEvaluation}
          className="flex flex-col items-center gap-0.5 text-xs font-bold text-brand"
        >
          <span className="-mt-6 grid h-13 w-13 place-items-center rounded-full border-4 border-white bg-brand text-white shadow-md">
            <Plus aria-hidden="true" className="h-6 w-6" />
          </span>
          Baru
        </button>
        {mainItems.slice(2).map(renderTab)}
      </nav>
    </div>
  );
}
