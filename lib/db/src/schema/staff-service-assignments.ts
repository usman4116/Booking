import { pgTable, text, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { staffProfiles } from "./staff-profiles";
import { services } from "./services";

export const staffServiceAssignments = pgTable(
  "staff_service_assignments",
  {
    staffProfileId: text("staff_profile_id")
      .notNull()
      .references(() => staffProfiles.id, { onDelete: "cascade" }),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.staffProfileId, t.serviceId] })],
);

export type StaffServiceAssignment = typeof staffServiceAssignments.$inferSelect;
