import {
  ALL_INDICATORS,
  DIMENSIONS,
  MAX_TOTAL_SCORE,
  TOTAL_INDICATORS,
} from "./instrument";

export type CategoryCode = "A" | "B" | "C" | "D";

export interface QualityCategory {
  code: CategoryCode;
  title: string;
  shortLabel: string;
  rangeLabel: string;
  badgeClass: string;
  description: string;
}

export const QUALITY_CATEGORIES: Record<CategoryCode, QualityCategory> = {
  A: {
    code: "A",
    title: "Kategori A (Sangat Baik / Mandiri)",
    shortLabel: "Sangat Baik / Mandiri",
    rangeLabel: "86% – 100%",
    badgeClass: "bg-q4-soft text-q4-ink border-q4-soft",
    description:
      "Program pembelajaran berjalan sangat sistematis, efektif, holistik, dan dapat menjadi praktik baik rujukan.",
  },
  B: {
    code: "B",
    title: "Kategori B (Baik / Berkembang)",
    shortLabel: "Baik / Berkembang",
    rangeLabel: "71% – < 86%",
    badgeClass: "bg-q3-soft text-q3-ink border-q3-soft",
    description:
      "Program pembelajaran berjalan baik dan konsisten pada sebagian besar indikator, dengan beberapa ruang penguatan.",
  },
  C: {
    code: "C",
    title: "Kategori C (Cukup / Rintisan)",
    shortLabel: "Cukup / Rintisan",
    rangeLabel: "56% – < 71%",
    badgeClass: "bg-q2-soft text-q2-ink border-q2-soft",
    description:
      "Program pembelajaran sudah berjalan namun masih memerlukan perbaikan terarah pada beberapa dimensi.",
  },
  D: {
    code: "D",
    title: "Kategori D (Perlu Pendampingan Khusus)",
    shortLabel: "Perlu Pendampingan Khusus",
    rangeLabel: "< 56%",
    badgeClass: "bg-q1-soft text-q1-ink border-q1-soft",
    description:
      "Program pembelajaran memerlukan pendampingan intensif dan perbaikan menyeluruh sejak perencanaan hingga evaluasi.",
  },
};

export function getQualityCategory(percentage: number): QualityCategory {
  if (percentage >= 86) return QUALITY_CATEGORIES.A;
  if (percentage >= 71) return QUALITY_CATEGORIES.B;
  if (percentage >= 56) return QUALITY_CATEGORIES.C;
  return QUALITY_CATEGORIES.D;
}

export function isValidScore(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 4;
}

export interface DimensionSummary {
  index: number;
  id: string;
  name: string;
  shortName: string;
  indicatorCount: number;
  answeredCount: number;
  score: number;
  maxScore: number;
  percentage: number;
  average: number;
  category: QualityCategory;
}

export interface EvaluationSummary {
  answeredCount: number;
  totalIndicators: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  average: number;
  isComplete: boolean;
  category: QualityCategory;
  dimensions: DimensionSummary[];
  weakIndicators: Array<{
    code: string;
    dimensionName: string;
    aspect: string;
    statement: string;
    score: number;
    note: string;
  }>;
}

export function computeEvaluationSummary(
  scores: Record<string, number> | null | undefined,
  evidenceNotes?: Record<string, string> | null
): EvaluationSummary {
  const safeScores = scores ?? {};
  const safeNotes = evidenceNotes ?? {};

  let answeredCount = 0;
  let totalScore = 0;

  const dimensions: DimensionSummary[] = DIMENSIONS.map((dim) => {
    let dimAnswered = 0;
    let dimScore = 0;
    const dimMax = dim.indicators.length * 4;

    for (const ind of dim.indicators) {
      const val = safeScores[ind.code];
      if (isValidScore(val)) {
        dimAnswered++;
        dimScore += val;
        answeredCount++;
        totalScore += val;
      }
    }

    const percentage = dimMax > 0 ? (dimScore / dimMax) * 100 : 0;
    const average = dimAnswered > 0 ? dimScore / dimAnswered : 0;

    return {
      index: dim.index,
      id: dim.id,
      name: dim.name,
      shortName: dim.shortName,
      indicatorCount: dim.indicators.length,
      answeredCount: dimAnswered,
      score: dimScore,
      maxScore: dimMax,
      percentage,
      average,
      category: getQualityCategory(percentage),
    };
  });

  const percentage = MAX_TOTAL_SCORE > 0 ? (totalScore / MAX_TOTAL_SCORE) * 100 : 0;
  const average = answeredCount > 0 ? totalScore / answeredCount : 0;
  const isComplete = answeredCount === TOTAL_INDICATORS;

  const weakIndicators = ALL_INDICATORS.filter((ind) => {
    const val = safeScores[ind.code];
    return isValidScore(val) && val <= 2;
  })
    .map((ind) => ({
      code: ind.code,
      dimensionName: DIMENSIONS[ind.dimensionIndex].name,
      aspect: ind.aspect,
      statement: ind.statement,
      score: safeScores[ind.code],
      note: safeNotes[ind.code] ?? "",
    }))
    .sort((a, b) => a.score - b.score);

  return {
    answeredCount,
    totalIndicators: TOTAL_INDICATORS,
    totalScore,
    maxScore: MAX_TOTAL_SCORE,
    percentage,
    average,
    isComplete,
    category: getQualityCategory(percentage),
    dimensions,
    weakIndicators,
  };
}

/** Contoh: "115 dari 152 poin (75,66%), Kategori B". */
export function describeResult(summary: EvaluationSummary): string {
  return `${summary.totalScore} dari ${summary.maxScore} poin (${formatDecimalId(
    summary.percentage
  )}%), Kategori ${summary.category.code}`;
}

/** "2026-12-24" menjadi "24 Des 2026"; teks lain dikembalikan apa adanya. */
export function formatDateId(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDecimalId(value: number, digits = 2): string {
  return value.toFixed(digits).replace(".", ",");
}

export function formatProbId(p: number): string {
  if (p < 0.0001) {
    return p.toExponential(3).replace(".", ",");
  }
  return p.toFixed(5).replace(".", ",");
}

export interface AikenRowResult {
  index: number;
  s: number;
  v: number;
  p: number;
  holm: number | null;
}

export interface AikenSummary {
  results: Array<AikenRowResult | null>;
  completedCount: number;
  criticalV: number;
  rawSignificantCount: number;
  holmSignificantCount: number;
  lowestItems: AikenRowResult[];
}

export function computeAikenV(rows: number[][], nExperts: number): AikenSummary {
  let dist = [1];
  for (let k = 0; k < nExperts; k++) {
    const next = Array<number>(dist.length + 3).fill(0);
    for (let i = 0; i < dist.length; i++) {
      const p = dist[i];
      for (let j = 0; j < 4; j++) {
        next[i + j] += p / 4;
      }
    }
    dist = next;
  }
  // Upper-tail cumulative probability P(S >= s)
  for (let j = dist.length - 2; j >= 0; j--) {
    dist[j] += dist[j + 1];
  }

  const criticalIdx = dist.findIndex((p) => p <= 0.05);
  const criticalV = criticalIdx >= 0 ? criticalIdx / (3 * nExperts) : 1;

  const results: Array<AikenRowResult | null> = rows.map((row, index) => {
    if (!Array.isArray(row) || row.length !== nExperts || !row.every(isValidScore)) {
      return null;
    }
    const s = row.reduce((sum, x) => sum + (x - 1), 0);
    return {
      index,
      s,
      v: s / (3 * nExperts),
      p: dist[s] ?? 1,
      holm: null,
    };
  });

  const completed = results
    .filter((item): item is AikenRowResult => item !== null)
    .sort((a, b) => a.p - b.p);

  const totalCount = rows.length;
  if (completed.length === totalCount) {
    let runningMax = 0;
    completed.forEach((item, rank) => {
      runningMax = Math.max(runningMax, Math.min(1, (totalCount - rank) * item.p));
      item.holm = runningMax;
    });
  }

  const rawSignificantCount = completed.filter((item) => item.p <= 0.05).length;
  const holmSignificantCount = completed.filter(
    (item) => item.holm !== null && item.holm <= 0.05
  ).length;
  const lowestItems = [...completed].sort((a, b) => a.s - b.s).slice(0, 5);

  return {
    results,
    completedCount: completed.length,
    criticalV,
    rawSignificantCount,
    holmSignificantCount,
    lowestItems,
  };
}

export type HolmFeasibility = "impossible" | "only-unanimous" | "reachable";

/**
 * Apakah koreksi Holm bisa dilewati pada skala 1–4 dengan sejumlah ahli?
 * Nilai p terkecil harus ≤ α / jumlah uji: p = 4^-n bila semua ahli memberi
 * skor 4, dan p = (n + 1) · 4^-n bila satu ahli memberi skor 3.
 */
export function getHolmFeasibility(
  nExperts: number,
  testCount: number,
  alpha = 0.05
): HolmFeasibility {
  const unanimousP = 0.25 ** nExperts;
  if (unanimousP * testCount > alpha) return "impossible";
  if ((nExperts + 1) * unanimousP * testCount > alpha) return "only-unanimous";
  return "reachable";
}

export interface KappaSummary {
  matrix: number[][];
  n: number;
  same: number;
  obs: number;
  exp: number;
  k: number | null;
  exactAgreementPct: number;
  majorDiffCodes: string[];
}

export function computeLinearWeightedKappa(rows: number[][]): KappaSummary {
  const matrix = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  const left = [0, 0, 0, 0];
  const right = [0, 0, 0, 0];
  let n = 0;
  let same = 0;
  let obs = 0;
  let exp = 0;
  const majorDiffCodes: string[] = [];

  rows.forEach((pair, idx) => {
    const a = pair?.[0];
    const b = pair?.[1];
    if (!isValidScore(a) || !isValidScore(b)) return;
    matrix[a - 1][b - 1]++;
    left[a - 1]++;
    right[b - 1]++;
    n++;
    if (a === b) same++;
    obs += Math.abs(a - b);
    if (Math.abs(a - b) >= 2 && ALL_INDICATORS[idx]) {
      majorDiffCodes.push(ALL_INDICATORS[idx].code);
    }
  });

  left.forEach((x, i) => {
    right.forEach((y, j) => {
      exp += x * y * Math.abs(i - j);
    });
  });

  const k = exp > 0 ? 1 - (n * obs) / exp : null;
  const exactAgreementPct = n > 0 ? (same / n) * 100 : 0;

  return {
    matrix,
    n,
    same,
    obs,
    exp,
    k,
    exactAgreementPct,
    majorDiffCodes,
  };
}
