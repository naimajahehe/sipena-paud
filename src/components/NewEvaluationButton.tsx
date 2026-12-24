"use client";

import { ArrowRight, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Props {
  label?: string;
  variant?: "primary" | "hero" | "compact";
  className?: string;
}

export function NewEvaluationButton({
  label = "Evaluasi baru",
  variant = "primary",
  className = "",
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data?.item?.id) {
        alert(data?.error || "Gagal membuat evaluasi baru.");
        setLoading(false);
        return;
      }
      router.push(`/evaluasi/${data.item.id}`);
    } catch {
      alert("Terjadi gangguan koneksi saat membuat evaluasi.");
      setLoading(false);
    }
  }

  const base =
    variant === "hero"
      ? "inline-flex items-center justify-center gap-3 rounded-xl bg-[#15503d] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e3d2f] disabled:opacity-60"
      : variant === "compact"
        ? "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#15503d] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0e3d2f] disabled:opacity-60"
        : "inline-flex items-center justify-center gap-2 rounded-xl bg-[#15503d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0e3d2f] disabled:opacity-60";

  return (
    <button
      type="button"
      onClick={handleCreate}
      disabled={loading}
      className={`${base} ${className}`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : variant === "hero" ? null : (
        <Plus className="h-4 w-4" />
      )}
      <span>{loading ? "Menyiapkan..." : label}</span>
      {variant === "hero" && !loading && <ArrowRight className="h-4 w-4" />}
    </button>
  );
}
