import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const subscriptionTable = pgTable("subscription", {
  id: serial("id").primaryKey(),
  status: text("status").notNull().default("active"), // 'active' | 'stopped'
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Subscription = typeof subscriptionTable.$inferSelect;
