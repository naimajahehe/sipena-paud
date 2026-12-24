"use client";

import { AlertCircle, Check, Loader2, PenLine } from "lucide-react";
import type { SaveStatus as Status } from "@/lib/autosave";

const VIEW = {
  saved: { icon: Check, label: "Tersimpan", className: "text-muted" },
  pending: { icon: PenLine, label: "Belum tersimpan", className: "text-sun-ink" },
  saving: { icon: Loader2, label: "Menyimpan…", className: "text-muted" },
  error: { icon: AlertCircle, label: "Gagal tersimpan", className: "text-danger" },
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
          className="rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Coba lagi
        </button>
      )}
    </span>
  );
}
