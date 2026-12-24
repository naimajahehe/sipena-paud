"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmation) {
      setError("Kedua kata sandi belum sama.");
      return;
    }
    setState("busy");
    setError("");
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (!result.error) {
        setState("done");
        return;
      }
      setError(
        result.error.code === "INVALID_TOKEN"
          ? "Tautan ini sudah dipakai atau kedaluwarsa. Minta tautan baru ke Admin."
          : "Kata sandi belum tersimpan. Coba lagi."
      );
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    }
    setState("idle");
  }

  if (state === "done") {
    return (
      <div className="mt-6">
        <p role="status" className="font-semibold">
          Kata sandi baru sudah tersimpan.
        </p>
        <Link
          href="/masuk"
          className="mt-4 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-deep"
        >
          Masuk
        </Link>
      </div>
    );
  }

  const fields = [
    { id: "new-password", label: "Kata sandi baru", value: password, set: setPassword },
    { id: "confirm-password", label: "Ulangi kata sandi", value: confirmation, set: setConfirmation },
  ];
  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {fields.map((field) => (
        <div key={field.id}>
          <label htmlFor={field.id} className="mb-1.5 block text-sm font-semibold">
            {field.label}
          </label>
          <input
            id={field.id}
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={field.value}
            onChange={(e) => field.set(e.target.value)}
            placeholder="Minimal 8 karakter"
            className="w-full rounded-xl border border-control bg-white px-4 py-3 outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "busy"}
        className="w-full rounded-full bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-deep disabled:opacity-60"
      >
        {state === "busy" ? "Menyimpan…" : "Simpan kata sandi"}
      </button>
    </form>
  );
}
