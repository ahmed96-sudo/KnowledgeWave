import path from "node:path";
import { expect, test } from "./test";
import { type APIRequestContext, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { isHttp, loginViaUi, open, signInAs } from "./support";

/**
 * Real-backend flows (PW_API_MODE=http only). Everything here creates its own unique data (a fresh learner, a throwaway category and
 * course) and removes what it can afterwards, so it can run on a shared dev database next to the read-only specs.
 * Order matters (one worker, serial): the learner created in beforeAll is reused by the later tests.
 */
test.skip(!isHttp, "needs the real backend (PW_API_MODE=http)");
test.describe.configure({ mode: "serial" });

const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";
const sample = path.join(__dirname, "fixtures", "sample.webm");
const stamp = Date.now().toString(36);
const learner = { name: `E2E Learner ${stamp}`, email: `e2e-${stamp}@example.com`, password: "demo1234" };
const csrf = { "X-Requested-With": "fetch" };

let learnerId = "";
let learnerState: Awaited<ReturnType<APIRequestContext["storageState"]>>;
const cleanup: { courseSlug?: string; categorySlug?: string; extraUsers: string[] } = { extraUsers: [] };

type Who = { id: string; name: string; email: string };
async function learnerPage(browser: Browser, state = learnerState, who: Who = { id: learnerId, name: learner.name, email: learner.email }): Promise<Page> {
  const ctx = await browser.newContext({ storageState: state });
  const page = await ctx.newPage();
  await page.addInitScript((u) => { localStorage.setItem("kw-session", JSON.stringify({ state: { user: u, realUser: null }, version: 0 })); }, { ...who, role: "student" });
  return page;
}
const apiOf = (page: Page) => async (method: string, url: string, data?: unknown, headers: Record<string, string> = {}) => {
  const res = await page.request.fetch(`/api${url}`, { method, data, headers: { ...csrf, "Content-Type": "application/json", ...headers } });
  const text = await res.text();
  return { status: res.status(), json: text ? JSON.parse(text) : null };
};
const orderCount = async (page: Page) => ((await apiOf(page)("GET", "/me/learning")).json.orders as unknown[]).length;

test.beforeAll(async ({ playwright, baseURL }) => {
  // One registration per run (the limit is 10/hour). The response also signs the new learner in.
  const ctx = await playwright.request.newContext({ baseURL });
  const res = await ctx.post("/api/auth/register", { data: { ...learner, role: "student" }, headers: csrf });
  expect(res.status(), "register the throwaway learner").toBe(201);
  learnerId = (await res.json()).id;
  learnerState = await ctx.storageState();
  await ctx.dispose();
});

test.afterAll(async ({ browser }) => {
  // Best-effort cleanup with the saved admin session (soft deletes: the admin can still see them).
  const admin = await browser.newContext();
  await signInAsContext(admin);
  const call = async (method: string, url: string) => admin.request.fetch(`/api${url}`, { method, headers: csrf }).catch(() => null);
  if (cleanup.courseSlug) await call("DELETE", `/instructor/courses/${cleanup.courseSlug}`);
  if (cleanup.categorySlug) await call("DELETE", `/admin/categories/${cleanup.categorySlug}`);
  for (const id of [learnerId, ...cleanup.extraUsers]) if (id) await call("DELETE", `/admin/users/${id}`);
  await admin.close();
});

async function signInAsContext(ctx: BrowserContext) {
  const page = await ctx.newPage();
  await signInAs(page, "admin");
  await page.close();
}

test("login form signs in and out with its own session (the saved sessions stay valid)", async ({ page }) => {
  await loginViaUi(page, "Student");
  await expect(page).toHaveURL(/\/dashboard/);
  await page.getByRole("button", { name: /account|menu|Amira/i }).first().click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page.getByText("Signed out")).toBeVisible();
  const me = await page.request.get("/api/auth/me");
  expect(me.status()).toBe(401);
});

test("checkout: a declined card creates nothing; a good card with a double click creates exactly one order; replaying the key replays the order", async ({ browser }) => {
  const page = await learnerPage(browser);
  const api = apiOf(page);
  const paid = ((await api("GET", "/courses?price=paid&pageSize=5")).json.items as { slug: string }[]).slice(0, 2);
  const keys: (string | undefined)[] = [];
  let lastBody = "";
  page.on("request", (r) => { if (r.method() === "POST" && r.url().endsWith("/api/me/orders")) { keys.push(r.headers()["idempotency-key"]); lastBody = r.postData() ?? ""; } });
  const setCart = async (slugs: string[]) => { if (page.url() === "about:blank") await open(page, "/en"); await page.evaluate((s) => localStorage.setItem("kw-cart", JSON.stringify({ state: { slugs: s, coupon: null }, version: 1 })), slugs); };

  await setCart([paid[0].slug]);
  await open(page, "/en/checkout");
  await page.getByRole("button", { name: "Fill test card (declined)" }).click();
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByText("Your card was declined. Try a different card.")).toBeVisible();
  expect(await orderCount(page)).toBe(0);

  await page.getByRole("button", { name: "Fill test card (success)" }).click();
  await page.getByRole("button", { name: /^Pay / }).dblclick(); // double click on purpose
  await expect(page).toHaveURL(/\/orders\/.+new=1/);
  expect(await orderCount(page)).toBe(1);
  expect(keys.length, "a double click sends one request").toBe(2); // decline + success
  expect(keys[0], "a new key after the decline").not.toBe(keys[1]);

  // same key + same request = the stored answer, no second order
  const replay = await page.request.post("/api/me/orders", { data: JSON.parse(lastBody), headers: { ...csrf, "Idempotency-Key": keys[1]! } });
  expect(replay.headers()["idempotent-replay"]).toBe("true");
  expect(await orderCount(page)).toBe(1);

  // coupon through the UI
  await setCart([paid[1].slug]);
  await open(page, "/en/cart");
  await page.getByLabel("Coupon code").fill("wave10");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("WAVE10 applied: 10% off")).toBeVisible();
  await open(page, "/en/checkout");
  await expect(page.getByText("WAVE10 applied: 10% off")).toBeVisible();
  await page.getByRole("button", { name: "Fill test card (success)" }).click();
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page).toHaveURL(/\/orders\/.+new=1/);
  const orders = (await api("GET", "/me/learning")).json.orders as { coupon?: string; discount: number }[];
  expect(orders[0]).toMatchObject({ coupon: "WAVE10" });
  expect(orders[0].discount).toBeGreaterThan(0);

  await setCart([paid[0].slug]);
  await open(page, "/en/cart");
  await page.getByLabel("Coupon code").fill("NOPE");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("That code isn’t valid.")).toBeVisible();
  await page.context().close();
});

test("quiz: graded by the server, answers never sent to the browser, one attempt per run even on a double click", async ({ browser }) => {
  const page = await learnerPage(browser);
  const api = apiOf(page);
  const slug = "cs50-introduction";
  const course = (await api("GET", `/courses/${slug}`)).json;
  expect((await api("POST", "/me/enrollments", { slugs: [slug] })).status).toBe(200);
  const lessons = (course.sections as { lessons: { id: string }[] }[]).flatMap((s) => s.lessons);
  for (const l of lessons) expect((await api("POST", `/me/lessons/${l.id}/complete`, { courseSlug: slug })).status).toBe(200);

  let quizJson = ""; const attemptKeys: (string | undefined)[] = [];
  page.on("response", async (r) => { if (r.url().endsWith(`/courses/${slug}/quiz`) && r.request().method() === "GET") quizJson = await r.text().catch(() => ""); });
  page.on("request", (r) => { if (r.url().includes("/quiz-attempts")) attemptKeys.push(r.headers()["idempotency-key"]); });

  await open(page, `/en/learn/${slug}/quiz`);
  await page.getByRole("button", { name: "Start quiz" }).click();
  await expect.poll(() => quizJson).not.toBe("");
  expect(quizJson).not.toContain('"answer"');
  const n = JSON.parse(quizJson).questions.length;
  for (let i = 0; i < n; i++) {
    await page.locator("label").filter({ hasText: /^A/ }).first().click();
    if (i < n - 1) await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: "Finish quiz" }).dblclick();
  await expect(page.getByRole("heading", { name: "Review your answers" })).toBeVisible();
  expect(attemptKeys, "one attempt request, with a key").toHaveLength(1);
  expect(attemptKeys[0]).toBeTruthy();
  expect(((await api("GET", "/me/learning")).json.quizAttempts as unknown[]).length).toBe(1);

  await page.getByRole("button", { name: /Retry|Try again/i }).first().click();
  for (let i = 0; i < n; i++) {
    await page.locator("label").filter({ hasText: /^B/ }).first().click();
    if (i < n - 1) await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: "Finish quiz" }).click();
  await expect(page.getByRole("heading", { name: "Review your answers" })).toBeVisible();
  expect(attemptKeys[1], "a new run uses a new key").not.toBe(attemptKeys[0]);
  await page.context().close();
});

test("a banned user is signed out on their next request, and cannot log in again", async ({ browser, request }) => {
  // its own throwaway user (registering signs it in, so no login is spent): banning ends that user's session for good
  const who = { name: `E2E Banned ${stamp}`, email: `e2e-banned-${stamp}@example.com`, password: "demo1234" };
  const reg = await request.post("/api/auth/register", { data: { ...who, role: "student" }, headers: csrf });
  expect(reg.status()).toBe(201);
  const id = (await reg.json()).id as string; cleanup.extraUsers.push(id);
  const page = await learnerPage(browser, await request.storageState(), { id, name: who.name, email: who.email });
  const admin = await browser.newContext(); await signInAsContext(admin);
  expect((await admin.request.post(`/api/admin/users/${id}/ban`, { headers: csrf })).status()).toBe(204);
  // the backend ends a banned user's sessions at once, so the open page learns it on the next request ("session expired")
  await open(page, "/en/dashboard");
  await expect(page.getByText("Your session has expired. Please sign in again.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
  const again = await page.request.post("/api/auth/login", { data: { email: who.email, password: who.password }, headers: csrf });
  expect(again.status()).toBe(403);
  expect((await again.json()).error.code).toBe("banned");
  await admin.close(); await page.context().close();
});

test("instructor builds a course with an uploaded video in a category with no quiz; a learner watches it; there is no quiz", async ({ page, browser }) => {
  // setup (not under test): a category without a quiz bank, so a course in it has no quiz
  const adminCtx = await browser.newContext(); await signInAsContext(adminCtx);
  const categorySlug = `e2e-nobank-${stamp}`;
  const made = await adminCtx.request.post("/api/admin/categories", { data: { slug: categorySlug, name: { en: "E2E No Bank", ar: "E2E" }, description: { en: "x", ar: "x" }, icon: "code" }, headers: csrf });
  expect(made.status()).toBe(204); cleanup.categorySlug = categorySlug; await adminCtx.close();

  const title = `E2E Phase4 ${stamp}`;
  const creates: (string | undefined)[] = []; const puts: number[] = []; const streams: number[] = [];
  await signInAs(page, "instructor");
  page.on("request", (r) => { if (r.method() === "POST" && r.url().endsWith("/api/instructor/courses")) creates.push(r.headers()["idempotency-key"]); });
  page.on("response", (r) => { if (r.request().method() === "PUT" && r.url().includes("/uploads/videos/")) puts.push(r.status()); });

  await open(page, "/en/instructor/courses/new");
  await page.locator("#title-en").fill(title);
  await page.locator("#subtitle-en").fill("A short subtitle for the course");
  await page.locator("#description-en").fill("A longer description that is certainly more than twenty characters.");
  await page.getByLabel("What learners will learn 1 English").fill("Understand the basics");
  await page.locator("#category").selectOption(categorySlug);
  await page.getByRole("button", { name: "Curriculum" }).click();
  await page.getByLabel("Section 1 title (English)").fill("Getting started");
  await page.getByRole("button", { name: "Add lesson" }).last().click();
  let dialog = page.getByRole("dialog", { name: "Lesson" });
  await dialog.locator("#lesson-title-en").fill("Welcome");
  await dialog.getByLabel("YouTube video link").fill("https://youtu.be/PkZNo7MFNFg");
  await dialog.getByRole("button", { name: "Save lesson" }).click();
  await page.getByRole("button", { name: "Add lesson" }).last().click();
  dialog = page.getByRole("dialog", { name: "Lesson" });
  await dialog.locator("#lesson-title-en").fill("My own recording");
  await dialog.getByRole("tab", { name: "Upload video" }).click();
  await dialog.getByTestId("video-file-input").setInputFiles(sample);
  await expect(dialog.getByText("Video uploaded")).toBeVisible({ timeout: 30_000 });
  expect(puts.some((s) => s >= 200 && s < 300), "the bytes were PUT to the API").toBe(true);
  await dialog.getByRole("button", { name: "Save lesson" }).click();
  await page.getByRole("button", { name: "Pricing & publish" }).click();
  await page.getByLabel("Price (USD)").fill("0");
  await expect(page.getByText("Everything is ready to publish.")).toBeVisible();
  await page.getByRole("button", { name: "Publish course" }).dblclick(); // double click on purpose
  await expect(page).toHaveURL(/\/en\/instructor\/courses$/);
  expect(creates, "one create request, with a key").toHaveLength(1);
  expect(creates[0]).toBeTruthy();
  const mine = (await (await page.request.get("/api/instructor/courses")).json()) as { slug: string; title: { en: string }; sections: { lessons: { id: string; video: { type: string; assetId?: string } }[] }[] }[];
  const created = mine.filter((c) => c.title.en === title);
  expect(created, "exactly one course was created").toHaveLength(1);
  cleanup.courseSlug = created[0].slug;
  const lessons = created[0].sections.flatMap((s) => s.lessons);
  expect(lessons[1].video).toMatchObject({ type: "upload" });

  // dashboards show real numbers (no demo labels)
  await open(page, "/en/instructor");
  await expect(page.getByText("Includes demo learners")).toHaveCount(0);

  // a fresh learner enrolls and watches the streamed upload, then finishes: no quiz
  const lp = await learnerPage(browser);
  lp.on("response", (r) => { if (r.url().includes("/api/assets/")) streams.push(r.status()); });
  await open(lp, `/en/learn/${created[0].slug}`);
  await lp.getByRole("button", { name: "Enroll for free" }).click();
  await expect(lp.getByText("Lesson 1 of 2")).toBeVisible();
  await open(lp, `/en/learn/${created[0].slug}/${lessons[1].id}`);
  const video = lp.locator("video");
  await expect(video).toHaveAttribute("src", /^\/api\/assets\/.+\/stream$/);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
  expect(streams.some((s) => s === 200 || s === 206)).toBe(true);
  await lp.getByRole("button", { name: "Mark complete" }).click();
  await lp.getByRole("button", { name: "Previous" }).click();
  await expect(lp.getByText("Lesson 1 of 2")).toBeVisible();
  await lp.getByRole("button", { name: "Mark complete" }).click();
  const done = lp.getByRole("dialog", { name: "Course complete!" });
  await expect(done).toBeVisible();
  await expect(done.getByRole("link", { name: /quiz/i })).toHaveCount(0);
  await open(lp, `/en/learn/${created[0].slug}/quiz`);
  await expect(lp.getByText("This course has no quiz")).toBeVisible();
  await lp.context().close();
});

test("upload rules are enforced by the server (type, empty, 500 MB + 1 byte)", async ({ page }) => {
  await signInAs(page, "instructor");
  const call = (body: object) => page.request.post("/api/uploads/videos", { data: body, headers: csrf }).then(async (r) => ({ status: r.status(), reason: (await r.json()).error?.details?.[0]?.message }));
  expect(await call({ fileName: "a.mp4", mimeType: "video/mp4", sizeBytes: 524288001 })).toEqual({ status: 422, reason: "size" });
  expect(await call({ fileName: "a.zip", mimeType: "application/zip", sizeBytes: 10 })).toEqual({ status: 422, reason: "type" });
  expect(await call({ fileName: "a.mp4", mimeType: "video/mp4", sizeBytes: 0 })).toEqual({ status: 422, reason: "empty" });
});

test.describe("admin", () => {
  test.beforeEach(async ({ page }) => { await signInAs(page, "admin"); });

  test("users: reset password is emailed, a taken email is refused, the course list comes from the API", async ({ page, request }) => {
    await open(page, "/en/admin/users");
    await page.getByLabel("Search by name or email").fill(learner.email);
    const row = page.getByTestId("user-row").filter({ hasText: learner.email });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Reset password" }).click();
    await expect(page.getByText("A new random password was emailed to the user")).toBeVisible();
    const mail = await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent("to:" + learner.email)}`).then((r) => r.json()).catch(() => null);
    if (mail) expect(mail.messages_count ?? mail.total).toBeGreaterThanOrEqual(1); // skipped quietly when Mailpit is not running

    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Edit details" }).click();
    await page.locator("#u-email").fill("student@knowledgewave.dev");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("An account with this email already exists.")).toBeVisible();
    await page.keyboard.press("Escape");

    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Learning data" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.locator("select option")).not.toHaveCount(0);
    expect(await dlg.locator("select option").count()).toBeGreaterThan(5);
  });

  test("refund by double click sends one request; the audit log offers conflict, force and 'already reverted'", async ({ page }) => {
    // the learner from the checkout test has paid orders
    await open(page, "/en/admin/users");
    await page.getByLabel("Search by name or email").fill(learner.email);
    const row = page.getByTestId("user-row").filter({ hasText: learner.email });
    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Learning data" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("tab", { name: /Orders/ }).click();
    const refunds: number[] = [];
    page.on("response", (r) => { if (r.url().includes("/refund")) refunds.push(r.status()); });
    await dlg.getByRole("button", { name: "Refund" }).first().dblclick();
    await expect.poll(() => refunds.length).toBeGreaterThan(0);
    await page.waitForTimeout(1000);
    expect(refunds).toEqual([204]);
    await page.keyboard.press("Escape");

    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Ban", exact: true }).click();
    await expect(page.getByText("User banned")).toBeVisible();
    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Unban" }).click();
    await expect(page.getByText("User unbanned")).toBeVisible();

    await open(page, "/en/admin/audit");
    const banRow = page.locator("[data-testid=audit-row][data-action=ban]").filter({ hasText: learner.name }).first();
    await banRow.getByRole("button", { name: "Revert" }).click();
    await expect(page.getByRole("dialog")).toBeVisible(); // changed since: conflict dialog
    await page.getByRole("button", { name: "Cancel" }).click();
    await banRow.getByRole("button", { name: "Revert" }).click();
    await page.getByRole("button", { name: /Revert anyway/i }).click();
    await expect(page.getByText("Change reverted")).toBeVisible();

    // a stale list: revert the newest entry behind the page's back, then click Revert on the stale row
    const unbanRow = page.locator("[data-testid=audit-row][data-action=unban]").filter({ hasText: learner.name }).first();
    await expect(unbanRow).toBeVisible();
    const entries = (await (await page.request.get("/api/admin/audit")).json()) as { id: string; summary: string; revertedBy?: string }[];
    const target = entries.find((e) => e.summary.includes(`Unbanned ${learner.name}`) && !e.revertedBy)!;
    const direct = await page.request.post(`/api/admin/audit/${target.id}/revert`, { data: { force: true }, headers: csrf });
    expect(direct.status()).toBe(200);
    await unbanRow.getByRole("button", { name: "Revert" }).click();
    await expect(page.getByText("This change was already reverted. The list has been refreshed.")).toBeVisible();
  });

  test("act as: banner, change-password notice, /admin stays reachable, survives a reload, exit", async ({ page }) => {
    await page.request.post(`/api/admin/users/${learnerId}/unban`, { headers: csrf }); // the previous test may have left it banned
    await open(page, "/en/admin/users");
    await page.getByLabel("Search by name or email").fill(learner.email);
    const row = page.getByTestId("user-row").filter({ hasText: learner.email });
    await row.getByRole("button", { name: `Actions for ${learner.name}` }).click();
    await page.getByRole("menuitem", { name: "Act as this user" }).click();
    await expect(page.getByTestId("acting-banner")).toBeVisible();
    const me = await (await page.request.get("/api/auth/me")).json();
    expect(me.user.id).toBe(learnerId);
    expect(me.realUser.role).toBe("admin");
    await open(page, "/en/profile");
    await page.getByRole("tab", { name: "Security" }).click();
    await expect(page.getByText(/acting as another user/i)).toBeVisible();
    await open(page, "/en/admin");
    await expect(page).toHaveURL(/\/en\/admin/);
    await page.reload();
    await expect(page.getByTestId("acting-banner")).toBeVisible();
    await page.getByTestId("acting-banner").getByRole("button").click();
    await expect(page).toHaveURL(/admin\/users/);
    const after = await (await page.request.get("/api/auth/me")).json();
    expect(after.user.role).toBe("admin");
    expect(after.realUser).toBeNull();
  });
});

test("optional: a 500 MB upload goes through (E2E_BIG_UPLOAD=1, needs ~1 GB of disk and removes the file afterwards)", async ({ page }) => {
  test.skip(!process.env.E2E_BIG_UPLOAD, "set E2E_BIG_UPLOAD=1 to run (writes a 500 MB file)");
  test.setTimeout(300_000);
  const fs = await import("node:fs"); const os = await import("node:os");
  const big = path.join(os.tmpdir(), `kw-big-${stamp}.webm`);
  const src = fs.readFileSync(sample);
  const fd = fs.openSync(big, "w"); fs.writeSync(fd, src); const zeros = Buffer.alloc(1 << 20); let left = 524_288_000 - src.length;
  while (left > 0) { const n = Math.min(left, zeros.length); fs.writeSync(fd, zeros, 0, n); left -= n; }
  fs.closeSync(fd);
  try {
    await signInAs(page, "instructor");
    await open(page, "/en/instructor/courses/new");
    await page.locator("#title-en").fill(`E2E Big ${stamp}`);
    await page.getByRole("button", { name: "Curriculum" }).click();
    await page.getByRole("button", { name: "Add lesson" }).last().click();
    const dialog = page.getByRole("dialog", { name: "Lesson" });
    await dialog.locator("#lesson-title-en").fill("Big one");
    await dialog.getByRole("tab", { name: "Upload video" }).click();
    await dialog.getByTestId("video-file-input").setInputFiles(big);
    await expect(dialog.getByText("Video uploaded")).toBeVisible({ timeout: 280_000 });
    await dialog.getByRole("button", { name: "Save lesson" }).click();
    await page.getByRole("button", { name: "Pricing & publish" }).click();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/\/en\/instructor\/courses$/);
    const list = (await (await page.request.get("/api/instructor/courses")).json()) as { slug: string; title: { en: string }; sections: { id: string; title: object; lessons: { video: object }[] }[] }[];
    const course = list.find((c) => c.title.en === `E2E Big ${stamp}`)!;
    // drop the video again: the backend deletes the file when the save that removes it commits
    const lesson = course.sections[0].lessons[0];
    const draft = { ...course, quiz: [], status: "draft", sections: [{ ...course.sections[0], lessons: [{ ...lesson, video: { type: "youtube", id: "PkZNo7MFNFg" } }] }] };
    expect((await page.request.put(`/api/instructor/courses/${course.slug}`, { data: draft, headers: csrf })).status()).toBe(200);
    await page.request.delete(`/api/instructor/courses/${course.slug}`, { headers: csrf });
  } finally { fs.rmSync(big, { force: true }); }
});
