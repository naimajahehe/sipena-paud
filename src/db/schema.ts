import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type EvaluationAction =
  | "completed"
  | "reopened"
  | "recommendation"
  | "edited_by_admin";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("evaluator"),
  institution: text("institution").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const evaluations = pgTable(
  "evaluations",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    satuanPaud: text("satuan_paud").notNull().default(""),
    namaProgram: text("nama_program").notNull().default(""),
    temaTopik: text("tema_topik").notNull().default(""),
    namaPendidik: text("nama_pendidik").notNull().default(""),
    kelompokUsia: text("kelompok_usia").notNull().default(""),
    periodePelaksanaan: text("periode_pelaksanaan").notNull().default(""),
    tanggalEvaluasi: text("tanggal_evaluasi").notNull().default(""),
    namaEvaluator: text("nama_evaluator").notNull().default(""),
    namaKepalaSekolah: text("nama_kepala_sekolah").notNull().default(""),
    scores: jsonb("scores").$type<Record<string, number>>().notNull(),
    evidenceNotes: jsonb("evidence_notes").$type<Record<string, string>>().notNull(),
    dimensionNotes: jsonb("dimension_notes").$type<string[]>().notNull(),
    recommendation: text("recommendation").notNull().default(""),
    status: text("status").notNull().default("draft"), // 'draft' | 'completed'
    answeredCount: integer("answered_count").notNull().default(0),
    totalScore: integer("total_score").notNull().default(0),
    percentage: real("percentage").notNull().default(0),
    categoryCode: text("category_code"), // 'A' | 'B' | 'C' | 'D' | null
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("evaluations_user_updated_idx").on(table.userId, table.updatedAt),
    index("evaluations_updated_idx").on(table.updatedAt),
  ]
);

/** Catatan penyelesaian dan perubahan, tampil di laporan. */
export const evaluationEvents = pgTable(
  "evaluation_events",
  {
    id: text("id").primaryKey(),
    evaluationId: text("evaluation_id")
      .notNull()
      .references(() => evaluations.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    action: text("action").$type<EvaluationAction>().notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("evaluation_events_evaluation_idx").on(table.evaluationId, table.createdAt),
  ]
);

export const instrumentLabs = pgTable(
  "instrument_labs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(), // 'aiken' | 'kappa'
    title: text("title").notNull().default(""),
    raterCount: integer("rater_count").notNull().default(5),
    rows: jsonb("rows").$type<number[][]>().notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("instrument_labs_user_mode_idx").on(table.userId, table.mode)]
);

export type EvaluationEventRecord = typeof evaluationEvents.$inferSelect;
export type UserRecord = typeof user.$inferSelect;
export type EvaluationRecord = typeof evaluations.$inferSelect;
export type InstrumentLabRecord = typeof instrumentLabs.$inferSelect;
