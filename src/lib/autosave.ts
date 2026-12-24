import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Antrean simpan otomatis.
 *
 * Antrean hidup di luar komponen React supaya isian tidak hilang ketika
 * pengguna berpindah halaman sebelum jeda simpan selesai. Untuk tiap kunci
 * hanya ada satu permintaan yang berjalan, sehingga data lama tidak pernah
 * tiba setelah data baru.
 */

export type SaveStatus = "saved" | "pending" | "saving" | "error";

export type SaveResult =
  | { ok: true; savedAt?: string }
  | { ok: false; error: string; retryable: boolean };

export interface SaveOptions {
  /** True ketika halaman sedang ditutup dan permintaan harus tetap terkirim. */
  leaving: boolean;
}

export type SaveFn<T> = (payload: T, options: SaveOptions) => Promise<SaveResult>;

export interface SaveSnapshot {
  status: SaveStatus;
  error: string;
}

const INITIAL: SaveSnapshot = { status: "saved", error: "" };

export class AutosaveQueue<T> {
  latest: T | null = null;
  savedAt = 0;
  snapshot: SaveSnapshot = INITIAL;

  private version = 0;
  private savedVersion = 0;
  private running: Promise<boolean> | null = null;
  private flushRequested = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<() => void>();

  constructor(
    private save: SaveFn<T>,
    private delay = 650,
    private retryDelay = 5000
  ) {}

  get isDirty() {
    return this.savedVersion < this.version;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  edit(payload: T) {
    this.latest = payload;
    this.version++;
    if (!this.running) this.update("pending");
    this.schedule(this.delay);
  }

  /** Simpan sekarang juga. Hasil `true` berarti semua isian sudah di server. */
  flush(): Promise<boolean> {
    this.clearTimer();
    if (this.running) {
      this.flushRequested = true;
      return this.running;
    }
    if (!this.isDirty) return Promise.resolve(true);
    this.running = this.run();
    return this.running;
  }

  /** Dipakai saat tab ditutup: kirim isian terakhir tanpa menunggu jawaban. */
  sendBeforeLeaving() {
    if (this.isDirty && this.latest !== null) {
      void this.save(this.latest, { leaving: true }).catch(() => {});
    }
  }

  dispose() {
    this.clearTimer();
    this.savedVersion = this.version;
    this.latest = null;
  }

  private async run(): Promise<boolean> {
    while (this.isDirty && this.latest !== null) {
      const sending = this.version;
      this.flushRequested = false;
      this.update("saving");

      let result: SaveResult;
      try {
        result = await this.save(this.latest, { leaving: false });
      } catch {
        result = {
          ok: false,
          error: "Koneksi terputus. Isian Anda belum tersimpan.",
          retryable: true,
        };
      }

      if (!result.ok) {
        this.running = null;
        if (!this.isDirty) return true;
        this.update("error", result.error);
        if (result.retryable) this.schedule(this.retryDelay);
        return false;
      }

      this.savedVersion = Math.max(this.savedVersion, sending);
      if (result.savedAt) this.savedAt = Date.parse(result.savedAt) || this.savedAt;

      if (this.isDirty && !this.flushRequested) {
        // Pengguna masih mengetik; biarkan jeda berikutnya yang menyimpan.
        this.running = null;
        this.update("pending");
        if (!this.timer) this.schedule(this.delay);
        return false;
      }
    }
    this.running = null;
    this.update("saved");
    return true;
  }

  private schedule(ms: number) {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, ms);
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private update(status: SaveStatus, error = "") {
    if (this.snapshot.status === status && this.snapshot.error === error) return;
    this.snapshot = { status, error };
    this.listeners.forEach((listener) => listener());
    notifyGlobal();
  }
}

/* ---------- Daftar antrean di tab ini ---------- */

export const evaluationQueueKey = (id: string) => `evaluasi:${id}`;
export const labQueueKey = (mode: "aiken" | "kappa") => `lab:${mode}`;

const queues = new Map<string, AutosaveQueue<any>>();
const globalListeners = new Set<() => void>();
let failedKeys: string[] = [];
const NO_KEYS: string[] = [];
let windowBound = false;

function notifyGlobal() {
  const next = [...queues]
    .filter(([, queue]) => queue.snapshot.status === "error")
    .map(([key]) => key);
  if (next.join("|") === failedKeys.join("|")) return;
  failedKeys = next;
  globalListeners.forEach((listener) => listener());
}

function bindWindow() {
  if (windowBound || typeof window === "undefined") return;
  windowBound = true;
  const anyDirty = () => [...queues.values()].some((queue) => queue.isDirty);

  window.addEventListener("beforeunload", (event) => {
    if (!anyDirty()) return;
    void flushAllAutosaves();
    event.preventDefault();
  });
  window.addEventListener("pagehide", () => {
    queues.forEach((queue) => queue.sendBeforeLeaving());
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushAllAutosaves();
  });
  window.addEventListener("online", () => void flushAllAutosaves());
}

function getQueue<T>(key: string, save: SaveFn<T>): AutosaveQueue<T> {
  const existing = queues.get(key);
  if (existing) return existing;
  const queue = new AutosaveQueue<T>(save);
  // Di server, antrean tidak boleh dibagi antarpengguna.
  if (typeof window !== "undefined") {
    queues.set(key, queue);
    bindWindow();
  }
  return queue;
}

export async function flushAllAutosaves(): Promise<boolean> {
  const results = await Promise.all([...queues.values()].map((q) => q.flush()));
  return results.every(Boolean);
}

export function discardAutosave(key: string) {
  queues.get(key)?.dispose();
  queues.delete(key);
  notifyGlobal();
}

export function discardAllAutosaves() {
  [...queues.keys()].forEach(discardAutosave);
}

/**
 * Isian di memori yang lebih baru daripada data dari server, misalnya ketika
 * pengguna kembali ke formulir sebelum penyimpanan selesai.
 */
export function getNewerLocalCopy<T>(
  key: string,
  serverUpdatedAt?: string | Date | null
): T | null {
  const queue = queues.get(key);
  if (!queue || queue.latest === null) return null;
  const serverTime = serverUpdatedAt ? new Date(serverUpdatedAt).getTime() : 0;
  return queue.isDirty || queue.savedAt > serverTime ? (queue.latest as T) : null;
}

/* ---------- Hook ---------- */

export function useAutosave<T>(key: string, save: SaveFn<T>, onLateSave?: () => void) {
  const queueRef = useRef<{ key: string; queue: AutosaveQueue<T> } | null>(null);
  if (queueRef.current?.key !== key) {
    queueRef.current = { key, queue: getQueue(key, save) };
  }
  const queue = queueRef.current.queue;

  const snapshot = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    () => INITIAL
  );

  const lateSaveRef = useRef(onLateSave);
  useEffect(() => {
    lateSaveRef.current = onLateSave;
  });

  useEffect(
    () => () => {
      if (!queue.isDirty) return;
      void queue.flush().then((ok) => {
        if (ok) lateSaveRef.current?.();
      });
    },
    [queue]
  );

  const edit = useCallback((payload: T) => queue.edit(payload), [queue]);
  const flush = useCallback(() => queue.flush(), [queue]);

  return { ...snapshot, edit, flush };
}

/** Kunci antrean yang gagal tersimpan, untuk peringatan di seluruh portal. */
export function useFailedAutosaves(): string[] {
  return useSyncExternalStore(
    (listener) => {
      globalListeners.add(listener);
      return () => {
        globalListeners.delete(listener);
      };
    },
    () => failedKeys,
    () => NO_KEYS
  );
}

/* ---------- Pengiriman JSON ---------- */

// Batas browser untuk `keepalive` adalah 64 KB.
const KEEPALIVE_LIMIT = 60_000;

export async function sendJson(
  url: string,
  method: "PATCH" | "PUT",
  payload: unknown,
  { leaving }: SaveOptions
): Promise<SaveResult> {
  const body = JSON.stringify(payload);
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: leaving && new Blob([body]).size < KEEPALIVE_LIMIT,
  });
  const data = await response.json().catch(() => null);
  if (response.ok) {
    return { ok: true, savedAt: data?.updatedAt ?? data?.item?.updatedAt };
  }
  return {
    ok: false,
    error:
      response.status === 401
        ? "Sesi Anda berakhir. Masuk lagi di tab lain, lalu tekan Coba lagi."
        : data?.error || "Server gagal menyimpan. Isian Anda belum tersimpan.",
    retryable: response.status >= 500 || response.status === 429,
  };
}
