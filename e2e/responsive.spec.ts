import { expect, test } from "@playwright/test";
import { horizontalOverflow, open, signInAs } from "./support";

test.use({ viewport: { width: 390, height: 844 } });

const publicPaths = ["", "/courses", "/courses/react-from-scratch", "/roadmaps/data-analyst", "/instructors", "/pricing", "/about", "/contact", "/faq", "/login", "/register", "/cart"];
const learnerPaths = ["/dashboard", "/my-courses", "/wishlist", "/orders", "/certificates", "/notifications", "/profile", "/learn/python-for-beginners", "/learn/ui-ux-design-figma/quiz"];

for (const lang of ["en", "ar"]) {
  test(`public pages fit a 390px phone (${lang})`, async ({ page }) => {
    for (const p of publicPaths) {
      await open(page, `/${lang}${p}`);
      expect(await horizontalOverflow(page), `${lang}${p} overflows horizontally`).toBeLessThanOrEqual(1);
    }
  });

  test(`learner pages fit a 390px phone (${lang})`, async ({ page }) => {
    await signInAs(page, "student");
    for (const p of learnerPaths) {
      await open(page, `/${lang}${p}`);
      await page.waitForTimeout(600);
      expect(await horizontalOverflow(page), `${lang}${p} overflows horizontally`).toBeLessThanOrEqual(1);
    }
  });
}

const instructorPaths = ["/instructor", "/instructor/courses", "/instructor/courses/new", "/instructor/students", "/instructor/questions", "/instructor/analytics"];
const adminPaths = ["/admin", "/admin/users", "/admin/courses", "/admin/orders", "/admin/reviews", "/admin/categories", "/admin/coupons", "/admin/audit"];

for (const lang of ["en", "ar"]) {
  test(`instructor pages fit a 390px phone (${lang})`, async ({ page }) => {
    await signInAs(page, "instructor");
    for (const p of instructorPaths) {
      await open(page, `/${lang}${p}`);
      await page.waitForTimeout(600);
      expect(await horizontalOverflow(page), `${lang}${p} overflows horizontally`).toBeLessThanOrEqual(1);
    }
  });

  test(`admin pages fit a 390px phone (${lang})`, async ({ page }) => {
    await signInAs(page, "admin");
    for (const p of adminPaths) {
      await open(page, `/${lang}${p}`);
      await page.waitForTimeout(600);
      expect(await horizontalOverflow(page), `${lang}${p} overflows horizontally`).toBeLessThanOrEqual(1);
    }
  });
}
