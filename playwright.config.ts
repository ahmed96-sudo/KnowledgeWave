import { defineConfig, devices } from "@playwright/test";

// The build must not depend on .env (a developer's .env may say `http`): mock by default, `PW_API_MODE=http` for runs against the backend.
const API_MODE = process.env.PW_API_MODE === "http" ? "http" : "mock";
const IS_HTTP = API_MODE === "http";
// http mode must run on the port the backend's CORS_ORIGIN names (its CSRF check compares the browser's Origin), http://localhost:3000.
const PORT = IS_HTTP ? 3000 : 3200;
const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:4000";
// CI builds the app in its own step (with retries) and sets PW_SKIP_BUILD=1, so this config only serves the finished build.
const BUILD = process.env.PW_SKIP_BUILD ? "" : `NEXT_PUBLIC_API_MODE=${API_MODE} ${IS_HTTP ? `NEXT_PUBLIC_UPLOAD_ORIGIN=${API_ORIGIN} ` : ""}npm run build && `;

/**
 * End-to-end tests run against a production build (`next build && next start`).
 *   npm run e2e                      → run everything headless
 *   npm run e2e:ui                   → Playwright's interactive UI
 *   PW_CHANNEL=msedge npm run e2e    → use an installed Edge/Chrome instead of Playwright's Chromium
 *   E2E_REAL_NETWORK=1 npm run e2e   → let the browser use the real internet (default: offline, see e2e/test.ts)
 *   PW_API_MODE=http npm run e2e     → build in http mode on port 3000 against the running backend (seeded: `npm run seed`), one test at a time.
 *                                      Stop `npm run dev` first. Logs in once per role and reuses the sessions (e2e/.auth).
 *                                      Specs that need the mock's per-browser database are skipped; they say why.
 * First time on a machine: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: IS_HTTP ? "./e2e/global-setup.ts" : undefined,
  fullyParallel: !IS_HTTP, // http mode shares one database, so tests run one at a time
  // Each worker is a real browser; too many at once starves the machine and causes timing flakes.
  workers: IS_HTTP ? 1 : process.env.CI ? 2 : 4,
  // One retry everywhere: a test that only passes on retry is reported as "flaky" so it still gets noticed.
  retries: IS_HTTP ? 0 : process.env.CI ? 2 : 1, // a retried test would repeat its writes on the shared database
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    channel: process.env.PW_CHANNEL || undefined,
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL || undefined } }],
  webServer: {
    command: `${BUILD}npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    // http mode never reuses a server: a leftover dev server could be in another mode. Stop `npm run dev` first (it also uses port 3000).
    reuseExistingServer: !IS_HTTP && !process.env.CI,
    timeout: 300_000,
  },
});
