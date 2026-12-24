"use client";

import { AlertCircle, Check, Loader2, PenLine } from "lucide-react";
import type { SaveStatus as Status } from "@/lib/autosave";

const VIEW = {
  saved: { icon: Check, label: "Tersimpan", className: "text-emerald-800" },
  pending: { icon: PenLine, label: "Belum tersimpan", className: "text-amber-900" },
  saving: { icon: Loader2, label: "Menyimpan…", className: "text-[#3c564a]" },
  error: { icon: AlertCircle, label: "Gagal tersimpan", className: "text-rose-800" },
} as const;

export function SaveStatus({
  status,
  onRetry,
}: {
  status: Status;
  onRetry: () => void;
}) {
  const { icon: Icon, label, className } = VIEW[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span role="status" className={`inline-flex items-center gap-1.5 ${className}`}>
        <Icon
          aria-hidden="true"
          className={`h-4 w-4 ${status === "saving" ? "animate-spin" : ""}`}
        />
        <span>{label}</span>
      </span>
      {status === "error" && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
        >
          Coba lagi
        </button>
      )}
    </span>
  );
}
