/**
 * Sel CSV berpemisah titik koma. Teks yang diawali =, +, -, @, atau tab diberi
 * tanda kutip tunggal agar Excel tidak menjalankannya sebagai rumus.
 */
export function csvCell(value: unknown): string {
  let text = String(value ?? "").replace(/\r?\n|\r/g, " ");
  if (typeof value === "string" && /^\s*[=+\-@\t]/.test(text)) text = `'${text}`;
  return /[;"\t,]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
