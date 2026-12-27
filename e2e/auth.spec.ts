import { expect, test } from "@playwright/test";
import { loginViaUi, open, signInAs, needsMock } from "./support";

test.describe("access control", () => {
  test("guests are redirected to login and the destination is kept", async ({ page }) => {
    for (const [path, next] of [["/en/dashboard", "%2Fdashboard"], ["/en/checkout", "%2Fcheckout"], ["/en/admin", "%2Fadmin"], ["/en/learn/python-for-beginners", "%2Flearn%2Fpython-for-beginners"]]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/en/login\\?next=${next}`));
    }
  });

  test("a student cannot open the admin or instructor areas", async ({ page }) => {
    await signInAs(page, "student");
    for (const path of ["/en/admin", "/en/instructor"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/en\/?$/);
    }
  });

  test("only instructors and admins get a My learning item in the account menu", async ({ page }) => {
    await signInAs(page, "student");
    await open(page, "/en/dashboard");
    await page.getByRole("button", { name: /Account menu/ }).click();
    await expect(page.getByRole("menuitem", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "My learning" })).toHaveCount(0);
  });

  test("logged-in users are sent away from the login page", async ({ page }) => {
    await signInAs(page, "student");
    await page.goto("/en/login");
    await expect(page).toHaveURL(/\/en\/dashboard/);
  });
});

test.describe("login, logout and registration", () => {
  test("demo student can log in and out", async ({ page }) => {
    needsMock('logging out would end the saved session that other tests share (http-flows.spec.ts logs in and out with its own session)');
    await loginViaUi(page, "Student");
    await expect(page.getByRole("heading", { name: /Hi Amira/ })).toBeVisible();
    await page.getByRole("button", { name: /Account menu/ }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
    await page.goto("/en/dashboard");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  test("shows an error for a wrong password", async ({ page }) => {
    await open(page, "/en/login");
    await page.getByLabel("Email address", { exact: true }).fill("student@knowledgewave.dev");
    await page.getByLabel("Password", { exact: true }).fill("wrong-password");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("Incorrect email or password");
  });

  test("validates the form before submitting", async ({ page }) => {
    await open(page, "/en/login");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });

  test("a new account can be registered, signs in, and can log in again later", async ({ page }) => {

    needsMock('registration is rate limited (10/hour) and creates permanent users');
    await open(page, "/en/register");
    await page.getByLabel("Full name").fill("Nora Tester");
    await page.getByLabel("Email address", { exact: true }).fill("nora.tester@example.com");
    await page.getByLabel("Password", { exact: true }).fill("a-strong-pass1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: /Hi Nora/ })).toBeVisible();

    await page.getByRole("button", { name: /Account menu/ }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await open(page, "/en/login");
    await page.getByLabel("Email address", { exact: true }).fill("nora.tester@example.com");
    await page.getByLabel("Password", { exact: true }).fill("a-strong-pass1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByRole("heading", { name: /Hi Nora/ })).toBeVisible();
  });

  test("rejects an email that is already registered", async ({ page }) => {

    needsMock('registration is rate limited (10/hour)');
    await open(page, "/en/register");
    await page.getByLabel("Full name").fill("Someone Else");
    await page.getByLabel("Email address", { exact: true }).fill("student@knowledgewave.dev");
    await page.getByLabel("Password", { exact: true }).fill("a-strong-pass1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("already exists");
  });
});
