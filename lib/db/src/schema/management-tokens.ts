import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { bookings } from "./bookings";

export const managementTokens = pgTable("management_tokens", {
  token: text("token").primaryKey(),
  bookingId: text("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  used: boolean("used").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ManagementToken = typeof managementTokens.$inferSelect;
