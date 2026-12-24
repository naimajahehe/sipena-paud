"use client";

import {
  BookOpen,
  ChevronDown,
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
          active ? "bg-soft text-brand" : "text-muted hover:bg-mist hover:text-ink"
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
    <div className="min-h-screen lg:pl-60 print:pl-0">
      {/* Bilah atas dan menu samping satu warna tanpa garis, sehingga terlihat sebagai satu bingkai. */}
      <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6 lg:-ml-60 lg:border-0 lg:pl-5 lg:pr-8">
        <Link href="/beranda" className="flex items-center gap-2.5">
          <LogoMark className="h-10 w-10 shrink-0 rounded-[11px] ring-1 ring-line" />
          <span className="text-2xl font-extrabold">Tilik</span>
        </Link>
        <div className="flex items-center gap-3">
          <NewEvaluationButton className="btn btn-primary hidden lg:inline-flex" />
          <button
            type="button"
            popoverTarget="menu-akun"
            aria-label="Menu akun"
            className="flex items-center gap-2.5 rounded-full text-left leading-tight lg:rounded-xl lg:px-2 lg:py-1 lg:hover:bg-mist"
          >
            <Avatar name={user.name} />
            <span className="hidden lg:block">
              <span className="block max-w-44 truncate text-sm font-bold">{user.name}</span>
              <span className="block text-xs text-muted">{roleLabel}</span>
            </span>
            <ChevronDown aria-hidden="true" className="hidden h-4 w-4 text-muted lg:block" />
          </button>
        </div>
      </header>

      <aside className="no-print fixed bottom-0 left-0 top-16 z-20 hidden w-60 overflow-y-auto bg-white px-3 py-4 lg:block">
        <nav className="space-y-1" aria-label="Navigasi utama">
          {mainItems.map(renderSideLink)}
          {adminItems.length > 0 && (
            <div className="mt-4 border-t border-line pt-4">{adminItems.map(renderSideLink)}</div>
          )}
        </nav>
      </aside>
      {/* Sudut melengkung panel isi; tetap di tempat saat halaman digulir. */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed left-60 top-16 z-20 hidden h-6 w-6 bg-[radial-gradient(circle_at_100%_100%,transparent_1.5rem,white_1.5rem)] lg:block"
      />

      <div
        ref={menuRef}
        id="menu-akun"
        popover="auto"
        className="fixed inset-auto right-3 top-[4.25rem] m-0 w-64 lg:right-8 rounded-2xl border border-line bg-white p-2 text-ink shadow-xl"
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
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-bold hover:bg-soft lg:hidden"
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
