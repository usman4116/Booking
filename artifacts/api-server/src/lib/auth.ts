import { type Request, type Response } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { businesses } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Require a valid Clerk session; returns userId or sends 401 */
export function requireAuth(req: Request, res: Response): string | null {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return auth.userId;
}

/** Require that the authed user owns a business; returns the business or sends 401/404 */
export async function requireBusiness(req: Request, res: Response) {
  const userId = requireAuth(req, res);
  if (!userId) return null;

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerClerkId, userId))
    .limit(1);

  if (!biz) {
    res.status(404).json({ error: "No business found for this account" });
    return null;
  }

  return biz;
}

/** Check if the authed user is a platform admin (simple env-var approach for MVP) */
export function isAdmin(req: Request): boolean {
  const auth = getAuth(req);
  if (!auth?.userId) return false;
  const adminIds = (process.env.ADMIN_CLERK_IDS ?? "").split(",").filter(Boolean);
  return adminIds.includes(auth.userId);
}

export function requireAdmin(req: Request, res: Response): boolean {
  if (!isAdmin(req)) {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}
