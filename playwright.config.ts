import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

/**
 * End-to-end tests run against a production build (`next build && next start`).
 *   npm run e2e                      → run everything headless
 *   npm run e2e:ui                   → Playwright's interactive UI
 *   PW_CHANNEL=msedge npm run e2e    → use an installed Edge/Chrome instead of Playwright's Chromium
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
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
