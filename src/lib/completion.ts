import { isIsoDate } from "./dates";
import { TOTAL_INDICATORS } from "./instrument";

interface CompletionInput {
  satuanPaud: string;
  namaProgram: string;
  namaEvaluator: string;
  tanggalEvaluasi: string;
}

/** Syarat identitas sebelum evaluasi boleh diselesaikan; kosong berarti lengkap. */
export function missingIdentity(input: CompletionInput): string[] {
  const missing: string[] = [];
  if (!input.satuanPaud.trim()) missing.push("nama satuan PAUD");
  if (!input.namaProgram.trim()) missing.push("nama program");
  if (!input.namaEvaluator.trim()) missing.push("nama evaluator");
  if (!isIsoDate(input.tanggalEvaluasi)) missing.push("tanggal evaluasi");
  return missing;
}

/** Alasan evaluasi belum bisa diselesaikan, atau null bila sudah siap. */
export function completionProblem(
  input: CompletionInput,
  answeredCount: number
): string | null {
  if (answeredCount < TOTAL_INDICATORS) {
    return `Lengkapi seluruh ${TOTAL_INDICATORS} indikator sebelum menyelesaikan evaluasi.`;
  }
  const missing = missingIdentity(input);
  return missing.length > 0 ? `Lengkapi dulu: ${missing.join(", ")}.` : null;
}
