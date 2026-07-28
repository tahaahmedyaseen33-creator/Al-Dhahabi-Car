import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const carsTable = pgTable("cars", {
  id: serial("id").primaryKey(),
  carNo: text("car_no").notNull(),
  carModel: text("car_model").notNull(),
  carType: text("car_type").notNull(),
  carColor: text("car_color").notNull(),
  chassisNo: text("chassis_no").notNull(),
  annualNo: text("annual_no").notNull(),
  imageUrl: text("image_url"),
  status: text("status").notNull().default("متاحة"), // متاحة | مؤجرة | صيانة | غير فعالة
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCarSchema = createInsertSchema(carsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCar = z.infer<typeof insertCarSchema>;
export type Car = typeof carsTable.$inferSelect;
