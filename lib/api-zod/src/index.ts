// Zod validation schemas for all API operations.
// TypeScript types are inferred from these schemas via z.infer<typeof Schema>.
// The generated types/ directory is intentionally NOT re-exported here to
// avoid name collisions between Zod schema consts and TypeScript interfaces
// that orval generates with identical names (e.g. GetPublicAvailabilityParams).
export * from "./generated/api";
