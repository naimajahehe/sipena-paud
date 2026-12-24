import assert from "node:assert/strict";
import { test } from "node:test";
import { completionProblem, missingIdentity } from "./completion";
import { csvCell } from "./csv";
import { isIsoDate, todayIso } from "./dates";
import { safeNextPath } from "./safe-path";
import { getQualityCategory } from "./stats";

test("tujuan setelah masuk tidak bisa mengarah ke situs lain", () => {
  assert.equal(safeNextPath("/admin?tab=akun"), "/admin?tab=akun");
  for (const next of [
    null,
    "",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "https://evil.com",
    "javascript:alert(1)",
  ]) {
    assert.equal(safeNextPath(next), "/beranda", String(next));
  }
});

test("sel CSV tidak bisa menjadi rumus Excel", () => {
  assert.equal(csvCell('=HYPERLINK("http://evil","klik")'), '"\'=HYPERLINK(""http://evil"",""klik"")"');
  for (const text of ["+1", "-1+1", "@SUM(A1)", " =1+1", "\r=1"]) {
    assert.match(csvCell(text), /^"?'/, text);
  }
  assert.equal(csvCell("TK Mawar; Makassar"), '"TK Mawar; Makassar"');
  assert.equal(csvCell(-3), "-3");
});

test("tanggal mengikuti zona waktu, bukan UTC", () => {
  const beforeEight = new Date("2026-12-23T23:30:00Z");
  assert.equal(todayIso("Asia/Makassar", beforeEight), "2026-12-24");
  assert.equal(todayIso("UTC", beforeEight), "2026-12-23");
});

test("tanggal yang tidak ada di kalender ditolak", () => {
  assert.equal(isIsoDate("2028-02-29"), true);
  for (const value of ["2026-02-29", "2026-13-01", "besok", ""]) {
    assert.equal(isIsoDate(value), false, value);
  }
});

test("evaluasi hanya bisa selesai dengan identitas lengkap", () => {
  const identity = {
    satuanPaud: "TK Mawar",
    namaProgram: "Bermain Air",
    namaEvaluator: "Evaluator",
    tanggalEvaluasi: "2026-12-24",
  };
  assert.equal(completionProblem(identity, 38), null);
  assert.match(completionProblem(identity, 37) ?? "", /38 indikator/);
  assert.deepEqual(
    missingIdentity({ ...identity, namaEvaluator: " ", tanggalEvaluasi: "2026-02-30" }),
    ["nama evaluator", "tanggal evaluasi"]
  );
});

test("batas kategori memakai persentase tanpa pembulatan", () => {
  const categoryOf = (points: number) => getQualityCategory((points / 152) * 100).code;
  assert.deepEqual([85, 86, 107, 108, 130, 131].map(categoryOf), ["D", "C", "C", "B", "B", "A"]);
});
