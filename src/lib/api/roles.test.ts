import { beforeEach, describe, expect, it } from "vitest";
import { adminApi } from "./admin";
import { instructorApi } from "./instructor";
import { studentApi } from "./student";
import { api } from "./index";
import { emptyDraft, uid, type Draft } from "@/lib/builder/draft";
import { allCategories, allCourses, getCourseAny, reviewsFor } from "@/lib/data/catalog";
import { getAccount, getUserData, listAudit, resetDb } from "@/lib/db";
import { useSession } from "@/stores/session";
import type { Lesson, User } from "@/lib/schemas";

const admin: User = { id: "u-admin", name: "Admin", email: "admin@knowledgewave.dev", role: "admin" };
const student: User = { id: "u-student", name: "Amira Student", email: "student@knowledgewave.dev", role: "student" };
const omar: User = { id: "u-instructor", name: "Omar Haddad", email: "instructor@knowledgewave.dev", role: "instructor", instructorId: "omar-haddad" };
const other: User = { id: "u-other", name: "Other Teacher", email: "other@example.com", role: "instructor", instructorId: "layla-mansour" };
const as = (user: User | null, realUser: User | null = null) => useSession.setState({ user, realUser });

const lesson = (): Lesson => ({ id: uid("les"), title: { en: "Intro", ar: "مقدمة" }, durationSec: 300, video: { type: "youtube", id: "PkZNo7MFNFg" }, preview: true });
const draft = (instructorId = "omar-haddad"): Draft => ({
  ...emptyDraft(instructorId), title: { en: "Testing course", ar: "" }, subtitle: { en: "Sub", ar: "" }, description: { en: "A long enough description for publishing.", ar: "" },
  outcomes: [{ en: "Outcome", ar: "" }], sections: [{ id: "s1", title: { en: "Basics", ar: "" }, lessons: [lesson()] }],
});
const card = { name: "Amira Student", email: "a@b.co", number: "4242 4242 4242 4242", expiry: "12/40", cvc: "123" };

beforeEach(() => { resetDb(); as(null); });

describe("admin API permissions", () => {
  it("rejects non-admins", async () => {
    as(student);
    await expect(adminApi.listUsers()).rejects.toMatchObject({ code: "forbidden" });
    as(omar);
    await expect(adminApi.setBanned("u-student", true)).rejects.toMatchObject({ code: "forbidden" });
  });
  it("works for an admin acting as someone else (the real user decides)", async () => {
    as(student, admin);
    expect((await adminApi.listUsers()).length).toBeGreaterThan(2);
  });
  it("protects the admin's own account", async () => {
    as(admin);
    await expect(adminApi.setBanned("u-admin", true)).rejects.toMatchObject({ code: "forbidden" });
    await expect(adminApi.setDeleted("u-admin", true)).rejects.toMatchObject({ code: "forbidden" });
    await expect(adminApi.updateUser("u-admin", { name: "Admin", email: "admin@knowledgewave.dev", role: "student" })).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("admin: users", () => {
  it("bans and unbans, with revertible audit entries", async () => {
    as(admin);
    await adminApi.setBanned("u-student", true);
    expect(getAccount("u-student")?.bannedAt).toBeTruthy();
    const entry = listAudit()[0];
    expect(entry).toMatchObject({ action: "ban", entity: "account" });
    await adminApi.revert(entry.id);
    expect(getAccount("u-student")?.bannedAt).toBeUndefined();
  });
  it("promoting a student to instructor creates a public instructor profile", async () => {
    as(admin);
    await adminApi.updateUser("u-student", { name: "Amira Student", email: "student@knowledgewave.dev", role: "instructor" });
    const acc = getAccount("u-student")!;
    expect(acc.role).toBe("instructor");
    expect((await api.getInstructors()).some((i) => i.id === acc.instructorId)).toBe(true);
    expect(listAudit().map((e) => e.entity)).toEqual(expect.arrayContaining(["account", "instructor profile"]));
  });
  it("resets a password to the demo password", async () => {
    as(admin);
    await api.changePassword("u-student", "demo1234", "something-else1");
    await adminApi.resetPassword("u-student");
    expect((await api.login({ email: "student@knowledgewave.dev", password: "demo1234" })).id).toBe("u-student");
  });
  it("soft-deletes and restores", async () => {
    as(admin);
    await adminApi.setDeleted("u-student", true);
    expect((await api.checkSession("u-student")).status).toBe("gone");
    await adminApi.setDeleted("u-student", false);
    expect((await api.checkSession("u-student")).status).toBe("ok");
  });
});

describe("admin: learner data and orders", () => {
  it("refunds an order (removing access) and the refund can be reverted", async () => {
    as(student);
    await studentApi.checkout("u-student", ["seo-for-beginners"], card, "WAVE10");
    const orderId = getUserData("u-student").orders[0].id;
    expect(getUserData("u-student").enrollments.some((e) => e.slug === "seo-for-beginners")).toBe(true);

    as(admin);
    expect((await adminApi.listOrders())[0]).toMatchObject({ id: orderId, userName: "Amira Student", status: "paid" });
    await adminApi.refundOrder("u-student", orderId);
    expect(getUserData("u-student").orders[0].status).toBe("refunded");
    expect(getUserData("u-student").enrollments.some((e) => e.slug === "seo-for-beginners")).toBe(false);

    await adminApi.revert(listAudit()[0].id);
    expect(getUserData("u-student").orders[0].status).toBe("paid");
    expect(getUserData("u-student").enrollments.some((e) => e.slug === "seo-for-beginners")).toBe(true);
  });
  it("enrolls, unenrolls and resets progress", async () => {
    as(admin);
    await adminApi.enrollUser("u-student", "seo-for-beginners");
    expect(getUserData("u-student").enrollments.some((e) => e.slug === "seo-for-beginners")).toBe(true);
    await adminApi.unenrollUser("u-student", "seo-for-beginners");
    expect(getUserData("u-student").enrollments.some((e) => e.slug === "seo-for-beginners")).toBe(false);
    await adminApi.resetProgress("u-student", "ui-ux-design-figma");
    const d = getUserData("u-student");
    expect(d.certificates).toHaveLength(0);
    expect(Object.keys(d.progress).filter((k) => k.startsWith("ui-ux-design-figma"))).toHaveLength(0);
  });
});

describe("admin: content", () => {
  it("hides and restores reviews", async () => {
    as(admin);
    const id = "r-react-from-scratch-1";
    await adminApi.setReviewHidden(id, true);
    expect(reviewsFor(getCourseAny("react-from-scratch")!).some((r) => r.id === id)).toBe(false);
    expect((await adminApi.listReviews()).find((r) => r.id === id)?.hidden).toBe(true);
    await adminApi.setReviewHidden(id, false);
    expect(reviewsFor(getCourseAny("react-from-scratch")!).some((r) => r.id === id)).toBe(true);
  });
  it("creates, edits and soft-deletes categories and coupons", async () => {
    as(admin);
    await adminApi.saveCategory({ slug: "languages", name: { en: "Languages", ar: "اللغات" }, description: { en: "d", ar: "و" }, icon: "code" }, true);
    expect(allCategories().some((c) => c.slug === "languages")).toBe(true);
    await expect(adminApi.saveCategory({ slug: "languages", name: { en: "x", ar: "x" }, description: { en: "x", ar: "x" }, icon: "code" }, true)).rejects.toMatchObject({ code: "invalid" });
    await adminApi.setCategoryDeleted("languages", true);
    expect(allCategories().some((c) => c.slug === "languages")).toBe(false);

    await adminApi.saveCoupon({ code: "spring25", percent: 25, active: true }, true);
    as(student);
    const { order } = await studentApi.checkout("u-student", ["seo-for-beginners"], card, "SPRING25");
    expect(order.discount).toBeCloseTo(order.subtotal * 0.25, 1);
    as(admin);
    await adminApi.setCouponDeleted("SPRING25", true);
    as(student);
    const second = await studentApi.checkout("u-student", ["sales-skills-masterclass"], card, "SPRING25");
    expect(second.order.discount).toBe(0);
  });
  it("features and restores courses", async () => {
    as(admin);
    await adminApi.setFeatured("react-from-scratch", true);
    expect(getCourseAny("react-from-scratch")?.featured).toBe(true);
    await instructorApi.deleteCourse("react-from-scratch");
    expect(getCourseAny("react-from-scratch")).toBeUndefined();
    await adminApi.restoreCourse("react-from-scratch");
    expect(getCourseAny("react-from-scratch")).toBeDefined();
  });
});

describe("instructor API", () => {
  it("creates a draft that is private until published", async () => {
    as(omar);
    const c = await instructorApi.saveCourse(draft(), { creatorName: "Omar Haddad" });
    expect(c).toMatchObject({ slug: "testing-course", status: "draft", instructorId: "omar-haddad" });
    expect((await instructorApi.myCourses()).some((x) => x.slug === c.slug)).toBe(true);
    as(null);
    expect((await api.listCourses({ pageSize: 100 })).items.some((x) => x.slug === c.slug)).toBe(false);
    as(omar);
    await instructorApi.setStatus(c.slug, "published");
    as(null);
    expect((await api.listCourses({ pageSize: 100 })).items.some((x) => x.slug === c.slug)).toBe(true);
    expect((await api.search("testing")).courses.some((x) => x.slug === c.slug)).toBe(true);
  });
  it("gives duplicate titles unique slugs", async () => {
    as(omar);
    const a = await instructorApi.saveCourse(draft(), { creatorName: "Omar" });
    const b = await instructorApi.saveCourse(draft(), { creatorName: "Omar" });
    expect(new Set([a.slug, b.slug]).size).toBe(2);
  });
  it("only lets owners (or admins) manage a course", async () => {
    as(omar);
    const c = await instructorApi.saveCourse(draft(), { creatorName: "Omar" });
    as(other);
    await expect(instructorApi.getForEdit(c.slug)).rejects.toMatchObject({ code: "forbidden" });
    await expect(instructorApi.setStatus(c.slug, "published")).rejects.toMatchObject({ code: "forbidden" });
    await expect(instructorApi.deleteCourse(c.slug)).rejects.toMatchObject({ code: "forbidden" });
    await expect(instructorApi.saveCourse(draft("omar-haddad"), { slug: c.slug, creatorName: "x" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(instructorApi.saveCourse(draft("omar-haddad"), { creatorName: "x" })).rejects.toMatchObject({ code: "forbidden" });
    as(admin);
    expect((await instructorApi.getForEdit(c.slug)).slug).toBe(c.slug);
  });
  it("audits only admin edits, and they can be reverted", async () => {
    as(omar);
    const c = await instructorApi.saveCourse(draft(), { creatorName: "Omar" });
    expect(listAudit()).toHaveLength(0);
    as(admin);
    await instructorApi.saveCourse({ ...draft(), title: { en: "Renamed by admin", ar: "" }, slug: c.slug }, { slug: c.slug, creatorName: "Omar" });
    expect(getCourseAny(c.slug)?.title.en).toBe("Renamed by admin");
    await adminApi.revert(listAudit()[0].id);
    expect(getCourseAny(c.slug)?.title.en).toBe("Testing course");
  });
  it("soft-deleted courses leave the lists but enrolled learners keep access", async () => {
    as(omar);
    const c = await instructorApi.saveCourse({ ...draft(), price: 0 }, { creatorName: "Omar" });
    await instructorApi.setStatus(c.slug, "published");
    as(student);
    await studentApi.enroll("u-student", [c.slug]);
    as(omar);
    await instructorApi.deleteCourse(c.slug);
    expect(allCourses().some((x) => x.slug === c.slug)).toBe(false);
    // The enrolled learner can still open and learn from it; a stranger cannot.
    as(student);
    expect((await api.getCourse(c.slug)).slug).toBe(c.slug);
    expect((await api.getCoursesBySlugs([c.slug])).map((x) => x.slug)).toEqual([c.slug]);
    as(null);
    await expect(api.getCourse(c.slug)).rejects.toMatchObject({ code: "notFound" });
  });
  it("builds dashboard, students and questions for the signed-in instructor", async () => {
    as(omar);
    const d = await instructorApi.dashboard();
    expect(d.courses.length).toBe(2);
    expect(d.totals.students).toBeGreaterThan(1000);
    expect(d.series).toHaveLength(30);
    expect(d.top.length).toBeGreaterThan(0);
    expect((await instructorApi.students()).some((s) => s.real && s.name === "Amira Student")).toBe(true);
    const qs = await instructorApi.questions();
    expect(qs.length).toBe(2);
    await instructorApi.answer(qs[0].id, "Omar", "instructor", "Thanks!");
    expect((await instructorApi.questions()).find((q) => q.id === qs[0].id)?.replies.at(-1)?.text).toBe("Thanks!");
    const a = await instructorApi.analytics("javascript-complete-guide");
    expect(a.series).toHaveLength(90);
    expect(a.ratings.reduce((n, r) => n + r.count, 0)).toBe(a.course.ratingCount);
  });
  it("a brand-new instructor starts with an empty dashboard", async () => {
    const u = await api.register({ name: "Fresh Teacher", email: "fresh@example.com", password: "secret123", role: "instructor" });
    as(u);
    const d = await instructorApi.dashboard();
    expect(d.courses).toEqual([]);
    expect(d.totals).toMatchObject({ students: 0, revenue30: 0, rating: 0 });
  });
});
