import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const attempts = sqliteTable("attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  track: text("track").notNull(),
  difficulty: text("difficulty").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  score: integer("score").notNull(),
  clarity: integer("clarity").notNull(),
  depth: integer("depth").notNull(),
  structure: integer("structure").notNull(),
  verdict: text("verdict").notNull(),
  feedback: text("feedback").notNull(),
  strengths: text("strengths").notNull(),
  improvements: text("improvements").notNull(),
  modelAnswer: text("model_answer").notNull(),
  followUp: text("follow_up").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
