import assert from "node:assert/strict";
import { test } from "node:test";
import { TOTAL_INDICATORS } from "./instrument";
import { computeAikenV, getHolmFeasibility } from "./stats";

const significantWhen = (experts: number, scores: number[]) =>
  computeAikenV(
    Array.from({ length: TOTAL_INDICATORS }, () => scores),
    experts
  ).holmSignificantCount;

test("peringatan Holm sesuai hasil hitungan untuk 3–25 ahli", () => {
  for (let n = 3; n <= 25; n++) {
    const allMax = Array<number>(n).fill(4);
    const oneBelowMax = [...allMax.slice(1), 3];
    const expected =
      significantWhen(n, allMax) === 0
        ? "impossible"
        : significantWhen(n, oneBelowMax) === 0
          ? "only-unanimous"
          : "reachable";
    assert.equal(getHolmFeasibility(n, TOTAL_INDICATORS), expected, `${n} ahli`);
  }
});

test("batas mustahil berhenti di 4 ahli", () => {
  assert.equal(getHolmFeasibility(4, 38), "impossible");
  assert.equal(getHolmFeasibility(5, 38), "only-unanimous");
});
