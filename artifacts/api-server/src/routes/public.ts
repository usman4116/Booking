import { Router } from "express";
import { db } from "@workspace/db";
import {
  businesses,
  services,
  serviceCategories,
  staffProfiles,
  staffServiceAssignments,
  availabilityRules,
  availabilityExceptions,
  bookings,
  customers,
  managementTokens,
} from "@workspace/db";
import { eq, and, gte, lte, inArray } from "drizzle-orm";
import { generateId, generateBookingRef, generateManagementToken } from "../lib/ids";
import { computeAvailableSlots } from "../lib/availability";

const router = Router();

// GET /public/businesses/:slug
router.get("/public/businesses/:slug", async (req, res) => {
  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, req.params.slug))
    .limit(1);

  if (!biz) return res.status(404).json({ error: "Business not found" });

  res.json({
    slug: biz.slug,
    name: biz.name,
    timezone: biz.timezone,
    currency: biz.currency,
    logoUrl: biz.logoUrl,
    primaryColor: biz.primaryColor,
    accentColor: biz.accentColor,
    bookingPagePublished: biz.bookingPagePublished,
    minimumNoticeMinutes: biz.minimumNoticeMinutes,
    cancellationNoticeMinutes: biz.cancellationNoticeMinutes,
    bookingHorizonDays: biz.bookingHorizonDays,
  });
});

// GET /public/businesses/:slug/services
router.get("/public/businesses/:slug/services", async (req, res) => {
  const [biz] = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.slug, req.params.slug))
    .limit(1);
  if (!biz) return res.status(404).json({ error: "Business not found" });

  const svcs = await db
    .select({
      id: services.id,
      name: services.name,
      description: services.description,
      categoryName: serviceCategories.name,
      durationMinutes: services.durationMinutes,
      priceMinor: services.priceMinor,
      currency: services.currency,
      displayOrder: services.displayOrder,
    })
    .from(services)
    .leftJoin(serviceCategories, eq(services.categoryId, serviceCategories.id))
    .where(and(eq(services.businessId, biz.id), eq(services.isActive, true), eq(services.isPublic, true)));

  res.json(svcs);
});

// GET /public/businesses/:slug/staff
router.get("/public/businesses/:slug/staff", async (req, res) => {
  const [biz] = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.slug, req.params.slug))
    .limit(1);
  if (!biz) return res.status(404).json({ error: "Business not found" });

  const staff = await db
    .select({
      id: staffProfiles.id,
      displayName: staffProfiles.displayName,
      bio: staffProfiles.bio,
      photoUrl: staffProfiles.photoUrl,
      displayOrder: staffProfiles.displayOrder,
    })
    .from(staffProfiles)
    .where(
      and(
        eq(staffProfiles.businessId, biz.id),
        eq(staffProfiles.isActive, true),
        eq(staffProfiles.isPublic, true),
      ),
    );

  res.json(staff);
});

// GET /public/businesses/:slug/availability
router.get("/public/businesses/:slug/availability", async (req, res) => {
  const { serviceId, staffProfileId, startDate, endDate } = req.query as Record<string, string>;

  if (!serviceId || !startDate) {
    return res.status(400).json({ error: "serviceId and startDate are required" });
  }

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, req.params.slug))
    .limit(1);
  if (!biz) return res.status(404).json({ error: "Business not found" });

  const [svc] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, serviceId), eq(services.businessId, biz.id)))
    .limit(1);
  if (!svc) return res.status(404).json({ error: "Service not found" });

  const resolvedEndDate =
    endDate ??
    (() => {
      const d = new Date(startDate + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + 13);
      return d.toISOString().slice(0, 10);
    })();

  // Cap at booking horizon
  const horizonDate = new Date();
  horizonDate.setDate(horizonDate.getDate() + biz.bookingHorizonDays);
  const horizonStr = horizonDate.toISOString().slice(0, 10);
  const effectiveEnd = resolvedEndDate < horizonStr ? resolvedEndDate : horizonStr;

  const rules = await db
    .select()
    .from(availabilityRules)
    .where(
      and(
        eq(availabilityRules.businessId, biz.id),
        eq(availabilityRules.isActive, true),
      ),
    );

  const windowStart = new Date(startDate + "T00:00:00Z");
  const windowEnd = new Date(effectiveEnd + "T23:59:59Z");

  const exceptions = await db
    .select()
    .from(availabilityExceptions)
    .where(
      and(
        eq(availabilityExceptions.businessId, biz.id),
        lte(availabilityExceptions.startsAt, windowEnd),
        gte(availabilityExceptions.endsAt, windowStart),
      ),
    );

  const existingBookings = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.businessId, biz.id),
        gte(bookings.startsAt, windowStart),
        lte(bookings.endsAt, windowEnd),
      ),
    );

  const staffMap = new Map(
    (
      await db
        .select({ id: staffProfiles.id, displayName: staffProfiles.displayName })
        .from(staffProfiles)
        .where(eq(staffProfiles.businessId, biz.id))
    ).map((s) => [s.id, s.displayName]),
  );

  const slots = computeAvailableSlots({
    timezone: biz.timezone,
    rules,
    exceptions,
    bookings: existingBookings,
    serviceDurationMinutes: svc.durationMinutes,
    prepBufferMinutes: svc.prepBufferMinutes,
    cleanupBufferMinutes: svc.cleanupBufferMinutes,
    slotIncrementMinutes: biz.slotIncrementMinutes,
    minimumNoticeMinutes: biz.minimumNoticeMinutes,
    staffProfileId: staffProfileId ?? null,
    startDate,
    endDate: effectiveEnd,
  });

  const enriched = slots.map((s) => ({
    ...s,
    staffDisplayName: s.staffProfileId ? (staffMap.get(s.staffProfileId) ?? null) : null,
  }));

  res.json({
    slots: enriched,
    timezone: biz.timezone,
    serviceId,
    serviceDurationMinutes: svc.durationMinutes,
  });
});

// POST /public/businesses/:slug/bookings
router.post("/public/businesses/:slug/bookings", async (req, res) => {
  const {
    serviceId,
    staffProfileId,
    locationId,
    startsAt,
    customerName,
    customerEmail,
    customerPhone,
    customerNote,
    customerTimezone,
    idempotencyKey,
  } = req.body;

  if (!serviceId || !startsAt || !customerName || !customerEmail) {
    return res.status(400).json({ error: "serviceId, startsAt, customerName, customerEmail required" });
  }

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, req.params.slug))
    .limit(1);
  if (!biz) return res.status(404).json({ error: "Business not found" });
  if (!biz.bookingPagePublished) return res.status(403).json({ error: "Booking page is not published" });

  // Idempotency check
  if (idempotencyKey) {
    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.idempotencyKey, idempotencyKey))
      .limit(1);
    if (existing) {
      const token = await db
        .select()
        .from(managementTokens)
        .where(eq(managementTokens.bookingId, existing.id))
        .limit(1);
      return res.status(201).json({
        publicReference: existing.publicReference,
        serviceName: existing.serviceNameSnapshot,
        staffDisplayName: existing.staffNameSnapshot,
        startsAt: existing.startsAt,
        endsAt: existing.endsAt,
        locationName: existing.locationNameSnapshot,
        locationAddress: null,
        managementUrl: `/manage/${token[0]?.token ?? ""}`,
      });
    }
  }

  const [svc] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, serviceId), eq(services.businessId, biz.id), eq(services.isActive, true)))
    .limit(1);
  if (!svc) return res.status(404).json({ error: "Service not found" });

  const startsAtDate = new Date(startsAt);
  const endsAtDate = new Date(startsAtDate.getTime() + svc.durationMinutes * 60_000);

  // Conflict check
  const conflict = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.businessId, biz.id),
        ...(staffProfileId ? [eq(bookings.staffProfileId, staffProfileId)] : []),
        lte(bookings.startsAt, endsAtDate),
        gte(bookings.endsAt, startsAtDate),
      ),
    )
    .limit(1);

  if (conflict.length > 0) {
    return res.status(409).json({ error: "Time slot no longer available" });
  }

  // Upsert customer
  let [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.businessId, biz.id), eq(customers.email, customerEmail.toLowerCase())))
    .limit(1);

  if (!customer) {
    const [c] = await db
      .insert(customers)
      .values({
        id: generateId(),
        businessId: biz.id,
        displayName: customerName,
        email: customerEmail.toLowerCase(),
        phoneE164: customerPhone ?? null,
      })
      .returning();
    customer = c;
  }

  // Staff snapshot
  let staffName: string | null = null;
  if (staffProfileId) {
    const [sp] = await db
      .select({ displayName: staffProfiles.displayName })
      .from(staffProfiles)
      .where(eq(staffProfiles.id, staffProfileId))
      .limit(1);
    staffName = sp?.displayName ?? null;
  }

  // Create booking
  const bookingId = generateId();
  const publicRef = generateBookingRef();
  await db.insert(bookings).values({
    id: bookingId,
    publicReference: publicRef,
    businessId: biz.id,
    locationId: locationId ?? null,
    customerId: customer.id,
    serviceId,
    staffProfileId: staffProfileId ?? null,
    status: "confirmed",
    source: "online",
    startsAt: startsAtDate,
    endsAt: endsAtDate,
    customerNote: customerNote ?? null,
    serviceNameSnapshot: svc.name,
    staffNameSnapshot: staffName,
    locationNameSnapshot: null,
    priceMinorSnapshot: svc.priceMinor,
    currencySnapshot: svc.currency,
    idempotencyKey: idempotencyKey ?? null,
  });

  // Create management token (90 days)
  const token = generateManagementToken();
  const tokenExpiry = new Date();
  tokenExpiry.setDate(tokenExpiry.getDate() + 90);
  await db.insert(managementTokens).values({
    token,
    bookingId,
    expiresAt: tokenExpiry,
  });

  const baseUrl = process.env.PUBLIC_URL ?? "";
  res.status(201).json({
    publicReference: publicRef,
    serviceName: svc.name,
    staffDisplayName: staffName,
    startsAt: startsAtDate.toISOString(),
    endsAt: endsAtDate.toISOString(),
    locationName: null,
    locationAddress: null,
    managementUrl: `${baseUrl}/manage/${token}`,
  });
});

// GET /public/manage/:token
router.get("/public/manage/:token", async (req, res) => {
  const [mt] = await db
    .select()
    .from(managementTokens)
    .where(eq(managementTokens.token, req.params.token))
    .limit(1);

  if (!mt || mt.expiresAt < new Date()) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, mt.bookingId))
    .limit(1);
  if (!booking) return res.status(404).json({ error: "Booking not found" });

  const [biz] = await db
    .select({ name: businesses.name, timezone: businesses.timezone, cancellationNoticeMinutes: businesses.cancellationNoticeMinutes })
    .from(businesses)
    .where(eq(businesses.id, booking.businessId))
    .limit(1);

  const canCancel =
    ["confirmed", "checked_in"].includes(booking.status) &&
    new Date(booking.startsAt).getTime() - Date.now() >
      (biz?.cancellationNoticeMinutes ?? 0) * 60_000;

  res.json({
    publicReference: booking.publicReference,
    businessName: biz?.name ?? "",
    serviceName: booking.serviceNameSnapshot,
    staffDisplayName: booking.staffNameSnapshot,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    timezone: biz?.timezone ?? "UTC",
    status: booking.status,
    canCancel,
    locationName: booking.locationNameSnapshot,
    locationAddress: null,
    priceMinor: booking.priceMinorSnapshot,
    currency: booking.currencySnapshot,
  });
});

// POST /public/manage/:token/cancel
router.post("/public/manage/:token/cancel", async (req, res) => {
  const [mt] = await db
    .select()
    .from(managementTokens)
    .where(eq(managementTokens.token, req.params.token))
    .limit(1);

  if (!mt || mt.expiresAt < new Date()) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, mt.bookingId))
    .limit(1);
  if (!booking) return res.status(404).json({ error: "Booking not found" });

  const [biz] = await db
    .select({ name: businesses.name, timezone: businesses.timezone, cancellationNoticeMinutes: businesses.cancellationNoticeMinutes })
    .from(businesses)
    .where(eq(businesses.id, booking.businessId))
    .limit(1);

  if (
    !["confirmed", "checked_in"].includes(booking.status) ||
    new Date(booking.startsAt).getTime() - Date.now() <=
      (biz?.cancellationNoticeMinutes ?? 0) * 60_000
  ) {
    return res.status(422).json({ error: "This booking cannot be cancelled" });
  }

  const [updated] = await db
    .update(bookings)
    .set({ status: "cancelled_by_customer", updatedAt: new Date() })
    .where(eq(bookings.id, booking.id))
    .returning();

  res.json({
    publicReference: updated.publicReference,
    businessName: biz?.name ?? "",
    serviceName: updated.serviceNameSnapshot,
    staffDisplayName: updated.staffNameSnapshot,
    startsAt: updated.startsAt,
    endsAt: updated.endsAt,
    timezone: biz?.timezone ?? "UTC",
    status: updated.status,
    canCancel: false,
    locationName: updated.locationNameSnapshot,
    locationAddress: null,
    priceMinor: updated.priceMinorSnapshot,
    currency: updated.currencySnapshot,
  });
});

export default router;
