import Link from "next/link";
import type { EvaluationRecord } from "@/db/schema";
import { formatDateId, formatDecimalId } from "@/lib/stats";

/** Persentase evaluasi selesai menurut tanggal, yang terbaru di kanan. */
export function RecentChart({ items }: { items: EvaluationRecord[] }) {
  return (
    <div className="mt-6 pl-9">
      <div className="relative h-44">
        {[0, 50, 100].map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t border-line"
            style={{ bottom: `${tick}%` }}
          >
            <span className="absolute -left-9 -translate-y-1/2 text-xs tabular-nums text-muted">
              {tick}%
            </span>
          </div>
        ))}
        <ol className="absolute inset-0 flex justify-around">
          {items.map((item, idx) => (
            <li key={item.id} className="group relative h-full flex-1">
              <Link
                href={`/evaluasi/${item.id}/laporan`}
                aria-label={`${item.namaProgram || "Tanpa nama program"}, ${formatDateId(item.tanggalEvaluasi)}, ${formatDecimalId(item.percentage, 1)}%`}
                className="absolute inset-0 rounded-lg"
              >
                <span
                  className="absolute bottom-0 left-1/2 w-6 -translate-x-1/2 rounded-t bg-act transition group-hover:brightness-90"
                  style={{ height: `${item.percentage}%` }}
                />
                <span
                  className="absolute left-1/2 -translate-x-1/2 pb-1 text-xs font-bold tabular-nums"
                  style={{ bottom: `${item.percentage}%` }}
                >
                  {Math.round(item.percentage)}
                </span>
              </Link>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 z-10 hidden w-48 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg group-focus-within:block group-hover:block ${
                  idx < items.length / 2 ? "left-[calc(50%+1.25rem)]" : "right-[calc(50%+1.25rem)]"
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
          <span key={item.id} className="flex-1">
            {formatDateId(item.tanggalEvaluasi).replace(/ \d{4}$/, "")}
          </span>
        ))}
      </div>
    </div>
  );
}
