import path from "node:path";
import { expect, test } from "./test";
import { type Page } from "@playwright/test";
import { open, signInAs, signOutQuietly, switchTo, needsMock } from "./support";

const fixture = path.join(__dirname, "fixtures", "sample.webm");

/** Fills the first step and moves on to the curriculum. */
async function fillBasics(page: Page, title: string) {
  await page.locator("#title-en").fill(title);
  await page.locator("#subtitle-en").fill("A short subtitle for the course");
  await page.locator("#description-en").fill("A longer description that is certainly more than twenty characters.");
  await page.getByLabel("What learners will learn 1 English").fill("Understand the basics");
}

async function addYoutubeLesson(page: Page, title: string, url = "https://youtu.be/PkZNo7MFNFg") {
  await page.getByRole("button", { name: "Add lesson" }).last().click();
  const dialog = page.getByRole("dialog", { name: "Lesson" });
  await dialog.locator("#lesson-title-en").fill(title);
  await dialog.getByLabel("YouTube video link").fill(url);
  await dialog.getByRole("button", { name: "Save lesson" }).click();
  await expect(dialog).toBeHidden();
}

test.describe("instructor dashboard and lists", () => {
  test.beforeEach(async ({ page }) => { await signInAs(page, "instructor"); });

  test("shows earnings, top courses and reviews for the demo instructor", async ({ page }) => {
    await open(page, "/en/instructor");
    await expect(page.getByRole("heading", { name: /Hi Omar/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Earnings over the last 30 days" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top courses" })).toBeVisible();
    await expect(page.getByText("Complete JavaScript Guide").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent reviews" })).toBeVisible();
  });

  test("the instructor sidebar holds only instructor tools; learning is reached from the account menu", async ({ page }) => {
    await open(page, "/en/instructor");
    await expect(page.getByRole("navigation", { name: "Instructor menu" }).getByRole("link", { name: "My learning" })).toHaveCount(0);
    await page.getByRole("button", { name: /Account menu/ }).click();
    await page.getByRole("menuitem", { name: "My learning" }).click();
    await expect(page).toHaveURL(/\/en\/my-courses$/);
  });

  test("lists own courses with statuses", async ({ page }) => {
    await open(page, "/en/instructor/courses");
    await expect(page.getByTestId("course-row")).toHaveCount(2);
    await expect(page.getByText("Published").first()).toBeVisible();
    await page.getByRole("tab", { name: "Drafts" }).click();
    await expect(page.getByText("No courses here yet")).toBeVisible();
  });

  test("students page shows real learners and labelled demo rows, and filters", async ({ page }) => {

    needsMock('the real backend has no demo rows');
    await open(page, "/en/instructor/students");
    await expect(page.getByTestId("student-row").filter({ hasText: "Amira Student" })).toBeVisible();
    await expect(page.getByText("Demo").first()).toBeVisible();
    await page.getByLabel("Search by name or email").fill("amira");
    await expect(page.getByTestId("student-row")).toHaveCount(1);
  });

  test("questions can be answered and resolved", async ({ page }) => {

    needsMock('writes a permanent answer on seeded data');
    await open(page, "/en/instructor/questions");
    // Seeded questions already have an instructor reply, so the "Open" tab starts empty.
    await expect(page.getByText("No questions here")).toBeVisible();
    await page.getByRole("tab", { name: "All" }).click();
    const q = page.getByTestId("question").first();
    await expect(q).toBeVisible();
    await q.getByLabel("Write your answer…").fill("Great question, see the next lesson.");
    await q.getByRole("button", { name: "Reply" }).click();
    await expect(page.getByText("Reply sent")).toBeVisible();
    await expect(page.getByText("Great question, see the next lesson.")).toBeVisible();
  });

  test("analytics renders charts for a course", async ({ page }) => {
    await open(page, "/en/instructor/analytics");
    await expect(page.getByRole("heading", { name: "Enrollments over time" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where learners drop off" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Rating breakdown" })).toBeVisible();
    await page.getByLabel("Course").selectOption({ index: 1 });
    await expect(page.getByRole("heading", { name: "Rating breakdown" })).toBeVisible();
  });

  test("instructors cannot reach the admin area", async ({ page }) => {
    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/?$/);
  });

  test("/dashboard sends an instructor to the instructor area", async ({ page }) => {
    await open(page, "/en/dashboard");
    await expect(page).toHaveURL(/\/en\/instructor$/);
  });
});

test.describe("course builder", () => {
  test.beforeEach(async ({ page }) => { await signInAs(page, "instructor"); });

  test("builds a course with a YouTube lesson and an uploaded video, reorders, publishes, and a learner can watch it", async ({ page }) => {

    needsMock('creates a public course; http-flows.spec.ts does it with unique data and cleans up');
    await open(page, "/en/instructor/courses/new");
    await fillBasics(page, "E2E Builder Course");
    await page.getByRole("button", { name: "Curriculum" }).click();
    await page.getByLabel("Section 1 title (English)").fill("Getting started");

    // lesson 1: YouTube link
    await addYoutubeLesson(page, "Welcome");

    // lesson 2: uploaded MP4/WebM with progress and automatic duration
    await page.getByRole("button", { name: "Add lesson" }).last().click();
    const dialog = page.getByRole("dialog", { name: "Lesson" });
    await dialog.locator("#lesson-title-en").fill("My own recording");
    await dialog.getByRole("tab", { name: "Upload video" }).click();
    await dialog.getByTestId("video-file-input").setInputFiles(fixture);
    await expect(dialog.getByText("Video uploaded")).toBeVisible({ timeout: 20_000 });
    await expect(dialog.getByText(/sample\.webm/)).toBeVisible();
    await dialog.getByRole("button", { name: "Save lesson" }).click();
    await expect(page.getByTestId("lesson")).toHaveCount(2);

    // keyboard reorder: lesson 2 up
    const order = () => page.getByTestId("lesson").allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, " ").trim().slice(0, 30)));
    expect((await order())[0]).toContain("Welcome");
    await page.getByRole("button", { name: "Move lesson 2", exact: true }).focus();
    // dnd-kit registers its arrow-key listener one tick after pick-up, so pause like a human would.
    await page.keyboard.press("Space");
    await page.waitForTimeout(200);
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(200);
    await page.keyboard.press("Space");
    await expect.poll(async () => (await order())[0]).toContain("My own recording");

    // quiz
    await page.getByRole("button", { name: "Quiz", exact: false }).first().click();
    await page.getByRole("button", { name: "Add question" }).click();
    const q = page.getByTestId("quiz-question");
    await q.locator("[id$='-en']").first().fill("What is 2 + 2?");
    for (let i = 1; i <= 4; i++) await q.getByLabel(`Option ${i} (English)`).fill(String(i + 1));
    await q.getByLabel("Option 3 is correct").check();

    // pricing + publish
    await page.getByRole("button", { name: "Pricing & publish" }).click();
    await page.getByLabel("Price (USD)").fill("0");
    await expect(page.getByText("Everything is ready to publish.")).toBeVisible();
    await page.getByRole("button", { name: "Publish course" }).click();
    await expect(page).toHaveURL(/\/en\/instructor\/courses$/);
    await expect(page.getByTestId("course-row").filter({ hasText: "E2E Builder Course" })).toContainText("Published");

    // visible in the public catalog and searchable
    await open(page, "/en/courses?q=E2E+Builder");
    await expect(page.getByRole("link", { name: "E2E Builder Course" })).toBeVisible();
    await expect(page.getByText("New", { exact: true }).first()).toBeVisible();

    // a learner enrolls and watches: lesson 1 is now the upload
    await open(page, "/en/learn/e2e-builder-course");
    await page.getByRole("button", { name: "Enroll for free" }).click(); // the gate enrolls free courses directly
    await expect(page.getByText("Lesson 1 of 2")).toBeVisible();
    const video = page.locator("video");
    await expect(video).toBeVisible({ timeout: 15_000 });
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(1);
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText("Lesson 2 of 2")).toBeVisible();

    // the course's own quiz is used once the course is complete
    await page.getByRole("button", { name: "Mark complete" }).click();
    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByText("Lesson 1 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Mark complete" }).click();
    await expect(page.getByRole("dialog", { name: "Course complete!" })).toBeVisible();
    await open(page, "/en/learn/e2e-builder-course/quiz");
    await page.getByRole("button", { name: "Start quiz" }).click();
    await expect(page.getByText("What is 2 + 2?")).toBeVisible();
  });

  test("a draft stays private; unpublishing hides a course; deleting removes it", async ({ page }) => {

    needsMock('changes shared data on the real backend; covered with unique data in http-flows.spec.ts');
    await open(page, "/en/instructor/courses/new");
    await page.locator("#title-en").fill("Private Draft Course");
    await page.getByRole("button", { name: "Curriculum" }).click();
    await addYoutubeLesson(page, "Only lesson");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/\/en\/instructor\/courses$/);
    const row = page.getByTestId("course-row").filter({ hasText: "Private Draft Course" });
    await expect(row).toContainText("Draft");

    // guests don't see it
    await signOutQuietly(page);
    await open(page, "/en/courses?q=Private+Draft");
    await expect(page.getByText("No courses match your filters")).toBeVisible();
    await open(page, "/en/courses/private-draft-course");
    await expect(page.getByText("We couldn’t find that course")).toBeVisible();

    // publish, then unpublish, then delete as the owner
    await switchTo(page, "instructor");
    await open(page, "/en/instructor/courses");
    await row.getByRole("button", { name: /More actions/ }).click();
    await page.getByRole("menuitem", { name: "Publish", exact: true }).click();
    await expect(row).toContainText("Published");
    await open(page, "/en/courses?q=Private+Draft");
    await expect(page.getByRole("link", { name: "Private Draft Course" })).toBeVisible();

    await open(page, "/en/instructor/courses");
    await row.getByRole("button", { name: /More actions/ }).click();
    await page.getByRole("menuitem", { name: /Unpublish/ }).click();
    await expect(row).toContainText("Draft");

    await row.getByRole("button", { name: /More actions/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("course-row").filter({ hasText: "Private Draft Course" })).toHaveCount(0);
  });

  test("publishing an incomplete course lists what to fix and jumps to it", async ({ page }) => {
    await open(page, "/en/instructor/courses/new");
    await page.getByRole("button", { name: "Pricing & publish" }).click();
    await expect(page.getByText("Add a course title")).toBeVisible();
    await expect(page.getByText("Add at least one lesson")).toBeVisible();
    await page.getByRole("button", { name: "Publish course" }).click();
    await expect(page.getByText(/Fix \d+ issues? first/)).toBeVisible();
    await expect(page.getByTestId("step-basics")).toBeVisible();
  });

  test("rejects unsupported video files and invalid links", async ({ page }) => {
    await open(page, "/en/instructor/courses/new");
    await page.getByRole("button", { name: "Curriculum" }).click();
    await page.getByRole("button", { name: "Add lesson" }).last().click();
    const dialog = page.getByRole("dialog", { name: "Lesson" });
    await dialog.getByLabel("YouTube video link").fill("https://example.com/not-youtube");
    await expect(dialog.getByText("That doesn’t look like a YouTube link.")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Save lesson" })).toBeDisabled();
    await dialog.getByRole("tab", { name: "Upload video" }).click();
    await dialog.getByTestId("video-file-input").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
    await expect(dialog.getByText("Only MP4 and WebM videos are supported.")).toBeVisible();
  });

  test("the builder works in Arabic (RTL)", async ({ page }) => {
    await open(page, "/ar/instructor/courses/new");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "إنشاء دورة" })).toBeVisible();
    await page.getByRole("button", { name: "المنهج" }).click();
    await expect(page.getByRole("button", { name: "إضافة قسم" })).toBeVisible();
  });
});
