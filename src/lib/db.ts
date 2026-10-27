import { z } from "zod";
import {
  AccountSchema, AuditEntrySchema, CategorySchema, CouponSchema, CourseSchema, InstructorSchema, QaThreadSchema, UserDataSchema,
  type Account, type AuditEntry, type QaThread, type UserData,
} from "@/lib/schemas";
import { courses } from "@/lib/mock-data";
import { demoUsers, DEMO_PASSWORD } from "@/lib/mock-data/users";
import { seedQa } from "@/lib/mock-data/qa";
import { emptyUserData } from "@/lib/learning/actions";
import { seedDemoStudent } from "@/lib/learning/seed";

/**
 * The mock "database": one JSON blob in localStorage. Everything the real backend will own later
 * lives here, behind the async functions in lib/api. Seed data (lib/mock-data) is never copied in;
 * only what users create or edit is stored, and lib/data/catalog.ts merges the two on read.
 */
const KEY = "kw-db-v1";

const DbSchema = z.object({
  version: z.literal(1),
  users: z.record(z.string(), UserDataSchema),
  qa: z.array(QaThreadSchema),
  // Overlay tables (new fields default so older saved blobs still load).
  courses: z.record(z.string(), CourseSchema).default({}),
  categories: z.record(z.string(), CategorySchema).default({}),
  instructors: z.record(z.string(), InstructorSchema).default({}),
  accounts: z.record(z.string(), AccountSchema).default({}),
  coupons: z.record(z.string(), CouponSchema).default({}),
  hiddenReviews: z.record(z.string(), z.boolean()).default({}),
  audit: z.array(AuditEntrySchema).default([]),
});
export type Db = z.infer<typeof DbSchema>;

/** Tables the admin audit log can set and revert, keyed by a string id. */
export type Table = "courses" | "categories" | "instructors" | "accounts" | "coupons" | "hiddenReviews" | "users";

const DEMO_STUDENT_ID = "u-student";
const now = () => new Date().toISOString();

function seedAccounts(): Record<string, Account> {
  return Object.fromEntries(demoUsers.map((u) => [u.id, { ...u, password: DEMO_PASSWORD, createdAt: "2026-01-05T09:00:00.000Z" }]));
}

function fresh(): Db {
  return {
    version: 1, users: {}, qa: seedQa(), courses: {}, categories: {}, instructors: {},
    accounts: seedAccounts(),
    coupons: {
      WAVE10: { code: "WAVE10", percent: 10, active: true },
      STUDENT20: { code: "STUDENT20", percent: 20, active: true },
    },
    hiddenReviews: {}, audit: [],
  };
}

const hasStorage = () => typeof localStorage !== "undefined";

export function readDb(): Db {
  if (!hasStorage()) return fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = DbSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        const db = parsed.data;
        if (Object.keys(db.accounts).length === 0) db.accounts = seedAccounts();
        if (Object.keys(db.coupons).length === 0) db.coupons = fresh().coupons;
        return db;
      }
    }
  } catch { /* corrupted or blocked storage: start fresh */ }
  return fresh();
}

export function writeDb(db: Db) {
  if (!hasStorage()) return;
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked: changes last for this page only */ }
}

/** Read-modify-write helper. */
export function updateDb<T>(fn: (db: Db) => T): T {
  const db = readDb();
  const out = fn(db);
  writeDb(db);
  return out;
}

// ---------- learner data ----------

export function getUserData(userId: string): UserData {
  const db = readDb();
  if (!db.users[userId]) {
    db.users[userId] = userId === DEMO_STUDENT_ID ? seedDemoStudent(courses, new Date()) : emptyUserData();
    writeDb(db);
  }
  return db.users[userId];
}

export function saveUserData(userId: string, data: UserData) {
  updateDb((db) => { db.users[userId] = data; });
}

/** Every account's learner record. Missing ones (e.g. the demo student who has not logged in yet) are created first. */
export function allUsersData(): Record<string, UserData> {
  if (!hasStorage()) return {};
  for (const a of listAccounts()) getUserData(a.id);
  return readDb().users;
}

// ---------- Q&A ----------

export function getQa(courseSlug: string, lessonId?: string): QaThread[] {
  return readDb().qa.filter((t) => t.courseSlug === courseSlug && (!lessonId || t.lessonId === lessonId)).sort((a, b) => b.at.localeCompare(a.at));
}

export function saveQa(mutate: (threads: QaThread[]) => QaThread[]) {
  updateDb((db) => { db.qa = mutate(db.qa); });
}

// ---------- generic table access (used by the audit log) ----------

export function readEntry(table: Table, key: string): unknown {
  const db = readDb();
  return table === "users" ? db.users[key] : (db[table] as Record<string, unknown>)[key];
}

/** `undefined` removes the entry. */
export function writeEntry(table: Table, key: string, value: unknown) {
  updateDb((db) => {
    const target = (table === "users" ? db.users : db[table]) as Record<string, unknown>;
    if (value === undefined) delete target[key];
    else target[key] = value;
  });
}

// ---------- accounts ----------

export function listAccounts(): Account[] { return Object.values(readDb().accounts); }
export const getAccount = (id: string): Account | undefined => readDb().accounts[id];
export const findAccountByEmail = (email: string): Account | undefined => listAccounts().find((a) => a.email.toLowerCase() === email.trim().toLowerCase() && !a.deletedAt);

// ---------- audit ----------

export const listAudit = (): AuditEntry[] => readDb().audit;

/** "Reset demo data" button: wipes everything back to the seeded state. */
export function resetDb() {
  if (!hasStorage()) return;
  try { localStorage.removeItem(KEY); } catch { /* nothing to reset */ }
}

export const timestamp = now;
