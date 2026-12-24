import { type LucideIcon, PencilLine } from "lucide-react";
import { DIMENSIONS } from "@/lib/instrument";
import { formatDecimalId, QUALITY_CATEGORIES } from "@/lib/stats";
import { DIMENSION_THEME } from "./theme";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl leading-tight">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  /** Kelas latar dan warna ikon. */
  tone: string;
  label: string;
  value: React.ReactNode;
  hint: string;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <span className="text-sm font-bold leading-tight text-muted">{label}</span>
      </div>
      <div className="font-number mt-3 text-3xl">{value}</div>
      <div className="mt-0.5 text-sm text-muted">{hint}</div>
    </div>
  );
}

export function DimensionIcon({ index, className = "h-10 w-10" }: { index: number; className?: string }) {
  const { icon: Icon, soft } = DIMENSION_THEME[index];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-xl ${soft} ${className}`}
    >
      <Icon className="h-1/2 w-1/2" />
    </span>
  );
}

/** Capaian tiap dimensi dalam persen, urut seperti DIMENSIONS. */
export function DimensionBars({ values }: { values: number[] }) {
  return (
    <ul className="space-y-4">
      {DIMENSIONS.map((dim) => (
        <li key={dim.id} className="flex items-center gap-3">
          <DimensionIcon index={dim.index} />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-3 text-sm font-bold">
              <span>{dim.shortName}</span>
              <span className="tabular-nums">{formatDecimalId(values[dim.index], 1)}%</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-r-sm bg-soft">
              <div
                className={`h-full rounded-r-sm ${DIMENSION_THEME[dim.index].fill}`}
                style={{ width: `${values[dim.index]}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Huruf kategori untuk evaluasi selesai, ikon pensil untuk draf. */
export function ResultBadge({
  item,
}: {
  item: { status: string; categoryCode: string | null };
}) {
  const category =
    item.status === "completed" && item.categoryCode
      ? QUALITY_CATEGORIES[item.categoryCode as keyof typeof QUALITY_CATEGORIES]
      : null;
  return (
    <span
      title={category?.title ?? "Draf"}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl font-extrabold ${
        category?.badgeClass ?? "bg-soft text-muted"
      }`}
    >
      {category?.code ?? <PencilLine aria-label="Draf" className="h-5 w-5" />}
    </span>
  );
}
