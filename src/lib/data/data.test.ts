import { beforeEach, describe, expect, it } from "vitest";
import { api, ApiError } from "@/lib/api";
import { studentApi } from "@/lib/api/student";
import { courses as seedCourses } from "@/lib/mock-data";
import { allCategories, allCourses, allCoursesWithDeleted, findActiveCoupon, getCourseAny, publicCourses, reviewsFor } from "./catalog";
import { commitChange, ConflictError, revertAudit } from "./audit";
import { getAccount, getUserData, listAudit, readDb, resetDb, saveUserData, updateDb, writeEntry } from "@/lib/db";
import { emptyUserData } from "@/lib/learning/actions";
import { slugify, uniqueSlug } from "@/lib/slug";
import { useSession } from "@/stores/session";
import type { Course, User } from "@/lib/schemas";

const admin: User = { id: "u-admin", name: "Admin", email: "admin@knowledgewave.dev", role: "admin" };
const student: User = { id: "u-student", name: "Amira Student", email: "student@knowledgewave.dev", role: "student" };
const owner: User = { id: "u-instructor", name: "Omar Haddad", email: "instructor@knowledgewave.dev", role: "instructor", instructorId: "omar-haddad" };

const base = seedCourses[0];
const draftCourse = (over: Partial<Course> = {}): Course => ({ ...base, id: "c-new", slug: "new-course", status: "draft", instructorId: "omar-haddad", ...over });

beforeEach(() => { resetDb(); useSession.setState({ user: null, realUser: null }); });

describe("slugs", () => {
  it("slugifies and de-duplicates", () => {
    expect(slugify("  Hello, World! ")).toBe("hello-world");
    expect(slugify("Café déjà vu")).toBe("cafe-deja-vu");
    expect(slugify("دورة")).toBe("");
    expect(uniqueSlug("My Course", ["my-course", "my-course-2"])).toBe("my-course-3");
    expect(uniqueSlug("دورة", [], "course")).toBe("course");
  });
});

describe("catalog overlay", () => {
  it("serves seed data untouched by default", () => {
    expect(allCourses()).toHaveLength(seedCourses.length);
    expect(publicCourses()).toHaveLength(seedCourses.length);
  });
  it("adds new courses, hides drafts from the public list, and respects soft deletes", () => {
    writeEntry("courses", "new-course", draftCourse());
    expect(allCourses().some((c) => c.slug === "new-course")).toBe(true);
    expect(publicCourses().some((c) => c.slug === "new-course")).toBe(false);

    writeEntry("courses", "new-course", draftCourse({ status: "published" }));
    expect(publicCourses().some((c) => c.slug === "new-course")).toBe(true);

    writeEntry("courses", "new-course", draftCourse({ status: "published", deletedAt: "2026-01-01" }));
    expect(allCourses().some((c) => c.slug === "new-course")).toBe(false);
    expect(allCoursesWithDeleted().some((c) => c.slug === "new-course")).toBe(true);
  });
  it("lets an edit override a seeded course", () => {
    writeEntry("courses", base.slug, { ...base, title: { en: "Renamed", ar: "اسم جديد" } });
    expect(getCourseAny(base.slug)?.title.en).toBe("Renamed");
    expect(allCourses()).toHaveLength(seedCourses.length);
  });
  it("applies category and coupon overlays", () => {
    writeEntry("categories", "development", { ...allCategories()[0], deletedAt: "2026-01-01" });
    expect(allCategories().some((c) => c.slug === "development")).toBe(false);
    expect(findActiveCoupon("wave10")?.percent).toBe(10);
    writeEntry("coupons", "WAVE10", { code: "WAVE10", percent: 10, active: false });
    expect(findActiveCoupon("WAVE10")).toBeUndefined();
  });
  it("merges learner reviews and honours moderation", () => {
    const d = emptyUserData();
    d.reviews[base.slug] = { rating: 5, comment: "Loved it", date: "2026-02-02" };
    saveUserData("u-student", d);
    const list = reviewsFor(base);
    const mine = list.find((r) => r.id === `user:u-student:${base.slug}`);
    expect(mine?.author.en).toBe("Amira Student");
    writeEntry("hiddenReviews", mine!.id, true);
    expect(reviewsFor(base).some((r) => r.id === mine!.id)).toBe(false);
    expect(reviewsFor(base, { includeHidden: true }).some((r) => r.id === mine!.id)).toBe(true);
  });
});

describe("api: visibility", () => {
  it("hides draft courses from guests, shows them to the owner, admins and enrolled learners", async () => {
    writeEntry("courses", "new-course", draftCourse());
    await expect(api.getCourse("new-course")).rejects.toMatchObject({ code: "notFound" });
    expect((await api.listCourses({ pageSize: 100 })).items.some((c) => c.slug === "new-course")).toBe(false);

    useSession.setState({ user: owner });
    expect((await api.getCourse("new-course")).slug).toBe("new-course");
    useSession.setState({ user: student });
    await expect(api.getCourse("new-course")).rejects.toBeInstanceOf(ApiError);
    useSession.setState({ user: admin });
    expect((await api.getCourse("new-course")).slug).toBe("new-course");

    useSession.setState({ user: student });
    saveUserData("u-student", { ...getUserData("u-student"), enrollments: [...getUserData("u-student").enrollments, { slug: "new-course", at: "2026-01-01" }] });
    expect((await api.getCourse("new-course")).slug).toBe("new-course");
  });
});

describe("accounts", () => {
  it("registers, logs in, and refuses duplicate emails", async () => {
    const u = await api.register({ name: "Nora Test", email: "Nora@Example.com", password: "secret123", role: "student" });
    expect(u.role).toBe("student");
    expect((await api.login({ email: "nora@example.com", password: "secret123" })).id).toBe(u.id);
    await expect(api.login({ email: "nora@example.com", password: "wrong" })).rejects.toMatchObject({ code: "invalidCredentials" });
    await expect(api.register({ name: "Nora Again", email: "nora@example.com", password: "secret123", role: "student" })).rejects.toMatchObject({ code: "emailTaken" });
  });
  it("creates an instructor profile for instructor sign-ups", async () => {
    const u = await api.register({ name: "Sami Teacher", email: "sami@example.com", password: "secret123", role: "instructor" });
    expect(u.instructorId).toBe("sami-teacher");
    expect((await api.getInstructors()).some((i) => i.id === "sami-teacher")).toBe(true);
  });
  it("blocks banned accounts at login and on session check, and reports deleted ones as gone", async () => {
    const acc = getAccount("u-student")!;
    updateDb((db) => { db.accounts["u-student"] = { ...acc, bannedAt: "2026-01-01" }; });
    await expect(api.login({ email: acc.email, password: "demo1234" })).rejects.toMatchObject({ code: "banned" });
    expect(await api.checkSession("u-student")).toEqual({ status: "banned" });
    updateDb((db) => { db.accounts["u-student"] = { ...acc, deletedAt: "2026-01-01" }; });
    expect(await api.checkSession("u-student")).toEqual({ status: "gone" });
    await expect(api.login({ email: acc.email, password: "demo1234" })).rejects.toMatchObject({ code: "invalidCredentials" });
  });
  it("returns the fresh user so role changes apply on the next load", async () => {
    const acc = getAccount("u-student")!;
    updateDb((db) => { db.accounts["u-student"] = { ...acc, role: "instructor" }; });
    const res = await api.checkSession("u-student");
    expect(res.status === "ok" && res.user.role).toBe("instructor");
  });
  it("changes passwords against the registry", async () => {
    await expect(api.changePassword("u-student", "nope", "newpass123")).rejects.toBeInstanceOf(ApiError);
    await api.changePassword("u-student", "demo1234", "newpass123");
    expect((await api.login({ email: "student@knowledgewave.dev", password: "newpass123" })).id).toBe("u-student");
  });
});

describe("audit log and revert", () => {
  const ctx = { actor: admin };

  it("records changes by admins only", () => {
    commitChange({ actor: owner }, { table: "courses", key: "x", after: draftCourse({ slug: "x" }), action: "create", entity: "course", summary: "Created" });
    expect(listAudit()).toHaveLength(0);
    commitChange(ctx, { table: "courses", key: "y", after: draftCourse({ slug: "y" }), action: "create", entity: "course", summary: "Created y" });
    expect(listAudit()).toHaveLength(1);
    expect(listAudit()[0]).toMatchObject({ actorName: "Admin", table: "courses", key: "y", before: null });
  });

  it("reverts a create (removes it), then redoes it by reverting the revert", () => {
    const e = commitChange(ctx, { table: "courses", key: "y", after: draftCourse({ slug: "y" }), action: "create", entity: "course", summary: "Created y" })!;
    expect(getCourseAny("y")).toBeDefined();
    const r = revertAudit(ctx, e.id);
    expect(getCourseAny("y")).toBeUndefined();
    expect(readDb().audit.find((x) => x.id === e.id)?.revertedBy).toBe(r.id);
    expect(r).toMatchObject({ action: "revert", revertOf: e.id });
    revertAudit(ctx, r.id);
    expect(getCourseAny("y")).toBeDefined();
  });

  it("reverts an update back to the previous value", () => {
    writeEntry("courses", "z", draftCourse({ slug: "z", title: { en: "Old", ar: "قديم" } }));
    const e = commitChange(ctx, { table: "courses", key: "z", after: draftCourse({ slug: "z", title: { en: "New", ar: "جديد" } }), action: "update", entity: "course", summary: "Renamed" })!;
    expect(getCourseAny("z")?.title.en).toBe("New");
    revertAudit(ctx, e.id);
    expect(getCourseAny("z")?.title.en).toBe("Old");
  });

  it("detects later changes (conflict) and only reverts when forced", () => {
    writeEntry("courses", "z", draftCourse({ slug: "z", title: { en: "Old", ar: "قديم" } }));
    const e = commitChange(ctx, { table: "courses", key: "z", after: draftCourse({ slug: "z", title: { en: "Mid", ar: "وسط" } }), action: "update", entity: "course", summary: "a" })!;
    writeEntry("courses", "z", draftCourse({ slug: "z", title: { en: "Later", ar: "لاحقا" } }));
    expect(() => revertAudit(ctx, e.id)).toThrow(ConflictError);
    expect(getCourseAny("z")?.title.en).toBe("Later");
    revertAudit(ctx, e.id, true);
    expect(getCourseAny("z")?.title.en).toBe("Old");
  });

  it("cannot revert the same entry twice", () => {
    const e = commitChange(ctx, { table: "coupons", key: "NEW5", after: { code: "NEW5", percent: 5, active: true }, action: "create", entity: "coupon", summary: "c" })!;
    revertAudit(ctx, e.id);
    expect(() => revertAudit(ctx, e.id)).toThrow("alreadyReverted");
  });

  it("restores a learner's whole record, and records who was impersonated", () => {
    const before = getUserData("u-student");
    const e = commitChange({ actor: admin, actingAs: student }, { table: "users", key: "u-student", after: { ...before, enrollments: [] }, action: "update", entity: "learner data", summary: "Cleared enrollments" })!;
    expect(getUserData("u-student").enrollments).toHaveLength(0);
    expect(e.actingAs).toEqual({ id: "u-student", name: "Amira Student" });
    revertAudit(ctx, e.id);
    expect(getUserData("u-student").enrollments).toHaveLength(before.enrollments.length);
  });

  it("audits learner actions performed while an admin acts as that learner", async () => {
    useSession.setState({ user: student, realUser: admin });
    await studentApi.toggleWishlist("u-student", "react-from-scratch");
    const entry = listAudit()[0];
    expect(entry).toMatchObject({ table: "users", key: "u-student", actorId: "u-admin", actingAs: { id: "u-student", name: "Amira Student" } });
    // The same action by the learner themselves is not audited.
    useSession.setState({ user: student, realUser: null });
    const count = listAudit().length;
    await studentApi.toggleWishlist("u-student", "seo-for-beginners");
    expect(listAudit()).toHaveLength(count);
  });
});
