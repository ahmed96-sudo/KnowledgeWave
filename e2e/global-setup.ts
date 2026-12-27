import fs from "node:fs";
import path from "node:path";
import { request } from "@playwright/test";

const API = process.env.API_ORIGIN ?? "http://localhost:4000";
const DIR = path.join(__dirname, ".auth");
const ROLES = ["student", "instructor", "admin"] as const;

/**
 * http mode only: log in once per role through the API and keep the session cookies on disk (e2e/.auth, git-ignored).
 * A later run reuses a saved session while the server still accepts it, so repeated runs do not spend the backend's
 * login limit (10 per 15 minutes per IP). Tests must never call "log out" on these sessions: that would end them for everyone.
 */
export default async function globalSetup() {
  if (process.env.PW_API_MODE !== "http") return;
  fs.mkdirSync(DIR, { recursive: true });
  for (const role of ROLES) {
    const file = path.join(DIR, `${role}.json`);
    if (fs.existsSync(file)) {
      const saved = JSON.parse(fs.readFileSync(file, "utf8"));
      const ctx = await request.newContext({ baseURL: API, storageState: { cookies: saved.cookies, origins: [] } });
      const me = await ctx.get("/api/auth/me");
      const ok = me.ok() && (await me.json()).user?.role === role;
      await ctx.dispose();
      if (ok) continue;
    }
    const ctx = await request.newContext({ baseURL: API, extraHTTPHeaders: { "X-Requested-With": "fetch" } });
    const res = await ctx.post("/api/auth/login", { data: { email: `${role}@knowledgewave.dev`, password: "demo1234" } });
    if (!res.ok()) {
      const wait = res.headers()["retry-after"];
      throw new Error(`Could not log in as ${role}@knowledgewave.dev (${res.status()}).` + (res.status() === 429 ? ` The login limit is used up; try again in ${wait ?? "up to 15 minutes"} s.` : " Is the backend running and seeded (npm run seed)?"));
    }
    const state = await ctx.storageState();
    fs.writeFileSync(file, JSON.stringify({ cookies: state.cookies, user: await res.json() }, null, 2));
    await ctx.dispose();
  }
  await requireFreshDatabase();
}

/**
 * The read-only specs assert the freshly seeded data (the demo learner's level, 3 users, the resume lesson...) and several specs
 * change the demo learner (mark lessons complete, mark notifications read). A second run on the same database would fail with
 * confusing messages, so stop here with the fix. `E2E_ALLOW_DIRTY=1` skips the check (fine for `http-flows.spec.ts`, which brings its own data).
 */
async function requireFreshDatabase() {
  if (process.env.E2E_ALLOW_DIRTY) return;
  const admin = JSON.parse(fs.readFileSync(path.join(DIR, "admin.json"), "utf8"));
  const ctx = await request.newContext({ baseURL: API, storageState: { cookies: admin.cookies, origins: [] } });
  const [users, orders] = await Promise.all([ctx.get("/api/admin/users"), ctx.get("/api/admin/orders")]);
  const userCount = users.ok() ? (await users.json()).length : -1;
  const orderCount = orders.ok() ? (await orders.json()).length : -1;
  await ctx.dispose();
  if (userCount !== 3 || orderCount !== 0) {
    throw new Error(
      `The backend database is not freshly seeded (${userCount} users, ${orderCount} orders; expected 3 and 0).\n` +
        "Reset it, then run again:  cd ../KnowledgeWaveBackend && npx prisma migrate reset --force && npm run seed\n" +
        "(To run only http-flows.spec.ts on a used database: E2E_ALLOW_DIRTY=1 PW_API_MODE=http npx playwright test e2e/http-flows.spec.ts)",
    );
  }
}
