import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { evaluations, user as userTable } from "@/db/schema";
import { DIMENSIONS } from "./instrument";

export const ADMIN_PAGE_SIZE = 25;

export interface AdminFilters {
  q: string;
  status: "all" | "completed" | "draft";
  category: "all" | "A" | "B" | "C" | "D";
  page: number;
}

type Params = Record<string, string | string[] | undefined>;

export function parseAdminFilters(params: Params): AdminFilters {
  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const oneOf = <T extends string>(value: string, allowed: readonly T[]) =>
    allowed.find((item) => item === value) ?? "all";
  const page = Number(read("hal"));
  return {
    q: read("q").slice(0, 100),
    status: oneOf(read("status"), ["completed", "draft"] as const),
    category: oneOf(read("kategori"), ["A", "B", "C", "D"] as const),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

const completed = eq(evaluations.status, "completed");

function buildWhere({ q, status, category }: AdminFilters): SQL | undefined {
  const conditions: (SQL | undefined)[] = [];
  if (status !== "all") conditions.push(eq(evaluations.status, status));
  // Kategori draf belum final, jadi tidak ikut disaring.
  if (category !== "all") conditions.push(completed, eq(evaluations.categoryCode, category));
  if (q) {
    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(evaluations.satuanPaud, pattern),
        ilike(evaluations.namaProgram, pattern),
        ilike(evaluations.temaTopik, pattern),
        ilike(evaluations.namaEvaluator, pattern),
        ilike(userTable.name, pattern),
        ilike(userTable.email, pattern)
      )
    );
  }
  return and(...conditions);
}

export async function listAdminEvaluations(filters: AdminFilters) {
  const db = getDb();
  const where = buildWhere(filters);
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(evaluations)
    .leftJoin(userTable, eq(evaluations.userId, userTable.id))
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);

  const rows = await db
    .select({
      id: evaluations.id,
      satuanPaud: evaluations.satuanPaud,
      namaProgram: evaluations.namaProgram,
      namaEvaluator: evaluations.namaEvaluator,
      tanggalEvaluasi: evaluations.tanggalEvaluasi,
      status: evaluations.status,
      answeredCount: evaluations.answeredCount,
      totalScore: evaluations.totalScore,
      percentage: evaluations.percentage,
      categoryCode: evaluations.categoryCode,
      ownerName: userTable.name,
      ownerEmail: userTable.email,
    })
    .from(evaluations)
    .leftJoin(userTable, eq(evaluations.userId, userTable.id))
    .where(where)
    .orderBy(desc(evaluations.updatedAt), desc(evaluations.id))
    .limit(ADMIN_PAGE_SIZE)
    .offset((page - 1) * ADMIN_PAGE_SIZE);

  return { rows, total, page, pageCount };
}

export type AdminEvaluationRow = Awaited<
  ReturnType<typeof listAdminEvaluations>
>["rows"][number];

export async function getAdminStats() {
  const db = getDb();
  const inCategory = (code: string) =>
    sql<number>`count(*) filter (where ${completed} and ${evaluations.categoryCode} = ${code})::int`;
  const dimensionAverage = (index: number) => {
    const { indicators } = DIMENSIONS[index];
    const scoreSum = sql.join(
      indicators.map(({ code }) => sql`coalesce((${evaluations.scores}->>${code}::text)::numeric, 0)`),
      sql` + `
    );
    return sql<number>`coalesce(avg(${scoreSum}) filter (where ${completed}), 0)::float * 100 / ${
      indicators.length * 4
    }::int`;
  };

  const [[row], [accounts]] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(*) filter (where ${completed})::int`,
        institutions: sql<number>`count(distinct nullif(lower(trim(${evaluations.satuanPaud})), ''))::int`,
        average: sql<number>`coalesce(avg(${evaluations.percentage}) filter (where ${completed}), 0)::float`,
        A: inCategory("A"),
        B: inCategory("B"),
        C: inCategory("C"),
        D: inCategory("D"),
        d0: dimensionAverage(0),
        d1: dimensionAverage(1),
        d2: dimensionAverage(2),
        d3: dimensionAverage(3),
      })
      .from(evaluations),
    db
      .select({
        total: sql<number>`count(*)::int`,
        admins: sql<number>`count(*) filter (where ${userTable.role} = 'admin')::int`,
      })
      .from(userTable),
  ]);

  return {
    total: row.total,
    completed: row.completed,
    institutions: row.institutions,
    average: row.average,
    categories: { A: row.A, B: row.B, C: row.C, D: row.D },
    dimensions: [row.d0, row.d1, row.d2, row.d3],
    accounts,
  };
}

export type AdminStats = Awaited<ReturnType<typeof getAdminStats>>;
