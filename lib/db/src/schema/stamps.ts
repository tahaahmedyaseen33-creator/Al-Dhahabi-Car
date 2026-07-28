import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const stampsTable = pgTable("stamps", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("ختم مكتب اليقظة"),
  imageUrl: text("image_url").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Stamp = typeof stampsTable.$inferSelect;
