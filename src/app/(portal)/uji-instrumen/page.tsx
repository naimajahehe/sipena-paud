import { and, desc, eq } from "drizzle-orm";
import {
  type CompletedEvalOption,
  InstrumentLabClient,
  type LabState,
} from "@/components/InstrumentLabClient";
import { getDb } from "@/db";
import { evaluations, instrumentLabs } from "@/db/schema";
import { TOTAL_INDICATORS } from "@/lib/instrument";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

function makeBlank(raterCount: number): LabState {
  return {
    title: "",
    raterCount,
    rows: Array.from({ length: TOTAL_INDICATORS }, () =>
      Array<number>(raterCount).fill(0)
    ),
  };
}

export default async function UjiInstrumenPage() {
  const user = await requireUser();
  const db = getDb();

  const savedLabs = await db
    .select()
    .from(instrumentLabs)
    .where(eq(instrumentLabs.userId, user.id));

  const aikenRow = savedLabs.find((l) => l.mode === "aiken");
  const kappaRow = savedLabs.find((l) => l.mode === "kappa");

  const initialAiken: LabState =
    aikenRow && aikenRow.rows.length === TOTAL_INDICATORS
      ? {
          title: aikenRow.title,
          raterCount: aikenRow.raterCount,
          rows: aikenRow.rows,
          updatedAt: aikenRow.updatedAt.toISOString(),
        }
      : makeBlank(5);

  const initialKappa: LabState =
    kappaRow && kappaRow.rows.length === TOTAL_INDICATORS
      ? {
          title: kappaRow.title,
          raterCount: 2,
          rows: kappaRow.rows,
          updatedAt: kappaRow.updatedAt.toISOString(),
        }
      : makeBlank(2);

  const completedRows = await db
    .select()
    .from(evaluations)
    .where(
      user.role === "admin"
        ? eq(evaluations.status, "completed")
        : and(
            eq(evaluations.userId, user.id),
            eq(evaluations.status, "completed")
          )
    )
    .orderBy(desc(evaluations.updatedAt))
    .limit(50);

  const completedEvaluations: CompletedEvalOption[] = completedRows.map((ev) => ({
    id: ev.id,
    title: [ev.satuanPaud, ev.namaProgram, ev.tanggalEvaluasi]
      .filter(Boolean)
      .join(" · "),
    label: [ev.satuanPaud, ev.namaProgram, ev.namaEvaluator, ev.tanggalEvaluasi]
      .filter(Boolean)
      .join(" · "),
    scores: ev.scores,
  }));

  return (
    <InstrumentLabClient
      initialAiken={initialAiken}
      initialKappa={initialKappa}
      completedEvaluations={completedEvaluations}
      isAdmin={user.role === "admin"}
    />
  );
}
