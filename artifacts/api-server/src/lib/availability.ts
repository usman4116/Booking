/**
 * Availability slot computation.
 *
 * Given:
 *   - availability rules (recurring weekly schedule, "HH:MM" times in business timezone)
 *   - availability exceptions (closed/open_override/break/leave/manual_block)
 *   - existing confirmed bookings
 *   - a service duration + buffers
 *   - a date range [startDate, endDate] inclusive
 *
 * Returns an array of ISO-8601 UTC slot start times that are free.
 */

import {
  type AvailabilityRule,
  type AvailabilityException,
  type Booking,
} from "@workspace/db";

export interface SlotResult {
  startsAt: string; // ISO-8601 UTC
  endsAt: string;
  staffProfileId: string | null;
  staffDisplayName: string | null;
}

interface ComputeInput {
  timezone: string;
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  bookings: Booking[];
  serviceDurationMinutes: number;
  prepBufferMinutes: number;
  cleanupBufferMinutes: number;
  slotIncrementMinutes: number;
  minimumNoticeMinutes: number;
  staffProfileId?: string | null;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;
}

function parseLocalTime(date: Date, timeStr: string, tz: string): Date {
  // Build a wall-clock datetime string in the given timezone
  const dateStr = date.toLocaleDateString("en-CA", { timeZone: tz }); // "YYYY-MM-DD"
  const dtStr = `${dateStr}T${timeStr}:00`;
  // Use Intl to convert local → UTC
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date(dtStr));

  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const utc = Date.UTC(
    Number(get("year")),
    Number(get("month")) - 1,
    Number(get("day")),
    Number(get("hour")),
    Number(get("minute")),
    0,
  );
  return new Date(utc);
}

export function computeAvailableSlots(input: ComputeInput): SlotResult[] {
  const {
    timezone,
    rules,
    exceptions,
    bookings,
    serviceDurationMinutes,
    prepBufferMinutes,
    cleanupBufferMinutes,
    slotIncrementMinutes,
    minimumNoticeMinutes,
    staffProfileId,
    startDate,
    endDate,
  } = input;

  const totalBlockMinutes = prepBufferMinutes + serviceDurationMinutes + cleanupBufferMinutes;
  const now = new Date();
  const nowPlusNotice = new Date(now.getTime() + minimumNoticeMinutes * 60_000);

  // Iterate each date in range
  const slots: SlotResult[] = [];
  const start = new Date(startDate + "T00:00:00Z");
  const end = new Date(endDate + "T00:00:00Z");

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const localDateStr = d.toLocaleDateString("en-CA", { timeZone: timezone }); // "YYYY-MM-DD"
    // JS getDay() in UTC — but we need day-of-week in business timezone
    const localDayOfWeek = new Date(localDateStr + "T12:00:00").getDay(); // 0=Sun

    // Filter rules for this day (optionally filtered by staffProfileId)
    const dayRules = rules.filter(
      (r) =>
        r.isActive &&
        r.dayOfWeek === localDayOfWeek &&
        r.effectiveFrom <= localDateStr &&
        (r.effectiveUntil === null || r.effectiveUntil >= localDateStr) &&
        (staffProfileId ? r.staffProfileId === staffProfileId : true),
    );

    for (const rule of dayRules) {
      const windowStart = parseLocalTime(d, rule.localStartTime, timezone);
      const windowEnd = parseLocalTime(d, rule.localEndTime, timezone);

      // Walk slots within window
      for (
        let slotStart = new Date(windowStart);
        slotStart.getTime() + totalBlockMinutes * 60_000 <= windowEnd.getTime();
        slotStart = new Date(slotStart.getTime() + slotIncrementMinutes * 60_000)
      ) {
        const slotEnd = new Date(slotStart.getTime() + totalBlockMinutes * 60_000);
        const serviceStart = new Date(slotStart.getTime() + prepBufferMinutes * 60_000);
        const serviceEnd = new Date(serviceStart.getTime() + serviceDurationMinutes * 60_000);

        // Skip if too soon
        if (serviceStart < nowPlusNotice) continue;

        // Check exceptions: any closed/break/leave/manual_block that overlaps?
        const blocked = exceptions.some((ex) => {
          if (
            ex.exceptionType === "open_override" ||
            ex.exceptionType === "closed" // handled separately below
          )
            return false;
          const exStart = new Date(ex.startsAt);
          const exEnd = new Date(ex.endsAt);
          if (staffProfileId && ex.staffProfileId && ex.staffProfileId !== staffProfileId)
            return false;
          return exStart < slotEnd && exEnd > slotStart;
        });
        if (blocked) continue;

        // Check "closed" exceptions at business/location level
        const closedByException = exceptions.some((ex) => {
          if (ex.exceptionType !== "closed") return false;
          if (ex.staffProfileId) return false; // staff-level only
          const exStart = new Date(ex.startsAt);
          const exEnd = new Date(ex.endsAt);
          return exStart < slotEnd && exEnd > slotStart;
        });
        if (closedByException) continue;

        // Check existing bookings overlap
        const booked = bookings.some((b) => {
          if (
            b.status === "cancelled_by_customer" ||
            b.status === "cancelled_by_business" ||
            b.status === "rescheduled"
          )
            return false;
          if (staffProfileId && b.staffProfileId && b.staffProfileId !== staffProfileId)
            return false;
          const bStart = new Date(b.startsAt);
          const bEnd = new Date(b.endsAt);
          return bStart < serviceEnd && bEnd > serviceStart;
        });
        if (booked) continue;

        slots.push({
          startsAt: serviceStart.toISOString(),
          endsAt: serviceEnd.toISOString(),
          staffProfileId: rule.staffProfileId ?? null,
          staffDisplayName: null, // populated by caller
        });
      }
    }
  }

  // Deduplicate by startsAt + staffProfileId
  const seen = new Set<string>();
  return slots.filter((s) => {
    const key = `${s.startsAt}:${s.staffProfileId ?? "any"}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
