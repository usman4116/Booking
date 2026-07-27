import { pgTable, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";
import { locations } from "./locations";
import { customers } from "./customers";
import { services } from "./services";
import { staffProfiles } from "./staff-profiles";

export const bookingStatusEnum = pgEnum("booking_status", [
  "confirmed",
  "checked_in",
  "completed",
  "cancelled_by_customer",
  "cancelled_by_business",
  "no_show",
  "rescheduled",
]);

export const bookingSourceEnum = pgEnum("booking_source", [
  "online",
  "phone",
  "walk_in",
  "admin",
]);

export const bookings = pgTable("bookings", {
  id: text("id").primaryKey(),
  publicReference: text("public_reference").notNull().unique(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "restrict" }),
  locationId: text("location_id").references(() => locations.id, {
    onDelete: "set null",
  }),
  customerId: text("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "restrict" }),
  serviceId: text("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "restrict" }),
  staffProfileId: text("staff_profile_id").references(() => staffProfiles.id, {
    onDelete: "set null",
  }),
  status: bookingStatusEnum("status").notNull().default("confirmed"),
  source: bookingSourceEnum("source").notNull().default("online"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  customerNote: text("customer_note"),
  internalNote: text("internal_note"),
  // Snapshots so booking history survives service/staff edits
  serviceNameSnapshot: text("service_name_snapshot").notNull(),
  staffNameSnapshot: text("staff_name_snapshot"),
  locationNameSnapshot: text("location_name_snapshot"),
  priceMinorSnapshot: integer("price_minor_snapshot").notNull(),
  currencySnapshot: text("currency_snapshot").notNull(),
  idempotencyKey: text("idempotency_key").unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  createdAt: true,
  updatedAt: true,
});

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
