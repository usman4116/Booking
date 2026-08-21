import { Router } from "express";
import { db } from "@workspace/db";
import { businesses, bookings } from "@workspace/db";
import { eq, ilike, desc, sql, and } from "drizzle-orm";
import { requireAdmin } from "../lib/bizAuth";

const router = Router();

router.get("/v1/admin/businesses", async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { q, status, limit = "50" } = req.query as Record<string, string>;
  const conditions: any[] = [];
  if (q) conditions.push(ilike(businesses.name, `%${q}%`));
  if (status) conditions.push(eq(businesses.status, status as any));

  const rows = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      status: businesses.status,
      email: businesses.email,
      timezone: businesses.timezone,
      bookingPagePublished: businesses.bookingPagePublished,
      createdAt: businesses.createdAt,
      bookingCount: sql<number>`cast(count(${bookings.id}) as int)`,
      activeStaff: sql<number>`0`,
      activeServices: sql<number>`0`,
    })
    .from(businesses)
    .leftJoin(bookings, eq(bookings.businessId, businesses.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(businesses.id)
    .orderBy(desc(businesses.createdAt))
    .limit(Number(limit) + 1);

  const hasMore = rows.length > Number(limit);
  const items = hasMore ? rows.slice(0, Number(limit)) : rows;
  res.json({ items, nextCursor: null, total: items.length });
});

router.get("/v1/admin/businesses/:id", async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const [biz] = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      name: businesses.name,
      status: businesses.status,
      email: businesses.email,
      timezone: businesses.timezone,
      bookingPagePublished: businesses.bookingPagePublished,
      createdAt: businesses.createdAt,
      bookingCount: sql<number>`cast(count(${bookings.id}) as int)`,
      activeStaff: sql<number>`0`,
      activeServices: sql<number>`0`,
    })
    .from(businesses)
    .leftJoin(bookings, eq(bookings.businessId, businesses.id))
    .where(eq(businesses.id, req.params.id))
    .groupBy(businesses.id)
    .limit(1);

  if (!biz) return res.status(404).json({ error: "Business not found" });
  res.json(biz);
});

router.post("/v1/admin/businesses/:id/suspend", async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const [biz] = await db
    .update(businesses)
    .set({ status: "suspended", updatedAt: new Date() })
    .where(eq(businesses.id, req.params.id))
    .returning();
  if (!biz) return res.status(404).json({ error: "Business not found" });
  res.json(biz);
});

router.post("/v1/admin/businesses/:id/reactivate", async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const [biz] = await db
    .update(businesses)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(businesses.id, req.params.id))
    .returning();
  if (!biz) return res.status(404).json({ error: "Business not found" });
  res.json(biz);
});

router.get("/v1/admin/metrics/summary", async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [total] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(businesses);
  const [active] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(businesses).where(eq(businesses.status, "active"));
  const [draft] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(businesses).where(eq(businesses.status, "draft"));
  const [suspended] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(businesses).where(eq(businesses.status, "suspended"));
  const [totalBookings] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(bookings);
  const [monthBookings] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(bookings).where(sql`${bookings.createdAt} >= ${monthStart}`);

  res.json({
    totalBusinesses: total?.count ?? 0,
    activeBusinesses: active?.count ?? 0,
    draftBusinesses: draft?.count ?? 0,
    suspendedBusinesses: suspended?.count ?? 0,
    totalBookingsAllTime: totalBookings?.count ?? 0,
    bookingsThisMonth: monthBookings?.count ?? 0,
  });
});

export default router;
