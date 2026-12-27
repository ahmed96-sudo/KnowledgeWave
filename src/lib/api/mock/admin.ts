import type { Account, AuditEntry, Category, Coupon, Course, Order, UserData } from "@/lib/schemas";
import { allCategoriesWithDeleted, allCourses, allCoursesWithDeleted, allReviews, getCourseAny } from "@/lib/data/catalog";
import { allInstructors } from "@/lib/data/catalog";
import { commitChange, ConflictError, revertAudit } from "@/lib/data/audit";
import { allUsersData, getUserData, listAccounts, listAudit, readDb, saveQa } from "@/lib/db";
import { DEMO_PASSWORD } from "@/lib/mock-data/users";
import { enroll as enrollAction, settle } from "@/lib/learning/actions";
import { courseProgress, lessonsOf } from "@/lib/learning/progress";
import { dailySeries, sum, type DayPoint } from "@/lib/analytics";
import { uniqueSlug } from "@/lib/slug";
import { wait } from "./delay";
import { ApiError } from "../errors";
import type { CallOpts } from "../types";
import { changeContext, currentUsers } from "./context";

function ctx() {
  const c = changeContext();
  const { user, realUser } = currentUsers();
  if (!c || (realUser ?? user)?.role !== "admin") throw new ApiError("forbidden");
  return c;
}
const adminId = () => (currentUsers().realUser ?? currentUsers().user)!.id;

const now = () => new Date().toISOString();

export type UserRow = Account & { enrollments: number; certificates: number };
export type OrderRow = Order & { userId: string; userName: string };

export const mockAdminApi = {
  async overview() {
    await wait(200);
    ctx();
    const db = readDb();
    const users = allUsersData();
    const accounts = Object.values(db.accounts).filter((a) => !a.deletedAt);
    const courses = allCourses();
    const nowDate = new Date();
    const perCourse = courses.map((c) => dailySeries(c, 30, nowDate, Object.values(users).flatMap((u) => u.enrollments.filter((e) => e.slug === c.slug).map((e) => e.at.slice(0, 10)))));
    const series: DayPoint[] = Array.from({ length: 30 }, (_, i) => ({
      day: perCourse[0][i].day, date: perCourse[0][i].date,
      enrollments: sum(perCourse.map((s) => s[i].enrollments)), revenue: Math.round(sum(perCourse.map((s) => s[i].revenue))),
    }));
    return {
      users: accounts.length, students: accounts.filter((a) => a.role === "student").length, instructors: accounts.filter((a) => a.role === "instructor").length,
      courses: courses.length, published: courses.filter((c) => c.status === "published").length, drafts: courses.filter((c) => c.status === "draft").length,
      enrollments: sum(Object.values(users).map((u) => u.enrollments.length)),
      revenue30: sum(series.map((p) => p.revenue)),
      orders: sum(Object.values(users).map((u) => u.orders.length)),
      series, recent: listAudit().slice(0, 6),
    };
  },

  // ---------- users ----------
  async listUsers(): Promise<UserRow[]> {
    await wait(150);
    ctx();
    return listAccounts().map((a) => { const d = getUserData(a.id); return { ...a, enrollments: d.enrollments.length, certificates: d.certificates.length }; }).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async updateUser(id: string, patch: Pick<Account, "name" | "email" | "role">) {
    await wait(150);
    const c = ctx();
    const acc = readDb().accounts[id];
    if (!acc) throw new ApiError("notFound");
    if (id === adminId() && patch.role !== "admin") throw new ApiError("forbidden");
    let instructorId = acc.instructorId;
    if (patch.role === "instructor" && !instructorId) {
      instructorId = uniqueSlug(patch.name, [...allInstructors().map((i) => i.id), ...Object.keys(readDb().instructors)], "instructor");
      commitChange(c, { table: "instructors", key: instructorId, action: "create", entity: "instructor profile", summary: `Created instructor profile for ${patch.name}`,
        after: { id: instructorId, name: { en: patch.name, ar: patch.name }, headline: { en: "Instructor", ar: "مدرّب" }, bio: { en: "Instructor on KnowledgeWave.", ar: "مدرّب على KnowledgeWave." }, rating: 0, students: 0, courses: 0 } });
    }
    commitChange(c, { table: "accounts", key: id, after: { ...acc, ...patch, instructorId }, action: "update", entity: "account", summary: `Updated ${acc.name}: ${patch.role !== acc.role ? `role → ${patch.role}` : "details"}` });
  },

  async setBanned(id: string, banned: boolean) {
    await wait(120);
    const c = ctx();
    const acc = readDb().accounts[id];
    if (!acc) throw new ApiError("notFound");
    if (id === adminId()) throw new ApiError("forbidden");
    commitChange(c, { table: "accounts", key: id, after: { ...acc, bannedAt: banned ? now() : undefined }, action: banned ? "ban" : "unban", entity: "account", summary: `${banned ? "Banned" : "Unbanned"} ${acc.name}` });
  },

  async resetPassword(id: string) {
    await wait(120);
    const c = ctx();
    const acc = readDb().accounts[id];
    if (!acc) throw new ApiError("notFound");
    commitChange(c, { table: "accounts", key: id, after: { ...acc, password: DEMO_PASSWORD }, action: "update", entity: "account", summary: `Reset password for ${acc.name}` });
  },

  async setDeleted(id: string, deleted: boolean) {
    await wait(120);
    const c = ctx();
    const acc = readDb().accounts[id];
    if (!acc) throw new ApiError("notFound");
    if (id === adminId()) throw new ApiError("forbidden");
    commitChange(c, { table: "accounts", key: id, after: { ...acc, deletedAt: deleted ? now() : undefined }, action: deleted ? "delete" : "restore", entity: "account", summary: `${deleted ? "Deleted" : "Restored"} ${acc.name}` });
  },

  /** A learner's record, for the "Learning" tab. */
  async userLearning(id: string) {
    await wait(120);
    ctx();
    const data = getUserData(id);
    const courses = allCoursesWithDeleted();
    return {
      data,
      enrollments: data.enrollments.map((e) => { const course = courses.find((c) => c.slug === e.slug); return { slug: e.slug, at: e.at, course, progress: course ? courseProgress(course, data).percent : 0 }; }),
      orders: data.orders,
    };
  },

  async enrollUser(id: string, slug: string) { return changeLearner(id, `Enrolled in ${slug}`, (d, t) => { const c = getCourseAny(slug); if (!c) throw new ApiError("notFound"); return enrollAction(d, [c], t); }); },
  async unenrollUser(id: string, slug: string) { return changeLearner(id, `Removed enrollment in ${slug}`, (d) => ({ ...d, enrollments: d.enrollments.filter((e) => e.slug !== slug) })); },
  async resetProgress(id: string, slug: string) {
    return changeLearner(id, `Reset progress in ${slug}`, (d) => {
      const c = getCourseAny(slug);
      const ids = new Set(c ? lessonsOf(c).map((l) => l.id) : []);
      return {
        ...d,
        progress: Object.fromEntries(Object.entries(d.progress).filter(([k]) => !ids.has(k))),
        lastLesson: Object.fromEntries(Object.entries(d.lastLesson).filter(([k]) => k !== slug)),
        certificates: d.certificates.filter((x) => x.courseSlug !== slug),
        quizAttempts: d.quizAttempts.filter((q) => q.courseSlug !== slug),
        notes: d.notes.filter((n) => n.courseSlug !== slug),
      };
    });
  },

  // ---------- orders ----------
  async listOrders(): Promise<OrderRow[]> {
    await wait(150);
    ctx();
    const db = readDb();
    return Object.entries(allUsersData()).flatMap(([userId, d]) => d.orders.map((o) => ({ ...o, userId, userName: db.accounts[userId]?.name ?? userId }))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  /** Refund marks the order refunded and removes the access it granted (unless another paid order covers it). */
  async refundOrder(userId: string, orderId: string, opts?: CallOpts) {
    void opts;
    return changeLearner(userId, `Refunded order ${orderId}`, (d) => {
      const order = d.orders.find((o) => o.id === orderId);
      if (!order || order.status === "refunded") throw new ApiError("invalid");
      const stillPaid = new Set(d.orders.filter((o) => o.id !== orderId && o.status === "paid").flatMap((o) => o.items.map((i) => i.slug)));
      const gone = new Set(order.items.map((i) => i.slug).filter((s) => !stillPaid.has(s)));
      return { ...d, orders: d.orders.map((o) => (o.id === orderId ? { ...o, status: "refunded" as const } : o)), enrollments: d.enrollments.filter((e) => !gone.has(e.slug)) };
    }, "refund");
  },

  // ---------- reviews ----------
  async listReviews() { await wait(150); ctx(); return allReviews(); },
  async setReviewHidden(id: string, hidden: boolean) {
    await wait(100);
    const c = ctx();
    commitChange(c, { table: "hiddenReviews", key: id, after: hidden ? true : undefined, action: hidden ? "delete" : "restore", entity: "review", summary: `${hidden ? "Hid" : "Restored"} review ${id}` });
  },

  // ---------- courses ----------
  async listCourses(): Promise<Course[]> { await wait(150); ctx(); return allCoursesWithDeleted(); },
  async setFeatured(slug: string, featured: boolean) {
    await wait(100);
    const c = ctx();
    const course = getCourseAny(slug);
    if (!course) throw new ApiError("notFound");
    commitChange(c, { table: "courses", key: slug, after: { ...course, featured }, action: "update", entity: "course", summary: `${featured ? "Featured" : "Unfeatured"} “${course.title.en}”` });
  },
  async restoreCourse(slug: string) {
    await wait(100);
    const c = ctx();
    const course = allCoursesWithDeleted().find((x) => x.slug === slug);
    if (!course) throw new ApiError("notFound");
    commitChange(c, { table: "courses", key: slug, after: { ...course, deletedAt: undefined }, action: "restore", entity: "course", summary: `Restored course “${course.title.en}”` });
  },

  // ---------- categories ----------
  async listCategories() { await wait(100); ctx(); return allCategoriesWithDeleted(); },
  async saveCategory(cat: Omit<Category, "deletedAt">, isNew: boolean) {
    await wait(100);
    const c = ctx();
    if (isNew && allCategoriesWithDeleted().some((x) => x.slug === cat.slug)) throw new ApiError("invalid");
    commitChange(c, { table: "categories", key: cat.slug, after: cat, action: isNew ? "create" : "update", entity: "category", summary: `${isNew ? "Created" : "Updated"} category “${cat.name.en}”` });
  },
  async setCategoryDeleted(slug: string, deleted: boolean) {
    await wait(100);
    const c = ctx();
    const cat = allCategoriesWithDeleted().find((x) => x.slug === slug);
    if (!cat) throw new ApiError("notFound");
    commitChange(c, { table: "categories", key: slug, after: { ...cat, deletedAt: deleted ? now() : undefined }, action: deleted ? "delete" : "restore", entity: "category", summary: `${deleted ? "Deleted" : "Restored"} category “${cat.name.en}”` });
  },

  // ---------- coupons ----------
  async listCoupons(): Promise<Coupon[]> { await wait(100); ctx(); return Object.values(readDb().coupons); },
  async saveCoupon(coupon: Omit<Coupon, "deletedAt">, isNew: boolean) {
    await wait(100);
    const c = ctx();
    const code = coupon.code.trim().toUpperCase();
    if (isNew && readDb().coupons[code]) throw new ApiError("invalid");
    commitChange(c, { table: "coupons", key: code, after: { ...coupon, code }, action: isNew ? "create" : "update", entity: "coupon", summary: `${isNew ? "Created" : "Updated"} coupon ${code}` });
  },
  async setCouponDeleted(code: string, deleted: boolean) {
    await wait(100);
    const c = ctx();
    const coupon = readDb().coupons[code];
    if (!coupon) throw new ApiError("notFound");
    commitChange(c, { table: "coupons", key: code, after: { ...coupon, deletedAt: deleted ? now() : undefined }, action: deleted ? "delete" : "restore", entity: "coupon", summary: `${deleted ? "Deleted" : "Restored"} coupon ${code}` });
  },

  // ---------- audit ----------
  async audit(): Promise<AuditEntry[]> { await wait(120); ctx(); return listAudit(); },

  /** Reverts a change. Throws ApiError("conflict") when the data changed since, unless `force` is set. */
  async revert(id: string, force = false) {
    await wait(150);
    const c = ctx();
    try { return revertAudit(c, id, force); } catch (e) {
      if (e instanceof ConflictError) throw new ApiError("conflict");
      throw e;
    }
  },

  async deleteQuestion(threadId: string) { ctx(); saveQa((all) => all.filter((t) => t.id !== threadId)); },
};

/** Snapshot-based change of one learner's record; recorded as a revertible audit entry. */
async function changeLearner(userId: string, summary: string, fn: (d: UserData, now: Date) => UserData, action: AuditEntry["action"] = "update") {
  await wait(120);
  const c = ctx();
  const before = getUserData(userId);
  const t = new Date();
  const { data } = settle(before, fn(before, t), t);
  commitChange(c, { table: "users", key: userId, after: data, action, entity: "learner data", summary: `${summary} (${readDb().accounts[userId]?.name ?? userId})` });
}
