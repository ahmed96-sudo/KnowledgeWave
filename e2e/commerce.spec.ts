import { expect, test } from "@playwright/test";
import { open, signInAs, needsMock } from "./support";

test.describe("cart and checkout", () => {
  test("buys a paid course with a coupon, handles a declined card first, then shows the receipt", async ({ page }) => {
    needsMock('buys a course for the shared demo student; http-flows.spec.ts does it with a fresh learner');
    await signInAs(page, "student");
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await expect(page.getByText("Added to your cart")).toBeVisible();

    await open(page, "/en/cart");
    await expect(page.getByRole("link", { name: "SEO for Beginners" })).toBeVisible();
    await page.getByLabel("Coupon code").fill("wave10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("WAVE10 applied: 10% off")).toBeVisible();
    await page.getByRole("button", { name: "Checkout" }).click();

    await expect(page).toHaveURL(/\/en\/checkout/);
    await expect(page.getByText("Demo payment: no real charge")).toBeVisible();

    // Declined card first
    await page.getByRole("button", { name: "Fill test card (declined)" }).click();
    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page.locator("main").getByRole("alert").filter({ hasText: "declined" })).toBeVisible();

    // Then a successful card
    await page.getByRole("button", { name: "Fill test card (success)" }).click();
    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page).toHaveURL(/\/en\/orders\/KW-.*new=1/);
    await expect(page.getByText("Payment successful!")).toBeVisible();
    await expect(page.getByText("Discount (WAVE10)")).toBeVisible();
    await expect(page.getByText("Visa")).toBeVisible();
    await expect(page.getByText("4242")).toBeVisible();

    await open(page, "/en/my-courses");
    await expect(page.getByRole("link", { name: "SEO for Beginners" })).toBeVisible();
    await open(page, "/en/orders");
    await expect(page.getByText("Paid")).toBeVisible();
  });

  test("validates card fields and formats the number as you type", async ({ page }) => {
    await signInAs(page, "student");
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await open(page, "/en/checkout");
    const number = page.getByLabel("Card number");
    await number.fill("4242424242424242");
    await expect(number).toHaveValue("4242 4242 4242 4242");
    await expect(page.getByText("Visa", { exact: true })).toBeVisible();
    await page.getByLabel("Expiry date").fill("0120");
    await expect(page.getByLabel("Expiry date")).toHaveValue("01/20");
    await page.getByLabel("Security code").fill("12");
    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page.getByText("Enter a valid, future expiry (MM/YY).")).toBeVisible();
    await expect(page.getByText("Enter the 3 or 4 digit security code.")).toBeVisible();
  });

  test("free courses enroll without a card", async ({ page }) => {

    needsMock('enrolls the shared demo student');
    await signInAs(page, "student");
    await open(page, "/en/courses/graphic-design-essentials");
    await page.getByRole("button", { name: "Enroll for free" }).first().click();
    await open(page, "/en/checkout");
    await expect(page.getByLabel("Card number")).toHaveCount(0);
    await page.getByRole("button", { name: "Enroll now" }).click();
    await expect(page).toHaveURL(/\/en\/my-courses/);
    await expect(page.getByRole("link", { name: "Graphic Design Essentials" })).toBeVisible();
  });

  test("guests can fill a cart but must log in to check out", async ({ page }) => {
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await open(page, "/en/cart");
    await page.getByRole("button", { name: "Log in to check out" }).click();
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fcheckout/);
  });

  test("an invalid coupon is rejected and the cart can be emptied", async ({ page }) => {
    await open(page, "/en/courses/seo-for-beginners");
    await page.getByRole("button", { name: "Add to cart" }).first().click();
    await open(page, "/en/cart");
    await page.getByLabel("Coupon code").fill("NOPE");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("That code isn’t valid.")).toBeVisible();
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  });
});
