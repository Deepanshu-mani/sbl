import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const tasks = pgTable("task", {
  id: uuid("id").defaultRandom().primaryKey(),
  url: text("url").notNull(),
  question: text("question").notNull(),
  status: text("status").default("PENDING"),
  answer: text("answer"),
  createdAt: timestamp("created_at").defaultNow(),
});
