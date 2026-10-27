import { z } from "zod";

export const CouponSchema = z.object({
  code: z.string().min(3).max(20),
  percent: z.number().int().min(1).max(100),
  active: z.boolean(),
  deletedAt: z.string().optional(),
});
export type Coupon = z.infer<typeof CouponSchema>;

/**
 * Every admin change is "set table[key] to a value". Storing before/after makes any change revertible,
 * including reverts themselves (a revert is just another change).
 */
export const AuditEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  actorId: z.string(),
  actorName: z.string(),
  actingAs: z.object({ id: z.string(), name: z.string() }).optional(),
  action: z.enum(["create", "update", "delete", "restore", "revert", "refund", "ban", "unban"]),
  entity: z.string(),
  summary: z.string(),
  table: z.string(),
  key: z.string(),
  before: z.unknown().nullable(),
  after: z.unknown().nullable(),
  revertedBy: z.string().optional(),
  revertOf: z.string().optional(),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
