import { expect, type Page } from "@playwright/test";

export type Role = "student" | "instructor" | "admin";

export const PASSWORD = "demo1234";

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

/** Logs in through the real form using a demo role button. */
export async function loginViaUi(page: Page, role: "Student" | "Instructor" | "Admin") {
  await open(page, "/en/login");
  await page.getByRole("button", { name: role, exact: true }).click();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

/** Pages with no horizontal overflow at the given width (document-level check). */
export const horizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Switches the signed-in user while keeping the same browser storage (and therefore the same mock database). */
export async function switchTo(page: Page, role: Role) {
  if (!page.url().startsWith("http")) await page.goto("/en"); // localStorage needs a real origin
  const user = accounts[role];
  await page.context().addCookies([{ name: "kw_session", value: role, domain: "localhost", path: "/" }]);
  await page.evaluate((u) => localStorage.setItem("kw-session", JSON.stringify({ state: { user: u, realUser: null }, version: 0 })), user);
}

/** Signs out without touching the mock database. */
export async function signOutQuietly(page: Page) {
  if (!page.url().startsWith("http")) await page.goto("/en");
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.setItem("kw-session", JSON.stringify({ state: { user: null, realUser: null }, version: 0 })));
}
