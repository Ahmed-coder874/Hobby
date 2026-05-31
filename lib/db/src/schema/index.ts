import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

export const hobbiesTable = pgTable("hobbies", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertHobbySchema = createInsertSchema(hobbiesTable).omit({ id: true, createdAt: true });
export type InsertHobby = z.infer<typeof insertHobbySchema>;
export type Hobby = typeof hobbiesTable.$inferSelect;

export const progressEntriesTable = pgTable("progress_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  hobbyId: integer("hobby_id").notNull().references(() => hobbiesTable.id, { onDelete: "cascade" }),
  hoursSpent: real("hours_spent").notNull(),
  tasksCompleted: integer("tasks_completed").notNull().default(0),
  notes: text("notes"),
  date: text("date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProgressSchema = createInsertSchema(progressEntriesTable).omit({ id: true, createdAt: true });
export type InsertProgress = z.infer<typeof insertProgressSchema>;
export type ProgressEntry = typeof progressEntriesTable.$inferSelect;
