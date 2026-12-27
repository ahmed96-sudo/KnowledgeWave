import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
// The build must not depend on .env (a developer's .env may say `http`): mock by default, `PW_API_MODE=http` for runs against the backend.
const API_MODE = process.env.PW_API_MODE === "http" ? "http" : "mock";

/**
 * End-to-end tests run against a production build (`next build && next start`).
 *   npm run e2e                      → run everything headless
 *   npm run e2e:ui                   → Playwright's interactive UI
 *   PW_CHANNEL=msedge npm run e2e    → use an installed Edge/Chrome instead of Playwright's Chromium
 *   PW_API_MODE=http npm run e2e     → build in http mode (needs the backend running; see docs/CONNECT_BACKEND.md §7)
 * First time on a machine: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Each worker is a real browser; too many at once starves the machine and causes timing flakes.
  workers: process.env.CI ? 2 : 4,
  // One retry everywhere: a test that only passes on retry is reported as "flaky" so it still gets noticed.
  retries: process.env.CI ? 2 : 1,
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
    command: `NEXT_PUBLIC_API_MODE=${API_MODE} npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
