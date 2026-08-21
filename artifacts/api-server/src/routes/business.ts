import { Router } from "express";
import { db } from "@workspace/db";
import {
  businesses,
  locations,
  staffProfiles,
  serviceCategories,
  services,
  staffServiceAssignments,
  availabilityRules,
  availabilityExceptions,
  customers,
  bookings,
} from "@workspace/db";
import { eq, and, gte, lte, ilike, desc, sql } from "drizzle-orm";
import { requireAuth, requireBusiness } from "../lib/bizAuth";
import { generateId } from "../lib/ids";

const router = Router();

// ── Onboarding ────────────────────────────────────────────────────────────────

router.post("/v1/business/onboarding", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const existing = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.ownerUserId, userId))
    .limit(1);
  if (existing.length) return res.status(409).json({ error: "Business already exists for this account" });

  const { name, slug, timezone, currency, email, phoneE164, businessType } = req.body;
  if (!name || !slug || !timezone || !currency || !email) {
    return res.status(400).json({ error: "name, slug, timezone, currency, email required" });
  }

  const [biz] = await db
    .insert(businesses)
    .values({
      id: generateId(),
      ownerUserId: userId,
      name,
      slug: slug.toLowerCase(),
      businessType: businessType ?? "salon",
      timezone,
      currency,
      email,
      phoneE164: phoneE164 ?? null,
      onboardingStep: "profile",
    })
    .returning();

  // Also create a default primary location
  await db.insert(locations).values({
    id: generateId(),
    businessId: biz.id,
    name: biz.name,
    countryCode: "GB",
    isPrimary: true,
  });

  res.status(201).json(biz);
});

// ── Business settings ──────────────────────────────────────────────────────────

router.get("/v1/business", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  res.json(biz);
});

router.patch("/v1/business", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const allowed = [
    "name","slug","email","phoneE164","timezone","currency","logoUrl",
    "primaryColor","accentColor","bookingPagePublished","bookingHorizonDays",
    "minimumNoticeMinutes","cancellationNoticeMinutes","slotIncrementMinutes","onboardingStep",
  ] as const;

  const update: Record<string, unknown> = { updatedAt: new Date() };
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }

  const [updated] = await db
    .update(businesses)
    .set(update)
    .where(eq(businesses.id, biz.id))
    .returning();
  res.json(updated);
});

// ── Locations ─────────────────────────────────────────────────────────────────

router.get("/v1/business/locations", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const locs = await db.select().from(locations).where(eq(locations.businessId, biz.id));
  res.json(locs);
});

router.post("/v1/business/locations", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { name, countryCode, ...rest } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });

  const [loc] = await db
    .insert(locations)
    .values({ id: generateId(), businessId: biz.id, name, countryCode: countryCode ?? "GB", ...rest })
    .returning();
  res.status(201).json(loc);
});

router.patch("/v1/business/locations/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [loc] = await db
    .update(locations)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(locations.id, req.params.id), eq(locations.businessId, biz.id)))
    .returning();
  if (!loc) return res.status(404).json({ error: "Location not found" });
  res.json(loc);
});

// ── Staff ─────────────────────────────────────────────────────────────────────

router.get("/v1/business/staff", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const staff = await db.select().from(staffProfiles).where(eq(staffProfiles.businessId, biz.id));
  res.json(staff);
});

router.post("/v1/business/staff", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { displayName, ...rest } = req.body;
  if (!displayName) return res.status(400).json({ error: "displayName required" });

  const [sp] = await db
    .insert(staffProfiles)
    .values({ id: generateId(), businessId: biz.id, displayName, ...rest })
    .returning();
  res.status(201).json(sp);
});

router.patch("/v1/business/staff/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [sp] = await db
    .update(staffProfiles)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(staffProfiles.id, req.params.id), eq(staffProfiles.businessId, biz.id)))
    .returning();
  if (!sp) return res.status(404).json({ error: "Staff profile not found" });
  res.json(sp);
});

router.delete("/v1/business/staff/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .update(staffProfiles)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(staffProfiles.id, req.params.id), eq(staffProfiles.businessId, biz.id)));
  res.status(204).send();
});

// ── Service Categories ────────────────────────────────────────────────────────

router.get("/v1/business/service-categories", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const cats = await db.select().from(serviceCategories).where(eq(serviceCategories.businessId, biz.id));
  res.json(cats);
});

router.post("/v1/business/service-categories", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { name, ...rest } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });

  const [cat] = await db
    .insert(serviceCategories)
    .values({ id: generateId(), businessId: biz.id, name, ...rest })
    .returning();
  res.status(201).json(cat);
});

router.patch("/v1/business/service-categories/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [cat] = await db
    .update(serviceCategories)
    .set(req.body)
    .where(and(eq(serviceCategories.id, req.params.id), eq(serviceCategories.businessId, biz.id)))
    .returning();
  if (!cat) return res.status(404).json({ error: "Category not found" });
  res.json(cat);
});

router.delete("/v1/business/service-categories/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .delete(serviceCategories)
    .where(and(eq(serviceCategories.id, req.params.id), eq(serviceCategories.businessId, biz.id)));
  res.status(204).send();
});

// ── Services ──────────────────────────────────────────────────────────────────

router.get("/v1/business/services", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const svcs = await db
    .select()
    .from(services)
    .where(eq(services.businessId, biz.id));
  res.json(svcs);
});

router.post("/v1/business/services", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { name, durationMinutes, priceMinor, currency, ...rest } = req.body;
  if (!name || !durationMinutes || priceMinor === undefined) {
    return res.status(400).json({ error: "name, durationMinutes, priceMinor required" });
  }

  const [svc] = await db
    .insert(services)
    .values({
      id: generateId(),
      businessId: biz.id,
      name,
      durationMinutes,
      priceMinor,
      currency: currency ?? biz.currency,
      prepBufferMinutes: rest.prepBufferMinutes ?? 0,
      cleanupBufferMinutes: rest.cleanupBufferMinutes ?? 0,
      ...rest,
    })
    .returning();
  res.status(201).json(svc);
});

router.patch("/v1/business/services/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [svc] = await db
    .update(services)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(services.id, req.params.id), eq(services.businessId, biz.id)))
    .returning();
  if (!svc) return res.status(404).json({ error: "Service not found" });
  res.json(svc);
});

router.delete("/v1/business/services/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .update(services)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(services.id, req.params.id), eq(services.businessId, biz.id)));
  res.status(204).send();
});

// ── Service ↔ Staff assignments ───────────────────────────────────────────────

router.get("/v1/business/services/:id/staff", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const rows = await db
    .select({ sp: staffProfiles })
    .from(staffServiceAssignments)
    .innerJoin(staffProfiles, eq(staffServiceAssignments.staffProfileId, staffProfiles.id))
    .where(eq(staffServiceAssignments.serviceId, req.params.id));
  res.json(rows.map((r) => r.sp));
});

router.post("/v1/business/services/:id/staff", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { staffProfileId } = req.body;
  if (!staffProfileId) return res.status(400).json({ error: "staffProfileId required" });

  await db
    .insert(staffServiceAssignments)
    .values({ staffProfileId, serviceId: req.params.id })
    .onConflictDoNothing();
  res.status(201).json({ ok: true });
});

router.delete("/v1/business/services/:id/staff/:staffId", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .delete(staffServiceAssignments)
    .where(
      and(
        eq(staffServiceAssignments.serviceId, req.params.id),
        eq(staffServiceAssignments.staffProfileId, req.params.staffId),
      ),
    );
  res.status(204).send();
});

// ── Availability Rules ────────────────────────────────────────────────────────

router.get("/v1/business/availability-rules", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const rules = await db
    .select({
      rule: availabilityRules,
      staffDisplayName: staffProfiles.displayName,
    })
    .from(availabilityRules)
    .leftJoin(staffProfiles, eq(availabilityRules.staffProfileId, staffProfiles.id))
    .where(eq(availabilityRules.businessId, biz.id));

  res.json(rules.map((r) => ({ ...r.rule, staffDisplayName: r.staffDisplayName ?? null })));
});

router.post("/v1/business/availability-rules", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { dayOfWeek, localStartTime, localEndTime, effectiveFrom, ...rest } = req.body;
  if (dayOfWeek === undefined || !localStartTime || !localEndTime || !effectiveFrom) {
    return res.status(400).json({ error: "dayOfWeek, localStartTime, localEndTime, effectiveFrom required" });
  }

  const [rule] = await db
    .insert(availabilityRules)
    .values({
      id: generateId(),
      businessId: biz.id,
      dayOfWeek,
      localStartTime,
      localEndTime,
      effectiveFrom,
      ...rest,
    })
    .returning();
  res.status(201).json(rule);
});

router.patch("/v1/business/availability-rules/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [rule] = await db
    .update(availabilityRules)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(availabilityRules.id, req.params.id), eq(availabilityRules.businessId, biz.id)))
    .returning();
  if (!rule) return res.status(404).json({ error: "Rule not found" });
  res.json(rule);
});

router.delete("/v1/business/availability-rules/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .delete(availabilityRules)
    .where(and(eq(availabilityRules.id, req.params.id), eq(availabilityRules.businessId, biz.id)));
  res.status(204).send();
});

// ── Availability Exceptions ───────────────────────────────────────────────────

router.get("/v1/business/availability-exceptions", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { startsAfter, endsBefore } = req.query as Record<string, string>;

  const conditions = [eq(availabilityExceptions.businessId, biz.id)];
  if (startsAfter) conditions.push(gte(availabilityExceptions.startsAt, new Date(startsAfter)));
  if (endsBefore) conditions.push(lte(availabilityExceptions.endsAt, new Date(endsBefore)));

  const rows = await db
    .select({
      ex: availabilityExceptions,
      staffDisplayName: staffProfiles.displayName,
    })
    .from(availabilityExceptions)
    .leftJoin(staffProfiles, eq(availabilityExceptions.staffProfileId, staffProfiles.id))
    .where(and(...conditions));

  res.json(rows.map((r) => ({ ...r.ex, staffDisplayName: r.staffDisplayName ?? null })));
});

router.post("/v1/business/availability-exceptions", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;
  const { exceptionType, startsAt, endsAt, ...rest } = req.body;
  if (!exceptionType || !startsAt || !endsAt) {
    return res.status(400).json({ error: "exceptionType, startsAt, endsAt required" });
  }

  const [ex] = await db
    .insert(availabilityExceptions)
    .values({
      id: generateId(),
      businessId: biz.id,
      exceptionType,
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      ...rest,
    })
    .returning();
  res.status(201).json(ex);
});

router.delete("/v1/business/availability-exceptions/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  await db
    .delete(availabilityExceptions)
    .where(and(eq(availabilityExceptions.id, req.params.id), eq(availabilityExceptions.businessId, biz.id)));
  res.status(204).send();
});

// ── Calendar ──────────────────────────────────────────────────────────────────

router.get("/v1/business/calendar", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { date, view = "day" } = req.query as Record<string, string>;
  if (!date) return res.status(400).json({ error: "date required" });

  let endDate = date;
  if (view === "week") {
    const d = new Date(date + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + 6);
    endDate = d.toISOString().slice(0, 10);
  }

  const rows = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.businessId, biz.id),
        gte(bookings.startsAt, new Date(date + "T00:00:00Z")),
        lte(bookings.startsAt, new Date(endDate + "T23:59:59Z")),
      ),
    )
    .orderBy(bookings.startsAt);

  res.json({ date, view, bookings: rows });
});

// ── Bookings ──────────────────────────────────────────────────────────────────

router.get("/v1/business/bookings", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { status, startsAfter, startsBefore, staffProfileId, limit = "50", cursor } = req.query as Record<string, string>;

  const conditions = [eq(bookings.businessId, biz.id)];
  if (status) conditions.push(eq(bookings.status, status as any));
  if (startsAfter) conditions.push(gte(bookings.startsAt, new Date(startsAfter)));
  if (startsBefore) conditions.push(lte(bookings.startsAt, new Date(startsBefore)));
  if (staffProfileId) conditions.push(eq(bookings.staffProfileId, staffProfileId));
  if (cursor) conditions.push(lte(bookings.startsAt, new Date(cursor)));

  const rows = await db
    .select()
    .from(bookings)
    .where(and(...conditions))
    .orderBy(desc(bookings.startsAt))
    .limit(Number(limit) + 1);

  const hasMore = rows.length > Number(limit);
  const items = hasMore ? rows.slice(0, Number(limit)) : rows;
  const nextCursor = hasMore ? items[items.length - 1].startsAt.toISOString() : null;

  res.json({ items, nextCursor, total: items.length });
});

router.post("/v1/business/bookings", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { serviceId, staffProfileId, locationId, startsAt, customerName, customerEmail, customerPhone, customerNote, internalNote, source } = req.body;
  if (!serviceId || !startsAt || !customerName || !customerEmail) {
    return res.status(400).json({ error: "serviceId, startsAt, customerName, customerEmail required" });
  }

  const [svc] = await db.select().from(services).where(eq(services.id, serviceId)).limit(1);
  if (!svc) return res.status(404).json({ error: "Service not found" });

  const startsAtDate = new Date(startsAt);
  const endsAtDate = new Date(startsAtDate.getTime() + svc.durationMinutes * 60_000);

  let [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.businessId, biz.id), eq(customers.email, customerEmail.toLowerCase())))
    .limit(1);

  if (!customer) {
    const [c] = await db
      .insert(customers)
      .values({ id: generateId(), businessId: biz.id, displayName: customerName, email: customerEmail.toLowerCase(), phoneE164: customerPhone ?? null })
      .returning();
    customer = c;
  }

  let staffName: string | null = null;
  if (staffProfileId) {
    const [sp] = await db.select({ displayName: staffProfiles.displayName }).from(staffProfiles).where(eq(staffProfiles.id, staffProfileId)).limit(1);
    staffName = sp?.displayName ?? null;
  }

  const [booking] = await db
    .insert(bookings)
    .values({
      id: generateId(),
      publicReference: generateId().slice(0, 8).toUpperCase(),
      businessId: biz.id,
      locationId: locationId ?? null,
      customerId: customer.id,
      serviceId,
      staffProfileId: staffProfileId ?? null,
      status: "confirmed",
      source: source ?? "admin",
      startsAt: startsAtDate,
      endsAt: endsAtDate,
      customerNote: customerNote ?? null,
      internalNote: internalNote ?? null,
      serviceNameSnapshot: svc.name,
      staffNameSnapshot: staffName,
      locationNameSnapshot: null,
      priceMinorSnapshot: svc.priceMinor,
      currencySnapshot: svc.currency,
    })
    .returning();

  res.status(201).json(booking);
});

router.get("/v1/business/bookings/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, req.params.id), eq(bookings.businessId, biz.id)))
    .limit(1);
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  res.json(booking);
});

router.patch("/v1/business/bookings/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [booking] = await db
    .update(bookings)
    .set({ internalNote: req.body.internalNote, customerNote: req.body.customerNote, updatedAt: new Date() })
    .where(and(eq(bookings.id, req.params.id), eq(bookings.businessId, biz.id)))
    .returning();
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  res.json(booking);
});

router.post("/v1/business/bookings/:id/status", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { status } = req.body;
  if (!status) return res.status(400).json({ error: "status required" });

  const [booking] = await db
    .update(bookings)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(bookings.id, req.params.id), eq(bookings.businessId, biz.id)))
    .returning();
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  res.json(booking);
});

// ── Customers ─────────────────────────────────────────────────────────────────

router.get("/v1/business/customers", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const { q, limit = "50" } = req.query as Record<string, string>;

  const conditions = [eq(customers.businessId, biz.id)];
  if (q) conditions.push(ilike(customers.displayName, `%${q}%`));

  const rows = await db
    .select({
      id: customers.id,
      businessId: customers.businessId,
      displayName: customers.displayName,
      email: customers.email,
      phoneE164: customers.phoneE164,
      createdAt: customers.createdAt,
      bookingCount: sql<number>`cast(count(${bookings.id}) as int)`,
      lastBookingAt: sql<string | null>`max(${bookings.startsAt})`,
    })
    .from(customers)
    .leftJoin(bookings, eq(bookings.customerId, customers.id))
    .where(and(...conditions))
    .groupBy(customers.id)
    .orderBy(desc(customers.createdAt))
    .limit(Number(limit) + 1);

  const hasMore = rows.length > Number(limit);
  const items = hasMore ? rows.slice(0, Number(limit)) : rows;
  res.json({ items, nextCursor: null, total: items.length });
});

router.get("/v1/business/customers/:id", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, req.params.id), eq(customers.businessId, biz.id)))
    .limit(1);
  if (!customer) return res.status(404).json({ error: "Customer not found" });

  const bkgs = await db
    .select()
    .from(bookings)
    .where(eq(bookings.customerId, customer.id))
    .orderBy(desc(bookings.startsAt));

  res.json({ ...customer, bookings: bkgs });
});

// ── Analytics ─────────────────────────────────────────────────────────────────

router.get("/v1/business/analytics/summary", async (req, res) => {
  const biz = await requireBusiness(req, res);
  if (!biz) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [todayCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(bookings)
    .where(and(eq(bookings.businessId, biz.id), gte(bookings.startsAt, today), lte(bookings.startsAt, tomorrow)));

  const [upcomingCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(bookings)
    .where(and(eq(bookings.businessId, biz.id), gte(bookings.startsAt, new Date()), eq(bookings.status, "confirmed")));

  const [totalCustomers] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(customers)
    .where(eq(customers.businessId, biz.id));

  const [activeServices] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(services)
    .where(and(eq(services.businessId, biz.id), eq(services.isActive, true)));

  const [activeStaff] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(staffProfiles)
    .where(and(eq(staffProfiles.businessId, biz.id), eq(staffProfiles.isActive, true)));

  const [monthCount] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(bookings)
    .where(and(eq(bookings.businessId, biz.id), gte(bookings.startsAt, monthStart)));

  const recentBookings = await db
    .select()
    .from(bookings)
    .where(eq(bookings.businessId, biz.id))
    .orderBy(desc(bookings.createdAt))
    .limit(5);

  res.json({
    todayBookings: todayCount?.count ?? 0,
    upcomingBookings: upcomingCount?.count ?? 0,
    totalCustomers: totalCustomers?.count ?? 0,
    activeServices: activeServices?.count ?? 0,
    activeStaff: activeStaff?.count ?? 0,
    monthBookings: monthCount?.count ?? 0,
    recentBookings,
  });
});

export default router;
