import { pgTable, text, boolean, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const businessStatusEnum = pgEnum("business_status", [
  "draft",
  "active",
  "suspended",
  "cancelled",
]);

export const businesses = pgTable("businesses", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  businessType: text("business_type").notNull().default("salon"),
  status: businessStatusEnum("status").notNull().default("draft"),
  timezone: text("timezone").notNull().default("Europe/London"),
  currency: text("currency").notNull().default("GBP"),
  email: text("email").notNull(),
  phoneE164: text("phone_e164"),
  logoUrl: text("logo_url"),
  primaryColor: text("primary_color"),
  accentColor: text("accent_color"),
  bookingPagePublished: boolean("booking_page_published").notNull().default(false),
  bookingHorizonDays: integer("booking_horizon_days").notNull().default(60),
  minimumNoticeMinutes: integer("minimum_notice_minutes").notNull().default(60),
  cancellationNoticeMinutes: integer("cancellation_notice_minutes").notNull().default(120),
  slotIncrementMinutes: integer("slot_increment_minutes").notNull().default(15),
  onboardingStep: text("onboarding_step"),
  // The Replit user ID of the owner (from usersTable)
  ownerUserId: text("owner_user_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBusinessSchema = createInsertSchema(businesses).omit({
  createdAt: true,
  updatedAt: true,
});

export type Business = typeof businesses.$inferSelect;
export type InsertBusiness = z.infer<typeof insertBusinessSchema>;
