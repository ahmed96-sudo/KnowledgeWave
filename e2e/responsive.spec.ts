import { test } from "./test";
import { expectNoHorizontalOverflow, open, signInAs } from "./support";

test.use({ viewport: { width: 390, height: 844 } });

const publicPaths = ["", "/courses", "/courses/react-from-scratch", "/roadmaps/data-analyst", "/instructors", "/pricing", "/about", "/contact", "/faq", "/login", "/register", "/cart"];
const learnerPaths = ["/dashboard", "/my-courses", "/wishlist", "/orders", "/certificates", "/notifications", "/profile", "/learn/python-for-beginners", "/learn/ui-ux-design-figma/quiz"];

for (const lang of ["en", "ar"]) {
  test(`public pages fit a 390px phone (${lang})`, async ({ page }) => {
    for (const p of publicPaths) {
      await open(page, `/${lang}${p}`);
      await expectNoHorizontalOverflow(page, `${lang}${p}`);
    }
  });

  test(`learner pages fit a 390px phone (${lang})`, async ({ page }) => {
    await signInAs(page, "student");
    for (const p of learnerPaths) {
      await open(page, `/${lang}${p}`);
      await page.waitForTimeout(600);
      await expectNoHorizontalOverflow(page, `${lang}${p}`);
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
      await expectNoHorizontalOverflow(page, `${lang}${p}`);
    }
  });

  test(`admin pages fit a 390px phone (${lang})`, async ({ page }) => {
    await signInAs(page, "admin");
    for (const p of adminPaths) {
      await open(page, `/${lang}${p}`);
      await page.waitForTimeout(600);
      await expectNoHorizontalOverflow(page, `${lang}${p}`);
    }
  });
}

// Fonts differ a little between machines (macOS, Linux CI, phones). Layouts must not depend on text being exactly as wide as on the
// developer's machine: with every letter ~7% wider, the data-heavy pages must still fit the screen (this caught a card whose width
// followed its longest course title).
const wider = [["student", ["/dashboard", "/orders", "/profile"]], ["instructor", ["/instructor", "/instructor/analytics", "/instructor/students"]], ["admin", ["/admin", "/admin/users", "/admin/audit"]]] as const;
for (const [role, paths] of wider) {
  test(`${role} pages still fit a 390px phone with wider text`, async ({ page }) => {
    await signInAs(page, role);
    for (const lang of ["en", "ar"]) {
      for (const p of paths) {
        await open(page, `/${lang}${p}`);
        await page.addStyleTag({ content: "body { letter-spacing: 0.8px; }" });
        await page.waitForTimeout(600);
        await expectNoHorizontalOverflow(page, `${lang}${p} (wider text)`);
      }
    }
  });
}
