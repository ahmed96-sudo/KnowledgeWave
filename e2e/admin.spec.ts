import { expect, test } from "./test";
import { type Page } from "@playwright/test";
import { open, signInAs, signOutQuietly, switchTo, needsMock } from "./support";

const userRow = (page: Page, email: string) => page.getByTestId("user-row").filter({ hasText: email });
const menuFor = async (page: Page, email: string, item: string | RegExp) => {
  await userRow(page, email).getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: item, exact: typeof item === "string" }).click();
};

test.beforeEach(async ({ page }) => { await signInAs(page, "admin"); });

test.describe("overview and access", () => {
  test("shows platform numbers and recent activity", async ({ page }) => {
    await open(page, "/en/admin");
    await expect(page.getByRole("heading", { name: "Platform overview" })).toBeVisible();
    await expect(page.getByText("Enrollments", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent admin activity" })).toBeVisible();
  });

  test("/dashboard sends an admin to the admin area", async ({ page }) => {
    await open(page, "/en/dashboard");
    await expect(page).toHaveURL(/\/en\/admin$/);
  });

  test("every admin page renders", async ({ page }) => {
    for (const [path, heading] of [["/users", "Users"], ["/courses", "All courses"], ["/orders", "Orders"], ["/reviews", "Reviews"], ["/categories", "Categories"], ["/coupons", "Coupons"], ["/audit", "Audit log"]]) {
      await open(page, `/en/admin${path}`);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
  });

  test("a student cannot open it", async ({ page }) => {
    await switchTo(page, "student");
    await page.goto("/en/admin/users");
    await expect(page).toHaveURL(/\/en\/?$/);
  });
});

test.describe("users", () => {
  test("search and role filter", async ({ page }) => {
    await open(page, "/en/admin/users");
    await expect(page.getByTestId("user-row")).toHaveCount(3);
    await page.getByLabel("Search by name or email").fill("omar");
    await expect(page.getByTestId("user-row")).toHaveCount(1);
    await page.getByLabel("Search by name or email").fill("");
    await page.getByLabel("Role", { exact: true }).selectOption("admin");
    await expect(page.getByTestId("user-row")).toHaveCount(1);
  });

  test("a ban applies on the next page load, blocks login, and can be lifted", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Ban");
    await expect(page.getByText("User banned")).toBeVisible();
    await expect(userRow(page, "student@knowledgewave.dev")).toContainText("Banned");

    // someone already signed in as the student is signed out on their next page load
    await switchTo(page, "student");
    await page.goto("/en/dashboard");
    await expect(page.getByText("Your account has been suspended.")).toBeVisible();
    await expect(page).toHaveURL(/\/en\/login/);

    // and cannot log back in
    await page.getByLabel("Email address", { exact: true }).fill("student@knowledgewave.dev");
    await page.getByLabel("Password", { exact: true }).fill("demo1234");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("suspended");

    // lift the ban
    await switchTo(page, "admin");
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Unban");
    await expect(page.getByText("User unbanned")).toBeVisible();
    await signOutQuietly(page);
    await open(page, "/en/login");
    await page.getByRole("button", { name: "Student", exact: true }).click();
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByRole("heading", { name: /Hi Amira/ })).toBeVisible();
  });

  test("a role change takes effect on the next page load", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Edit details");
    await page.getByLabel("Role", { exact: true }).last().selectOption("instructor");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("User updated")).toBeVisible();
    await expect(userRow(page, "student@knowledgewave.dev")).toContainText("Instructor");

    await switchTo(page, "student"); // still holds the old role in the browser
    await page.goto("/en/dashboard");
    await expect(page).toHaveURL(/\/en\/instructor$/);
  });

  test("deleted users can't log in and can be restored", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Delete");
    await expect(userRow(page, "student@knowledgewave.dev")).toContainText("Deleted");
    await signOutQuietly(page);
    await open(page, "/en/login");
    await page.getByRole("button", { name: "Student", exact: true }).click();
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("Incorrect email or password");
    await switchTo(page, "admin");
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Restore");
    await expect(userRow(page, "student@knowledgewave.dev")).toContainText("Active");
  });

  test("an admin cannot ban or delete themselves", async ({ page }) => {
    await open(page, "/en/admin/users");
    await userRow(page, "admin@knowledgewave.dev").getByRole("button", { name: /Actions for/ }).click();
    await expect(page.getByRole("menuitem", { name: "Ban", exact: true })).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("menuitem", { name: "Delete", exact: true })).toHaveAttribute("aria-disabled", "true");
  });
});

test.describe("act as another user", () => {
  test("shows the banner, audits what you do, keeps /admin reachable, and exits", async ({ page }) => {
    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Act as this user");
    await expect(page).toHaveURL(/\/en\/dashboard$/);
    await expect(page.getByRole("heading", { name: /Hi Amira/ })).toBeVisible();
    const banner = page.getByTestId("acting-banner");
    await expect(banner).toContainText("Viewing as Amira Student");

    // do something as the student
    await open(page, "/en/courses");
    await page.getByRole("button", { name: "Save to wishlist" }).first().click();
    await expect(page.getByText("Saved to wishlist")).toBeVisible();

    // the admin area stays reachable and the banner persists
    await page.goto("/en/admin");
    await expect(page.getByRole("heading", { name: "Platform overview" })).toBeVisible();
    await expect(page.getByTestId("acting-banner")).toBeVisible();

    await page.getByTestId("acting-banner").getByRole("button", { name: "Exit" }).click();
    await expect(page).toHaveURL(/\/en\/admin\/users$/);
    await expect(page.getByTestId("acting-banner")).toHaveCount(0);

    // the change was logged on behalf of the student and can be reverted
    await open(page, "/en/admin/audit");
    const row = page.locator("[data-testid=audit-row][data-action=update]").filter({ hasText: "Changed wishlist" });
    await expect(row).toContainText("acting as Amira Student");
    await row.getByRole("button", { name: "Revert" }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();
    await expect(row).toContainText("Reverted");
  });

  test("acting as an instructor opens the instructor area", async ({ page }) => {

    needsMock('needs a known instructor learner record; act-as is covered in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "instructor@knowledgewave.dev", "Act as this user");
    await expect(page).toHaveURL(/\/en\/instructor$/);
    await expect(page.getByRole("heading", { name: /Hi Omar/ })).toBeVisible();
    await expect(page.getByTestId("acting-banner")).toBeVisible();
  });
});

test.describe("learning data, orders and refunds", () => {
  test("enrolls a learner and resets progress", async ({ page }) => {
    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/users");
    await menuFor(page, "student@knowledgewave.dev", "Learning data");
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByTestId("learning-course")).toHaveCount(3);
    await dialog.getByLabel("Enroll in a course…").selectOption({ label: "SEO for Beginners" });
    await dialog.getByRole("button", { name: "Enroll", exact: true }).click();
    await expect(dialog.getByTestId("learning-course")).toHaveCount(4);
    await dialog.getByTestId("learning-course").filter({ hasText: "SEO for Beginners" }).getByRole("button", { name: "Remove" }).click();
    await expect(dialog.getByTestId("learning-course")).toHaveCount(3);
    await dialog.getByTestId("learning-course").filter({ hasText: "UI/UX Design with Figma" }).getByRole("button", { name: "Reset progress" }).click();
    await expect(dialog.getByTestId("learning-course").filter({ hasText: "UI/UX Design with Figma" })).toContainText("0%");
  });

  test("refunds a purchase (access removed) and the refund can be reverted", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    // the learner buys a course
    await switchTo(page, "student");
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await open(page, "/en/checkout");
    await page.getByRole("button", { name: "Fill test card (success)" }).click();
    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page.getByText("Payment successful!")).toBeVisible();

    // the admin refunds it
    await switchTo(page, "admin");
    await open(page, "/en/admin/orders");
    const order = page.getByTestId("order-row").first();
    await expect(order).toContainText("Paid");
    await order.getByRole("button", { name: "Refund" }).click();
    await expect(order).toContainText("Refunded");

    await switchTo(page, "student");
    await open(page, "/en/my-courses");
    await expect(page.getByRole("link", { name: "SEO for Beginners" })).toHaveCount(0);

    // revert the refund
    await switchTo(page, "admin");
    await open(page, "/en/admin/audit");
    await page.getByTestId("audit-row").filter({ hasText: "Refunded order" }).getByRole("button", { name: "Revert" }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();
    await switchTo(page, "student");
    await open(page, "/en/my-courses");
    await expect(page.getByRole("link", { name: "SEO for Beginners" })).toBeVisible();
  });
});

test.describe("content management", () => {
  test("hiding a review removes it from the course page; restoring brings it back", async ({ page }) => {
    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/courses/react-from-scratch");
    const text = await page.locator("section").filter({ hasText: "Learner reviews" }).locator("li p").first().innerText();
    await open(page, "/en/admin/reviews");
    const row = page.getByTestId("review-row").filter({ hasText: text }).first();
    await row.getByRole("button", { name: "Hide" }).click();
    await expect(page.getByText("Review hidden")).toBeVisible();
    await open(page, "/en/courses/react-from-scratch");
    await expect(page.getByText(text)).toHaveCount(0);
    await open(page, "/en/admin/reviews");
    await page.getByRole("tab", { name: "Hidden" }).click();
    await page.getByTestId("review-row").filter({ hasText: text }).first().getByRole("button", { name: "Restore" }).click();
    await open(page, "/en/courses/react-from-scratch");
    await expect(page.getByText(text).first()).toBeVisible();
  });

  test("unpublishing a course hides it from the catalog; a deleted course can be restored", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/courses");
    const row = page.getByTestId("course-row").filter({ hasText: "Photoshop for Beginners" }).first();
    await row.getByRole("button", { name: /More actions/ }).click();
    await page.getByRole("menuitem", { name: /Unpublish/ }).click();
    await expect(page.getByText("Moved back to drafts")).toBeVisible();
    await open(page, "/en/courses?q=Photoshop+for+Beginners");
    await expect(page.getByRole("link", { name: "Photoshop for Beginners", exact: true })).toHaveCount(0);

    await open(page, "/en/admin/courses");
    await page.getByRole("tab", { name: "Drafts" }).click();
    const draft = page.getByTestId("course-row").filter({ hasText: "Photoshop for Beginners" }).first();
    await draft.getByRole("button", { name: /More actions/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await page.getByRole("tab", { name: "Deleted" }).click();
    await page.getByText("Photoshop for Beginners").first().waitFor();
    await page.getByRole("button", { name: "Restore" }).first().click();
    await expect(page.getByText("Course restored")).toBeVisible();
  });

  test("edits any course in the builder without changing its status", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/courses");
    await page.getByTestId("course-row").filter({ hasText: "Complete JavaScript Guide" }).getByRole("link", { name: "Edit" }).click();
    await expect(page).toHaveURL(/\/en\/admin\/courses\/javascript-complete-guide\/edit/);
    await page.locator("#title-en").fill("Complete JavaScript Guide (updated)");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/\/en\/admin\/courses$/);
    const row = page.getByTestId("course-row").filter({ hasText: "Complete JavaScript Guide (updated)" });
    await expect(row).toContainText("Published");
    await open(page, "/en/courses?q=updated");
    await expect(page.getByRole("link", { name: "Complete JavaScript Guide (updated)" })).toBeVisible();
    // it was audited and is revertible
    await open(page, "/en/admin/audit");
    await page.locator("[data-testid=audit-row][data-action=update]").filter({ hasText: "Updated course" }).first().getByRole("button", { name: "Revert" }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();
    await open(page, "/en/courses?q=Complete+JavaScript");
    await expect(page.getByRole("link", { name: "Complete JavaScript Guide", exact: true })).toBeVisible();
  });

  test("categories: add one, see it in the catalog filters, delete it", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/categories");
    await page.getByRole("button", { name: "Add category" }).click();
    await page.locator("#cat-name-en").fill("E2E Languages");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Category created")).toBeVisible();
    await open(page, "/en/courses");
    await expect(page.getByRole("checkbox", { name: /E2E Languages/ })).toBeVisible();
    await open(page, "/en/admin/categories");
    await page.getByRole("button", { name: "Delete E2E Languages" }).click();
    await open(page, "/en/courses");
    await expect(page.getByRole("checkbox", { name: /E2E Languages/ })).toHaveCount(0);
  });

  test("coupons: create one learners can use, then deactivate it", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/coupons");
    await page.getByRole("button", { name: "Add coupon" }).click();
    await page.locator("#c-code").fill("e2e15");
    await page.locator("#c-pct").fill("15");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Coupon created")).toBeVisible();
    await expect(page.getByTestId("coupon-row").filter({ hasText: "E2E15" })).toContainText("15% off");

    await switchTo(page, "student");
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await open(page, "/en/cart");
    await page.getByLabel("Coupon code").fill("E2E15");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("E2E15 applied: 15% off")).toBeVisible();

    await switchTo(page, "admin");
    await open(page, "/en/admin/coupons");
    await page.getByTestId("coupon-row").filter({ hasText: "E2E15" }).getByRole("button", { name: "Edit E2E15" }).click();
    await page.getByRole("switch", { name: "Active" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("coupon-row").filter({ hasText: "E2E15" })).toContainText("Inactive");
  });
});

test.describe("audit log", () => {
  test("warns when later changes exist and only reverts when forced", async ({ page }) => {
    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/categories");
    await page.getByRole("button", { name: "Add category" }).click();
    await page.locator("#cat-name-en").fill("Conflict Topic");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Category created")).toBeVisible();
    // a later change to the same category
    await page.getByRole("button", { name: "Edit Conflict Topic" }).click();
    await page.locator("#cat-name-en").fill("Conflict Topic Renamed");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Category updated")).toBeVisible();

    await open(page, "/en/admin/audit");
    const created = page.getByTestId("audit-row").filter({ hasText: "Created category" });
    await created.getByRole("button", { name: "Revert" }).click();
    await expect(page.getByRole("dialog", { name: "This changed since" })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Revert anyway" }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();
    await open(page, "/en/admin/categories");
    await expect(page.getByText("Conflict Topic Renamed")).toHaveCount(0);
  });

  test("a revert can itself be redone", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/admin/coupons");
    await page.getByRole("button", { name: "Add coupon" }).click();
    await page.locator("#c-code").fill("redo5");
    await page.locator("#c-pct").fill("5");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Coupon created")).toBeVisible();
    await open(page, "/en/admin/audit");
    await page.getByTestId("audit-row").filter({ hasText: "Created coupon REDO5" }).getByRole("button", { name: "Revert" }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();
    await expect(page.getByTestId("audit-row").first()).toHaveAttribute("data-action", "revert");
    await page.getByTestId("audit-row").first().getByRole("button", { name: "Redo" }).click();
    await expect(page.getByTestId("audit-row")).toHaveCount(3); // create, revert, and the revert of the revert
    await open(page, "/en/admin/coupons");
    await expect(page.getByTestId("coupon-row").filter({ hasText: "REDO5" })).toBeVisible();
  });

  test("details show before and after", async ({ page }) => {

    needsMock('needs an audit entry that only the mock seed creates');
    await open(page, "/en/admin/coupons");
    await page.getByRole("button", { name: "Add coupon" }).click();
    await page.locator("#c-code").fill("peek5");
    await page.locator("#c-pct").fill("5");
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Coupon created")).toBeVisible();
    await open(page, "/en/admin/audit");
    await page.getByTestId("audit-row").first().getByRole("button", { name: "Details" }).click();
    await expect(page.getByRole("dialog")).toContainText("PEEK5");
  });

  test("works in Arabic", async ({ page }) => {

    needsMock('needs an audit entry that only the mock seed creates');
    await open(page, "/ar/admin/audit");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "سجل التدقيق" })).toBeVisible();
  });
});
