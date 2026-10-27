import type { AuditEntry, User } from "@/lib/schemas";
import { newId } from "@/lib/learning/actions";
import { readDb, readEntry, timestamp, updateDb, writeEntry, type Table } from "@/lib/db";

export type ChangeContext = { actor: User; actingAs?: User };

export type Change = {
  table: Table;
  key: string;
  /** New value; `undefined` removes the entry. */
  after: unknown;
  action: AuditEntry["action"];
  entity: string;
  summary: string;
};

export class ConflictError extends Error {
  constructor() { super("conflict"); }
}

/** JSON with sorted keys, so equal data compares equal regardless of property order. */
const canonical = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(canonical)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canonical(x)]))
  : v;
const sameValue = (a: unknown, b: unknown) => JSON.stringify(canonical(a ?? null)) === JSON.stringify(canonical(b ?? null));

function append(entry: Omit<AuditEntry, "id" | "at">): AuditEntry {
  const full: AuditEntry = { ...entry, id: newId("audit"), at: timestamp() };
  updateDb((db) => { db.audit.unshift(full); });
  return full;
}

/**
 * Applies a change to a table. Real admins are audited (including when they act as someone else),
 * everyone else just writes. Returns the audit entry when one was recorded.
 */
export function commitChange(ctx: ChangeContext | null, change: Change): AuditEntry | undefined {
  const before = readEntry(change.table, change.key);
  writeEntry(change.table, change.key, change.after);
  if (ctx?.actor.role !== "admin") return undefined;
  return append({
    actorId: ctx.actor.id, actorName: ctx.actor.name,
    actingAs: ctx.actingAs ? { id: ctx.actingAs.id, name: ctx.actingAs.name } : undefined,
    action: change.action, entity: change.entity, summary: change.summary,
    table: change.table, key: change.key, before: before ?? null, after: change.after ?? null,
  });
}

/**
 * Reverts one audit entry by restoring its `before` value. If the entry has changed since
 * (current value differs from what the entry recorded) a ConflictError is thrown unless `force` is set.
 * The revert is itself logged, so reverting a revert acts as redo.
 */
export function revertAudit(ctx: ChangeContext, id: string, force = false): AuditEntry {
  const entry = readDb().audit.find((e) => e.id === id);
  if (!entry) throw new Error("notFound");
  if (entry.revertedBy) throw new Error("alreadyReverted");
  const table = entry.table as Table;
  const current = readEntry(table, entry.key);
  if (!force && !sameValue(current, entry.after)) throw new ConflictError();

  writeEntry(table, entry.key, entry.before ?? undefined);
  const reverted = append({
    actorId: ctx.actor.id, actorName: ctx.actor.name,
    actingAs: ctx.actingAs ? { id: ctx.actingAs.id, name: ctx.actingAs.name } : undefined,
    action: "revert", entity: entry.entity, summary: entry.summary,
    table: entry.table, key: entry.key, before: current ?? null, after: entry.before ?? null, revertOf: entry.id,
  });
  updateDb((db) => { const e = db.audit.find((x) => x.id === id); if (e) e.revertedBy = reverted.id; });
  return reverted;
}
