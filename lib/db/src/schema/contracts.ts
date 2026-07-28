import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contractsTable = pgTable("contracts", {
  id: serial("id").primaryKey(),
  contractNo: text("contract_no").notNull().unique(),
  status: text("status").notNull().default("مسودة"), // مسودة | نشط | منتهٍ | ملغى

  // Client info
  contractDate: text("contract_date").notNull().default(""),
  name: text("name").notNull().default(""),
  nationality: text("nationality").notNull().default(""),
  birthPlace: text("birth_place").notNull().default(""),
  birthDate: text("birth_date").notNull().default(""),
  maritalStatus: text("marital_status").notNull().default(""),
  address: text("address").notNull().default(""),
  mahalla: text("mahalla").notNull().default(""),
  zuqaq: text("zuqaq").notNull().default(""),
  dar: text("dar").notNull().default(""),
  residenceCardNo: text("residence_card_no").notNull().default(""),
  nearestPoint: text("nearest_point").notNull().default(""),
  phone: text("phone").notNull().default(""),
  nationalId: text("national_id").notNull().default(""),
  issueAuthority: text("issue_authority").notNull().default(""),
  licenseIssueDate: text("license_issue_date").notNull().default(""),
  licenseExpiry: text("license_expiry").notNull().default(""),

  // Car info
  carNo: text("car_no").notNull().default(""),
  carModel: text("car_model").notNull().default(""),
  carType: text("car_type").notNull().default(""),
  carColor: text("car_color").notNull().default(""),
  chassisNo: text("chassis_no").notNull().default(""),
  annualNo: text("annual_no").notNull().default(""),
  carId: integer("car_id"), // FK reference (optional)

  // Rental info
  rentalDuration: text("rental_duration").notNull().default(""),
  rentalAmount: text("rental_amount").notNull().default(""),
  departureTime: text("departure_time").notNull().default(""),
  returnTime: text("return_time").notNull().default(""),
  departureDate: text("departure_date").notNull().default(""),
  returnDate: text("return_date").notNull().default(""),

  // Photos
  clientPhotoUrl: text("client_photo_url"),
  idFrontUrl: text("id_front_url"),
  idBackUrl: text("id_back_url"),
  residenceFrontUrl: text("residence_front_url"),
  residenceBackUrl: text("residence_back_url"),

  // Stamps (JSON array of StampInstance objects)
  stampInstances: text("stamp_instances"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertContractSchema = createInsertSchema(contractsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertContract = z.infer<typeof insertContractSchema>;
export type Contract = typeof contractsTable.$inferSelect;
