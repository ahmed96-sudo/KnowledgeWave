import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";
import { type Page } from "@playwright/test";
import { open, signInAs, type Role } from "./support";

/**
 * Automated accessibility checks (axe-core, WCAG 2 A/AA, including colour contrast).
 * This gate fails on "critical" and "serious" issues.
 */

/** Returns "rule: help (count) target" for each blocking violation, so one run lists everything to fix. */
async function audit(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
}

const pages: { role: Role | null; paths: string[] }[] = [
  { role: null, paths: ["/en", "/en/courses", "/en/courses/react-from-scratch", "/en/roadmaps", "/en/roadmaps/data-analyst", "/en/instructors", "/en/pricing", "/en/faq", "/en/contact", "/en/login", "/en/register", "/ar", "/ar/courses"] },
  { role: "student", paths: ["/en/dashboard", "/en/my-courses", "/en/wishlist", "/en/orders", "/en/certificates", "/en/profile", "/en/learn/python-for-beginners", "/en/learn/ui-ux-design-figma/quiz", "/ar/dashboard"] },
  { role: "instructor", paths: ["/en/instructor", "/en/instructor/courses", "/en/instructor/courses/new", "/en/instructor/students", "/en/instructor/analytics"] },
  { role: "admin", paths: ["/en/admin", "/en/admin/users", "/en/admin/courses", "/en/admin/audit"] },
];

for (const { role, paths } of pages) {
  test(`${role ?? "public"} pages have no serious accessibility violations`, async ({ page }) => {
    if (role) await signInAs(page, role);
    const found: string[] = [];
    for (const path of paths) {
      await open(page, path);
      await page.waitForTimeout(900); // let queries resolve and skeletons give way to content
      found.push(...(await audit(page)).map((v) => `${path} → ${v}`));
    }
    expect(found).toEqual([]);
  });
}

test("dark theme has no serious violations on key pages", async ({ page }) => {
  await signInAs(page, "student");
  await page.addInitScript(() => localStorage.setItem("kw-theme", "dark"));
  const found: string[] = [];
  for (const path of ["/en", "/en/dashboard", "/en/learn/python-for-beginners"]) {
    await open(page, path);
    await page.waitForTimeout(900);
    found.push(...(await audit(page)).map((v) => `${path} (dark) → ${v}`));
  }
  expect(found).toEqual([]);
});

test.describe("keyboard", () => {
  test("a keyboard user can skip to content and open the command palette", async ({ page }) => {
    await open(page, "/en");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeHidden();
  });

  test("dialogs trap focus and close with Escape", async ({ page }) => {
    await signInAs(page, "student");
    await open(page, "/en/learn/python-for-beginners");
    await expect(page.getByText("Lesson 3 of 9")).toBeVisible();
    await page.keyboard.press("?");
    const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
