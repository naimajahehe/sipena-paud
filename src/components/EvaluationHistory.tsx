"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { EvaluationAction, EvaluationEventRecord } from "@/db/schema";

const ACTION_LABEL: Record<EvaluationAction, string> = {
  completed: "Diselesaikan",
  reopened: "Dibuka kembali",
  recommendation: "Rekomendasi diubah",
  edited_by_admin: "Isian diubah Admin",
};

export function EvaluationHistory({ events }: { events: EvaluationEventRecord[] }) {
  if (events.length === 0) return null;
  return (
    <section className="no-print card p-6">
      <h2 className="text-xl">Riwayat perubahan</h2>
      <ol className="mt-3 divide-y divide-line text-sm">
        {events.map((event) => (
          <li key={event.id} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[12rem_1fr]">
            <time
              dateTime={event.createdAt.toISOString()}
              className="tabular-nums text-muted"
              suppressHydrationWarning
            >
              {event.createdAt.toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
            <div>
              <p className="font-bold">
                {ACTION_LABEL[event.action]} oleh {event.actorName}
              </p>
              {event.detail && <p className="text-muted">{event.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ReopenEvaluation({ id, onCancel }: { id: string; onCancel: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useEffect(() => dialogRef.current?.showModal(), []);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/evaluations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "draft", reason }),
      });
      if (res.ok) {
        router.push(`/evaluasi/${id}`);
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error || "Evaluasi belum bisa dibuka. Coba lagi.");
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    }
    setBusy(false);
  }

  return (
    <dialog ref={dialogRef} onClose={onCancel} aria-labelledby="reopen-title" className="dialog no-print">
    <form onSubmit={handleSubmit}>
      <h2 id="reopen-title" className="text-xl">Buka kembali untuk diubah</h2>
      <p className="mt-2 text-sm text-muted">
        Laporan kembali menjadi draf sampai Anda menyelesaikannya lagi. Alasan ini
        tercatat di riwayat perubahan.
      </p>
      <label htmlFor="reopen-reason" className="mb-1.5 mt-4 block text-sm font-bold">
        Alasan
      </label>
      <textarea
        id="reopen-reason"
        required
        minLength={5}
        maxLength={500}
        rows={2}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Contoh: skor P03 salah dimasukkan"
        className="field"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="btn btn-secondary"
        >
          Batal
        </button>
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy ? "Membuka…" : "Buka kembali"}
        </button>
      </div>
    </form>
    </dialog>
  );
}
