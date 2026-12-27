import fs from "node:fs";
import path from "node:path";
import { expect, test, type Cookie, type Page } from "@playwright/test";

export type Role = "student" | "instructor" | "admin";

export const PASSWORD = "demo1234";

/** `PW_API_MODE=http`: the app talks to the real backend (see playwright.config.ts). Default: the in-browser mock. */
export const isHttp = process.env.PW_API_MODE === "http";

/**
 * First line of a test that only makes sense on the mock: it relies on a fresh per-browser database, or it changes shared data
 * (bans, deletes, purchases, registrations) that other tests and your dev data depend on. http-flows.spec.ts covers the same
 * ground on the real backend with its own unique data. The reason is shown in the report as the skip message.
 */
export const needsMock = (why: string) => test.skip(isHttp, why);

type Stored = { cookies: Cookie[]; user: { id: string; name: string; email: string; role: Role; instructorId?: string } };
/** Sessions saved by global-setup.ts (one login per role per run, or reused from the previous run while still valid). */
const stored = (role: Role): Stored => JSON.parse(fs.readFileSync(path.join(__dirname, ".auth", `${role}.json`), "utf8"));

export const accounts = {
  student: { id: "u-student", name: "Amira Student", email: "student@knowledgewave.dev", role: "student" },
  instructor: { id: "u-instructor", name: "Omar Haddad", email: "instructor@knowledgewave.dev", role: "instructor", instructorId: "omar-haddad" },
  admin: { id: "u-admin", name: "Admin", email: "admin@knowledgewave.dev", role: "admin" },
} as const;

/**
 * Starts the page already signed in (session cookie + persisted store), skipping the login UI.
 * The login flow itself is covered in auth.spec.ts.
 */
export async function signInAs(page: Page, role: Role) {
  if (isHttp) {
    // The real session cookie (httpOnly kw_sid + hint cookies) comes from the saved login: no login request, so no rate limit.
    const { cookies, user } = stored(role);
    await page.context().addCookies(cookies);
    await page.addInitScript((u) => {
      if (!localStorage.getItem("kw-session")) localStorage.setItem("kw-session", JSON.stringify({ state: { user: u, realUser: null }, version: 0 }));
    }, user);
    return;
  }
  await page.context().addCookies([{ name: "kw_session", value: role, domain: "localhost", path: "/" }]);
  await page.addInitScript((user) => {
    if (!localStorage.getItem("kw-session")) localStorage.setItem("kw-session", JSON.stringify({ state: { user, realUser: null }, version: 0 }));
  }, accounts[role]);
}

/** Navigates and waits until React has hydrated, so clicks are never lost. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("body[data-hydrated='true']")).toBeAttached();
}

/**
 * Logs in through the real form. Mock: the demo role button. http: types the demo credentials
 * (each login counts against the backend's 10-per-15-minutes limit, so use it sparingly, and never for the saved sessions).
 */
export async function loginViaUi(page: Page, role: "Student" | "Instructor" | "Admin") {
  await open(page, "/en/login");
  if (isHttp) {
    await page.locator("#email").fill(`${role.toLowerCase()}@knowledgewave.dev`);
    await page.locator("input[type=password]").first().fill(PASSWORD);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    return;
  }
  await page.getByRole("button", { name: role, exact: true }).click();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

/** Pages with no horizontal overflow at the given width (document-level check). */
export const horizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** What sticks out of the viewport (and is not clipped by a scrolling ancestor), so a failure message says WHICH element is too wide. */
export const overflowCulprits = (page: Page) => page.evaluate(() => {
  const vw = window.innerWidth;
  const clipped = (el: Element) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true; return false; };
  return [...document.querySelectorAll("body *")]
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter((x) => x.r.width > 0 && x.r.right > vw + 0.5 && getComputedStyle(x.el).position !== "fixed" && !clipped(x.el))
    .slice(0, 4)
    .map((x) => `+${Math.round(x.r.right - vw)}px <${x.el.tagName.toLowerCase()} class="${String((x.el as HTMLElement).className?.toString?.() ?? "").slice(0, 70)}"> "${(x.el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)}"`);
});

/** No horizontal scrolling at this width. On failure the message lists the elements that are too wide. */
export async function expectNoHorizontalOverflow(page: Page, label: string) {
  const over = await horizontalOverflow(page);
  const who = over > 1 ? (await overflowCulprits(page)).join(" | ") : "";
  expect(over, `${label} overflows horizontally by ${over}px${who ? `: ${who}` : ""}`).toBeLessThanOrEqual(1);
}

/** Switches the signed-in user while keeping the same browser storage (mock: and therefore the same mock database). */
export async function switchTo(page: Page, role: Role) {
  if (!page.url().startsWith("http")) await page.goto("/en"); // localStorage needs a real origin
  const user = isHttp ? stored(role).user : accounts[role];
  if (isHttp) { await page.context().clearCookies(); await page.context().addCookies(stored(role).cookies); }
  else await page.context().addCookies([{ name: "kw_session", value: role, domain: "localhost", path: "/" }]);
  await page.evaluate((u) => localStorage.setItem("kw-session", JSON.stringify({ state: { user: u, realUser: null }, version: 0 })), user);
}

/** Signs the browser out WITHOUT logging out on the server (http: the saved session must stay valid for other tests). */
export async function signOutQuietly(page: Page) {
  if (!page.url().startsWith("http")) await page.goto("/en");
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.setItem("kw-session", JSON.stringify({ state: { user: null, realUser: null }, version: 0 })));
}
