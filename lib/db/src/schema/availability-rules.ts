import { pgTable, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";
import { locations } from "./locations";
import { staffProfiles } from "./staff-profiles";

export const availabilityRules = pgTable("availability_rules", {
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
  // 0=Sunday … 6=Saturday (ISO: 1=Monday … 7=Sunday, but we use JS convention)
  dayOfWeek: integer("day_of_week").notNull(),
  localStartTime: text("local_start_time").notNull(), // "HH:MM"
  localEndTime: text("local_end_time").notNull(),     // "HH:MM"
  effectiveFrom: text("effective_from").notNull(),    // "YYYY-MM-DD"
  effectiveUntil: text("effective_until"),            // "YYYY-MM-DD" nullable
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAvailabilityRuleSchema = createInsertSchema(availabilityRules).omit({
  createdAt: true,
  updatedAt: true,
});

export type AvailabilityRule = typeof availabilityRules.$inferSelect;
export type InsertAvailabilityRule = z.infer<typeof insertAvailabilityRuleSchema>;
