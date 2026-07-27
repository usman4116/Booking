import { randomUUID } from "crypto";

/** Generate a URL-safe compact ID using crypto.randomUUID() */
export function generateId(): string {
  return randomUUID().replace(/-/g, "");
}

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Generate a short human-readable booking reference like "BK-X7K3M" */
export function generateBookingRef(): string {
  let ref = "BK-";
  for (let i = 0; i < 6; i++) {
    ref += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return ref;
}

/** Generate a cryptographically random management token */
export function generateManagementToken(): string {
  return randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
}
