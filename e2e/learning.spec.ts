import { expect, test } from "@playwright/test";
import { open, signInAs, needsMock } from "./support";

test.beforeEach(async ({ page }) => { await signInAs(page, "student"); });

test.describe("dashboard and my courses", () => {
  test("shows the seeded learner's stats, resume card, goal and badges", async ({ page }) => {
    await open(page, "/en/dashboard");
    await expect(page.getByRole("heading", { name: "Hi Amira, welcome back!" })).toBeVisible();
    await expect(page.getByText("Level 3")).toBeVisible();
    await expect(page.getByText("12 days", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Weekly goal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Badges" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
    await expect(page.getByText("Python for Beginners").first()).toBeVisible();
    await page.getByRole("link", { name: /Resume/ }).first().click();
    await expect(page).toHaveURL(/\/en\/learn\/.+\/.+-s\d-l\d/);
  });

  test("lists courses by status in tabs", async ({ page }) => {
    await open(page, "/en/my-courses");
    await expect(page.getByRole("tab", { name: /All \(3\)/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Completed \(1\)/ })).toBeVisible();
    await page.getByRole("tab", { name: /In progress/ }).click();
    await expect(page.locator("[role=tabpanel]")).toHaveCount(1); // the previous panel unmounts after its exit transition
    const panel = page.locator("[role=tabpanel]");
    await expect(panel.getByRole("link", { name: "Python for Beginners" })).toBeVisible();
    await expect(panel.getByRole("link", { name: "UI/UX Design with Figma" })).toHaveCount(0);
  });

  test("opens the earned certificate", async ({ page }) => {
    await open(page, "/en/certificates");
    await page.getByRole("link", { name: /UI\/UX Design with Figma/ }).click();
    await expect(page.getByRole("heading", { name: "Certificate of Completion" })).toBeVisible();
    await expect(page.getByText("Amira Student", { exact: true })).toBeVisible();
    await expect(page.getByText(/Certificate ID: CERT-/)).toBeVisible();
  });

  test("a finished course can be reviewed and the review shows on the course page", async ({ page }) => {

    needsMock("rewrites the shared demo student's review");
    await open(page, "/en/my-courses");
    await page.getByRole("button", { name: "Edit your review" }).click();
    await page.getByRole("radio", { name: "4 stars" }).click();
    await page.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByText("Thanks for your review!")).toBeVisible();
    await open(page, "/en/courses/ui-ux-design-figma");
    await expect(page.getByText("Your review")).toBeVisible();
  });
});

test.describe("course player", () => {
  const lesson = "/en/learn/python-for-beginners/python-for-beginners-s1-l3";

  test("resumes at the right lesson, mounts the video and tracks progress", async ({ page }) => {
    await open(page, "/en/learn/python-for-beginners");
    await expect(page).toHaveURL(/python-for-beginners-s1-l3/);
    await expect(page.getByText("Lesson 3 of 9")).toBeVisible();
    await expect(page.getByText("2 of 9 lessons · 22%")).toBeVisible();
    await expect(page.locator("iframe[src*='youtube']")).toBeAttached({ timeout: 25_000 });

    await page.getByRole("button", { name: "Mark complete" }).click();
    await expect(page.getByText("+20 XP")).toBeVisible();
    await expect(page.getByText("3 of 9 lessons · 33%")).toBeVisible();
    await expect(page.getByText("Completed", { exact: true })).toBeVisible();
  });

  test("next and previous lesson navigation, and the keyboard shortcuts", async ({ page }) => {
    await open(page, lesson);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/s2-l1/);
    await page.keyboard.press("p");
    await expect(page).toHaveURL(/s1-l3/);
    await page.keyboard.press("?");
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("n");
    await expect(page).toHaveURL(/s2-l1/);
  });

  test("notes are saved with a timestamp and can be deleted", async ({ page }) => {
    await open(page, lesson);
    await page.getByRole("tab", { name: "Notes" }).click();
    await page.getByLabel("New note").fill("Remember this idea");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Remember this idea")).toBeVisible();
    await page.reload();
    await page.getByRole("tab", { name: "Notes" }).click();
    await expect(page.getByText("Remember this idea")).toBeVisible();
    await page.getByRole("button", { name: "Delete note" }).click();
    await expect(page.getByText("Remember this idea")).toHaveCount(0);
  });

  test("resources download as real files", async ({ page }) => {
    await open(page, lesson);
    await page.getByRole("tab", { name: "Resources" }).click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).first().click()]);
    expect(download.suggestedFilename()).toBe("python-for-beginners-outline.md");
  });

  test("Q&A shows seeded threads and accepts a new question", async ({ page }) => {

    needsMock('posts a permanent question');
    await open(page, "/en/learn/python-for-beginners/python-for-beginners-s1-l1");
    await page.getByRole("tab", { name: "Q&A" }).click();
    await expect(page.getByText("Could you suggest some extra practice")).toBeVisible();
    await page.getByLabel("Your question").fill("How do I install Python?");
    await page.getByRole("button", { name: "Ask question" }).click();
    await expect(page.getByText("How do I install Python?")).toBeVisible();
  });

  test("theater mode: full-width video, sidebar below, no reload, persisted, T toggles", async ({ page }) => {
    await open(page, lesson);
    await expect(page.locator("iframe[src*='youtube']")).toBeAttached({ timeout: 25_000 });
    const frame = await page.locator("iframe[src*='youtube']").elementHandle();
    const stage = page.locator("[data-theater] > div").first();
    const sidebar = page.getByRole("complementary", { name: "Course content" });
    const vw = page.viewportSize()!.width;

    const normal = (await stage.boundingBox())!;
    const sideNormal = (await sidebar.boundingBox())!;
    expect(sideNormal.x, "sidebar starts to the right of the video").toBeGreaterThan(normal.x + normal.width - 5);
    expect(normal.width).toBeLessThan(vw * 0.8);

    await page.getByTestId("theater-toggle").click();
    await expect(page.locator("[data-theater]")).toHaveAttribute("data-theater", "true");
    const wide = (await stage.boundingBox())!;
    const sideWide = (await sidebar.boundingBox())!;
    expect(wide.width, "video band spans the viewport").toBeGreaterThanOrEqual(vw - 2);
    expect(sideWide.y, "sidebar moves below the video").toBeGreaterThan(wide.y + wide.height - 5);
    expect(await frame!.evaluate((el) => el.isConnected), "the player is not remounted").toBe(true);
    await expect(page.locator("html")).not.toHaveClass(/dark/); // theater is layout, not a theme

    await page.reload();
    await expect(page.locator("[data-theater]")).toHaveAttribute("data-theater", "true");
    await page.keyboard.press("t");
    await expect(page.locator("[data-theater]")).toHaveAttribute("data-theater", "false");
  });

  test("a course you don't own shows the enroll gate", async ({ page }) => {
    await open(page, "/en/learn/seo-for-beginners");
    await expect(page.getByText("Enroll to watch the lessons")).toBeVisible();
    await expect(page.getByRole("button", { name: /Buy for/ })).toBeVisible();
  });
});

test.describe("quiz and certificates", () => {
  test("is locked until every lesson is complete", async ({ page }) => {
    await open(page, "/en/learn/python-for-beginners/quiz");
    await expect(page.getByText("The quiz is locked")).toBeVisible();
  });

  test("passing the quiz shows the review of answers", async ({ page }) => {
    await open(page, "/en/learn/ui-ux-design-figma/quiz");
    await expect(page.getByText("Your best score: 4/4")).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    for (const [answer, button] of [["RGB", "Next"], ["Space between letter pairs", "Next"], ["A low-fidelity layout sketch", "Next"], ["Visual hierarchy", "Finish quiz"]]) {
      await page.getByText(answer, { exact: true }).click();
      await page.getByRole("button", { name: button }).click();
    }
    await expect(page.getByRole("heading", { name: "You passed!" })).toBeVisible();
    await expect(page.getByText("Review your answers")).toBeVisible();
    await expect(page.getByRole("link", { name: "View certificate" })).toBeVisible();
  });

  test("failing shows the correct answers and allows a retry", async ({ page }) => {
    await open(page, "/en/learn/ui-ux-design-figma/quiz");
    await page.getByRole("button", { name: "Try again" }).click();
    for (let i = 0; i < 4; i++) {
      await page.locator("label").filter({ has: page.locator("input[type=radio]") }).first().click();
      await page.getByRole("button", { name: i < 3 ? "Next" : "Finish quiz" }).click();
    }
    await expect(page.getByRole("heading", { name: "Not quite yet" })).toBeVisible();
    await expect(page.getByText("Correct answer").first()).toBeVisible();
  });
});

test.describe("wishlist, notifications and profile", () => {
  test("hearts add to the wishlist", async ({ page }) => {
    await open(page, "/en/courses");
    await page.getByRole("button", { name: "Save to wishlist" }).first().click();
    await expect(page.getByText("Saved to wishlist")).toBeVisible();
    await open(page, "/en/wishlist");
    await expect(page.locator("article")).toHaveCount(3);
  });

  test("notifications can be marked as read", async ({ page }) => {
    await open(page, "/en/notifications");
    await expect(page.getByText(/unread notification/)).toBeVisible();
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByText("You are all caught up")).toBeVisible();
  });

  test("profile edits show up across the app, and demo data can be reset", async ({ page }) => {

    needsMock("'Reset demo data' does not exist on the backend");
    await open(page, "/en/profile");
    await page.getByLabel("Full name").fill("Zed Learner");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile saved")).toBeVisible();
    await open(page, "/en/dashboard");
    await expect(page.getByRole("heading", { name: /Hi Zed/ })).toBeVisible();

    await open(page, "/en/profile");
    await page.getByRole("tab", { name: "Demo data" }).click();
    await page.getByRole("button", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect(page.getByRole("heading", { name: /Hi Amira/ })).toBeVisible({ timeout: 15_000 }).catch(async () => {
      await open(page, "/en/dashboard");
      await expect(page.getByRole("heading", { name: /Hi Amira/ })).toBeVisible();
    });
  });

  test("Arabic dashboard renders right-to-left with localized numbers", async ({ page }) => {
    await open(page, "/ar/dashboard");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: /أهلاً/ })).toBeVisible();
    await expect(page.getByText("لوحة المتصدرين")).toBeVisible();
  });
});
