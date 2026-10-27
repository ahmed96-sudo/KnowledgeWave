import { expect, test } from "@playwright/test";
import { open } from "./support";

test.describe("catalog", () => {
  test("filters by category from the URL and shows removable chips", async ({ page }) => {
    await open(page, "/en/courses?category=design");
    await expect(page.getByText("4 courses")).toBeVisible();
    await expect(page.getByRole("link", { name: "UI/UX Design with Figma" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Complete JavaScript Guide" })).toHaveCount(0);
    await page.getByRole("button", { name: /Design/ }).filter({ hasText: "Remove filter" }).click();
    await expect(page).not.toHaveURL(/category=/);
  });

  test("combines filters and shows an empty state", async ({ page }) => {
    await open(page, "/en/courses?q=zzzzzz");
    await expect(page.getByText("No courses match your filters")).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).last().click();
    await expect(page.getByText(/\d+ courses/)).toBeVisible();
  });

  test("sorts and paginates", async ({ page }) => {
    await open(page, "/en/courses");
    await expect(page.getByRole("navigation", { name: "Pagination" })).toBeVisible();
    await page.getByRole("button", { name: "2", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByLabel("Sort by").selectOption("price-asc");
    await expect(page).toHaveURL(/sort=price-asc/);
  });

  test("free filter only lists free courses", async ({ page }) => {
    await open(page, "/en/courses?price=free");
    const prices = page.locator("article").getByText("Free", { exact: true });
    await expect(prices.first()).toBeVisible();
    await expect(page.locator("article").getByText(/^\$\d/)).toHaveCount(0);
  });
});

test.describe("search", () => {
  test("live suggestions navigate to a course", async ({ page }) => {
    await open(page, "/en");
    const box = page.getByRole("combobox", { name: "Search the catalog" }).first();
    await box.fill("react");
    await page.getByRole("option", { name: /React from Scratch/ }).click();
    await expect(page).toHaveURL(/\/en\/courses\/react-from-scratch/);
  });

  test("works in Arabic with letter variants", async ({ page }) => {
    await open(page, "/ar");
    await page.getByRole("combobox").first().fill("بايثون");
    await expect(page.getByRole("option", { name: /بايثون للمبتدئين/ })).toBeVisible();
  });

  test("Enter goes to the filtered catalog and remembers recent searches", async ({ page }) => {
    await open(page, "/en");
    const box = page.getByRole("combobox", { name: "Search the catalog" }).first();
    await box.fill("seo");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/en\/courses\?q=seo/);
    await box.fill("");
    await expect(page.getByText("Recent searches")).toBeVisible();
  });

  test("command palette opens with Ctrl+K and navigates", async ({ page }) => {
    await open(page, "/en");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    await page.keyboard.type("pricing");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/en\/pricing/);
  });
});

test.describe("language and theme", () => {
  test("switching to Arabic flips the page to RTL and keeps the route", async ({ page }) => {
    await open(page, "/en/pricing");
    await page.getByRole("button", { name: "Switch language" }).first().click();
    await expect(page).toHaveURL(/\/ar\/pricing/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("أسعار");
  });

  test("home hero renders in both languages", async ({ page }) => {
    await open(page, "/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("learn");
    await open(page, "/ar");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("أفضل");
  });

  test("dark theme applies and persists across reloads", async ({ page }) => {
    await open(page, "/en");
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitem", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("no console errors while switching language", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|youtube|net::/i.test(m.text())) errors.push(m.text()); });
    await open(page, "/en");
    await page.getByRole("button", { name: "Switch language" }).first().click();
    await expect(page).toHaveURL(/\/ar/);
    await page.getByRole("button", { name: "تغيير اللغة" }).first().click();
    await expect(page).toHaveURL(/\/en/);
    expect(errors).toEqual([]);
  });
});

test.describe("course page", () => {
  test("shows details, curriculum, reviews and related courses", async ({ page }) => {
    await open(page, "/en/courses/react-from-scratch");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("React from Scratch with Tailwind");
    await expect(page.getByRole("heading", { name: "What you’ll learn" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Foundations/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Learner reviews" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Related courses" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to cart" }).first()).toBeVisible();
  });

  test("unknown course shows a friendly message", async ({ page }) => {
    await open(page, "/en/courses/does-not-exist");
    await expect(page.getByText("We couldn’t find that course")).toBeVisible();
  });

  test("unknown URL shows the localized 404", async ({ page }) => {
    await page.goto("/ar/nope");
    await expect(page.getByText("تعذّر العثور على هذه الصفحة")).toBeVisible();
  });
});
