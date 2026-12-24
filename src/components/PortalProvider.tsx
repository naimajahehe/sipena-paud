"use client";

import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { todayIso } from "@/lib/dates";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

interface Toast {
  id: number;
  text: string;
  tone: "success" | "error";
}

interface PortalActions {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  toast: (text: string, tone?: Toast["tone"]) => void;
  startEvaluation: () => void;
}

const PortalContext = createContext<PortalActions | null>(null);

export function usePortal(): PortalActions {
  const actions = useContext(PortalContext);
  if (!actions) throw new Error("usePortal harus dipakai di dalam PortalProvider");
  return actions;
}

export function PortalProvider({
  institution,
  children,
}: {
  institution: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextToastId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);
  const toast = useCallback(
    (text: string, tone: Toast["tone"] = "success") => {
      const id = nextToastId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      // Pesan galat tetap tampil sampai ditutup supaya sempat dibaca.
      if (tone === "success") setTimeout(() => dismiss(id), 5000);
    },
    [dismiss]
  );

  const confirmRef = useRef<HTMLDialogElement | null>(null);
  const resolveRef = useRef<((ok: boolean) => void) | null>(null);
  const [question, setQuestion] = useState<ConfirmOptions | null>(null);
  const confirm = useCallback((options: ConfirmOptions) => {
    resolveRef.current?.(false);
    setQuestion(options);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
      const dialog = confirmRef.current;
      if (!dialog) return resolve(false);
      dialog.returnValue = "";
      if (!dialog.open) dialog.showModal();
    });
  }, []);

  const createRef = useRef<HTMLDialogElement | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const startEvaluation = useCallback(() => {
    setCreateError("");
    createRef.current?.showModal();
  }, []);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    setCreating(true);
    setCreateError("");
    try {
      const res = await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaProgram: fields.get("namaProgram"),
          satuanPaud: fields.get("satuanPaud"),
          tanggalEvaluasi: todayIso(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.item?.id) {
        createRef.current?.close();
        router.push(`/evaluasi/${data.item.id}`);
      } else {
        setCreateError(data?.error || "Evaluasi belum bisa dibuat. Coba lagi.");
      }
    } catch {
      setCreateError("Koneksi terputus. Coba lagi.");
    }
    setCreating(false);
  }

  const actions = useMemo(
    () => ({ confirm, toast, startEvaluation }),
    [confirm, toast, startEvaluation]
  );

  return (
    <PortalContext.Provider value={actions}>
      {children}

      <dialog
        ref={confirmRef}
        className="dialog"
        aria-labelledby="confirm-title"
        onClose={(e) => {
          resolveRef.current?.(e.currentTarget.returnValue === "ok");
          resolveRef.current = null;
        }}
      >
        <form method="dialog">
          <h2 id="confirm-title" className="text-xl">
            {question?.title}
          </h2>
          <p className="mt-2 text-muted">{question?.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button value="" className="btn btn-secondary">
              Batal
            </button>
            <button
              value="ok"
              className={`btn ${question?.danger ? "btn-danger" : "btn-primary"}`}
            >
              {question?.confirmLabel}
            </button>
          </div>
        </form>
      </dialog>

      <dialog ref={createRef} className="dialog" aria-labelledby="create-title">
        <form onSubmit={handleCreate}>
          <h2 id="create-title" className="text-xl">
            Evaluasi baru
          </h2>
          <p className="mt-1 text-sm text-muted">Data lainnya bisa dilengkapi setelah ini.</p>
          <label htmlFor="create-program" className="mb-1.5 mt-5 block text-sm font-bold">
            Nama program atau kegiatan
          </label>
          <input
            id="create-program"
            name="namaProgram"
            required
            maxLength={200}
            autoComplete="off"
            placeholder="Contoh: Proyek Alam Sekitar"
            className="field"
          />
          <label htmlFor="create-school" className="mb-1.5 mt-4 block text-sm font-bold">
            Satuan PAUD
          </label>
          <input
            id="create-school"
            name="satuanPaud"
            required
            maxLength={200}
            defaultValue={institution}
            placeholder="Contoh: TK Negeri Pembina"
            className="field"
          />
          {createError && (
            <p role="alert" className="mt-3 text-sm font-bold text-danger">
              {createError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => createRef.current?.close()}
              className="btn btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary">
              {creating && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              Mulai menilai
            </button>
          </div>
        </form>
      </dialog>

      <div
        role="log"
        aria-label="Pemberitahuan"
        className="no-print pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end"
      >
        {toasts.map((item) => {
          const Icon = item.tone === "success" ? CheckCircle2 : AlertCircle;
          return (
            <div
              key={item.id}
              className="pointer-events-auto rounded-2xl bg-white flex max-w-md items-start gap-3 py-3 pl-4 pr-2 text-sm font-bold shadow-lg"
            >
              <Icon
                aria-hidden="true"
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  item.tone === "success" ? "text-q4" : "text-danger"
                }`}
              />
              <span className="py-0.5">{item.text}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup pemberitahuan"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-soft"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </PortalContext.Provider>
  );
}
