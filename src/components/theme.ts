import {
  ClipboardList,
  HeartHandshake,
  type LucideIcon,
  Shapes,
  Sprout,
} from "lucide-react";
import type { CategoryCode } from "@/lib/stats";

interface DimensionTheme {
  icon: LucideIcon;
  /** Isi grafik. */
  fill: string;
  /** Garis grafik lingkaran. */
  stroke: string;
  /** Latar lembut dengan teks atau ikon gelap di atasnya. */
  soft: string;
  /** Teks berwarna di atas putih. */
  text: string;
}

/** Urutan mengikuti DIMENSIONS. */
export const DIMENSION_THEME: DimensionTheme[] = [
  { icon: ClipboardList, fill: "bg-plan", stroke: "stroke-plan", soft: "bg-plan-soft text-plan-ink", text: "text-plan-ink" },
  { icon: Shapes, fill: "bg-act", stroke: "stroke-act", soft: "bg-act-soft text-act-ink", text: "text-act-ink" },
  { icon: HeartHandshake, fill: "bg-care", stroke: "stroke-care", soft: "bg-care-soft text-care-ink", text: "text-care-ink" },
  { icon: Sprout, fill: "bg-result", stroke: "stroke-result", soft: "bg-result-soft text-result-ink", text: "text-result-ink" },
];

export const SCORE_THEME: Record<number, { soft: string; selected: string }> = {
  1: { soft: "bg-q1-soft text-q1-ink", selected: "border-q1 bg-q1-soft" },
  2: { soft: "bg-q2-soft text-q2-ink", selected: "border-q2 bg-q2-soft" },
  3: { soft: "bg-q3-soft text-q3-ink", selected: "border-q3 bg-q3-soft" },
  4: { soft: "bg-q4-soft text-q4-ink", selected: "border-q4 bg-q4-soft" },
};

export const CATEGORY_FILL: Record<CategoryCode, string> = {
  A: "bg-q4",
  B: "bg-q3",
  C: "bg-q2",
  D: "bg-q1",
};
