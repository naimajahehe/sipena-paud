import Link from "next/link";
import { Fragment } from "react";
import type { EvaluationRecord } from "@/db/schema";
import { formatDateId, formatDecimalId, getQualityCategory } from "@/lib/stats";
import { CATEGORY_FILL } from "./theme";

/** Batas bawah kategori dan titik tengah rentangnya untuk letak huruf. */
const LEVELS = [
  { at: 0, middle: 28, code: "D" },
  { at: 56, middle: 63.5, code: "C" },
  { at: 71, middle: 78.5, code: "B" },
  { at: 86, middle: 93, code: "A" },
] as const;

/** Persentase evaluasi selesai menurut tanggal, yang terbaru di kanan. */
export function RecentChart({ items }: { items: EvaluationRecord[] }) {
  return (
    <div className="mt-6 pl-10 pr-6">
      <div className="relative h-56">
        {LEVELS.map(({ at, middle, code }) => (
          <Fragment key={code}>
          <div className="absolute inset-x-0 border-t border-line" style={{ bottom: `${at}%` }}>
            <span className="absolute -left-10 -translate-y-1/2 text-xs tabular-nums text-muted">
              {at}%
            </span>
          </div>
          <span
            className="absolute -right-6 translate-y-1/2 text-sm font-extrabold text-muted"
            style={{ bottom: `${middle}%` }}
          >
            {code}
          </span>
          </Fragment>
        ))}
        <ol className="absolute inset-0 flex justify-around">
          {items.map((item, idx) => (
            <li key={item.id} className="group relative h-full flex-1">
              <Link
                href={`/evaluasi/${item.id}/laporan`}
                aria-label={`${item.namaProgram || "Tanpa nama program"}, ${formatDateId(item.tanggalEvaluasi)}, ${formatDecimalId(item.percentage, 1)}%, kategori ${item.categoryCode}`}
                className="absolute inset-0 rounded-lg"
              >
                <span
                  className={`absolute bottom-0 left-1/2 w-6 -translate-x-1/2 rounded-t transition group-hover:brightness-90 sm:w-9 ${
                    CATEGORY_FILL[getQualityCategory(item.percentage).code]
                  }`}
                  style={{ height: `${item.percentage}%` }}
                />
                <span
                  className="absolute left-1/2 -translate-x-1/2 bg-white px-1 text-sm font-extrabold tabular-nums"
                  style={{ bottom: `calc(${item.percentage}% + 0.25rem)` }}
                >
                  {Math.round(item.percentage)}
                </span>
              </Link>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 z-10 hidden w-48 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg group-focus-within:block group-hover:block ${
                  idx < items.length / 2 ? "left-[calc(50%+1.75rem)]" : "right-[calc(50%+1.75rem)]"
                }`}
              >
                <div className="font-bold">{item.namaProgram || "Tanpa nama program"}</div>
                <div>{formatDateId(item.tanggalEvaluasi)}</div>
                <div className="tabular-nums">
                  {formatDecimalId(item.percentage, 1)}%, kategori {item.categoryCode}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-around text-center text-xs text-muted">
        {items.map((item) => (
          <span key={item.id} className="min-w-0 flex-1 px-1">
            {items.length <= 4 && (
              <span className="block truncate font-bold text-ink">
                {item.namaProgram || "Tanpa nama"}
              </span>
            )}
            {formatDateId(item.tanggalEvaluasi).replace(/ \d{4}$/, "")}
          </span>
        ))}
      </div>
    </div>
  );
}
