"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ClaimAdminForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        router.push("/admin");
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error || "Aktivasi gagal. Coba lagi.");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6">
      <label htmlFor="setup-code" className="mb-1.5 block text-sm font-semibold">
        Kode aktivasi
      </label>
      <input
        id="setup-code"
        type="password"
        required
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="w-full rounded-xl border border-control bg-white px-4 py-3 outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
      />
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-full bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
      >
        {busy ? "Memeriksa…" : "Aktifkan"}
      </button>
    </form>
  );
}
