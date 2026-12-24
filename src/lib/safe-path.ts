/**
 * Tujuan setelah masuk hanya boleh halaman di situs ini. "//situs-lain" dan
 * "/\situs-lain" dibaca peramban sebagai alamat luar, jadi ditolak.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/beranda") {
  if (!next || !next.startsWith("/")) return fallback;
  const origin = "http://internal.invalid";
  try {
    const url = new URL(next, origin);
    return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}
