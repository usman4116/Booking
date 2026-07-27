import { pgTable, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businesses } from "./businesses";
import { locations } from "./locations";

export const staffProfiles = pgTable("staff_profiles", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  locationId: text("location_id").references(() => locations.id, {
    onDelete: "set null",
  }),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  photoUrl: text("photo_url"),
  color: text("color"),
  isActive: boolean("is_active").notNull().default(true),
  isPublic: boolean("is_public").notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStaffProfileSchema = createInsertSchema(staffProfiles).omit({
  createdAt: true,
  updatedAt: true,
});

export type StaffProfile = typeof staffProfiles.$inferSelect;
export type InsertStaffProfile = z.infer<typeof insertStaffProfileSchema>;
