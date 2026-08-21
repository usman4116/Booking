/**
 * Business-level auth helpers.
 * Uses Replit Auth (req.isAuthenticated / req.user) — no Clerk dependency.
 */
import { type Request, type Response } from "express";
import { db } from "@workspace/db";
import { businesses } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Require a valid session; returns userId or sends 401 */
export function requireAuth(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

/** Require that the authed user owns a business; returns the business or sends 401/404 */
export async function requireBusiness(req: Request, res: Response) {
  const userId = requireAuth(req, res);
  if (!userId) return null;

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerUserId, userId))
    .limit(1);

  if (!biz) {
    res.status(404).json({ error: "No business found for this account" });
    return null;
  }

  return biz;
}

/** Platform admin check — env var list of allowed user IDs */
export function requireAdmin(req: Request, res: Response): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  const adminIds = (process.env.ADMIN_USER_IDS ?? "").split(",").filter(Boolean);
  if (!adminIds.includes(req.user.id)) {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}
