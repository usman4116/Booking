import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";
import { locations } from "./locations";
import { staffProfiles } from "./staff-profiles";

export const exceptionTypeEnum = pgEnum("exception_type", [
  "closed",
  "open_override",
  "break",
  "leave",
  "manual_block",
]);

export const availabilityExceptions = pgTable("availability_exceptions", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  locationId: text("location_id").references(() => locations.id, {
    onDelete: "cascade",
  }),
  staffProfileId: text("staff_profile_id").references(() => staffProfiles.id, {
    onDelete: "cascade",
  }),
  exceptionType: exceptionTypeEnum("exception_type").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAvailabilityExceptionSchema = createInsertSchema(availabilityExceptions).omit({
  createdAt: true,
});

export type AvailabilityException = typeof availabilityExceptions.$inferSelect;
export type InsertAvailabilityException = z.infer<typeof insertAvailabilityExceptionSchema>;
