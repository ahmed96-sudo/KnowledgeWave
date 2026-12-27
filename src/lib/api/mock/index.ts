import { roadmaps, testimonials } from "@/lib/mock-data";
import { queryCourses, recommendCourses, type CourseQuery, type RecommendInput } from "@/lib/catalog";
import { searchCorpus } from "@/lib/search";
import type { Account, ContactInput, Course, LoginInput, RegisterInput, User } from "@/lib/schemas";
import { allCategories, allCourses, allCoursesWithDeleted, allInstructors, findActiveCoupon, findCourse, isPublic, publicCourses, reviewsFor } from "@/lib/data/catalog";
import { findAccountByEmail, getAccount, getUserData, listAccounts, readDb, timestamp, updateDb } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { wait } from "./delay";
import { currentUsers } from "./context";
import { ApiError } from "../errors";

/**
 * Mock API. Every function is async and returns plain typed data, so replacing the body
 * with `fetch("/api/...")` against Express leaves the UI untouched.
 */
export const toUser = (a: Account): User => ({ id: a.id, name: a.name, email: a.email, role: a.role, instructorId: a.instructorId });

/** Can this viewer see a course that is not public (draft/archived)? Owners, admins and enrolled learners can. */
function canSeeHidden(course: { slug: string; instructorId: string }): boolean {
  const { user, realUser } = currentUsers();
  if (realUser?.role === "admin" || user?.role === "admin") return true;
  if (!user) return false;
  if (user.instructorId && user.instructorId === course.instructorId) return true;
  return getUserData(user.id).enrollments.some((e) => e.slug === course.slug);
}

/** A soft-deleted course stays reachable for learners who already enrolled (and for admins). */
function canSeeDeleted(course: { slug: string }): boolean {
  const { user, realUser } = currentUsers();
  if (realUser?.role === "admin" || user?.role === "admin") return true;
  return !!user && getUserData(user.id).enrollments.some((e) => e.slug === course.slug);
}

const visibleTo = (course: Course) => (course.deletedAt ? canSeeDeleted(course) : isPublic(course) || canSeeHidden(course));

export const mockApi = {
  async listCourses(query: CourseQuery = {}) {
    await wait();
    return queryCourses(publicCourses(), query);
  },
  async getCourse(slug: string) {
    await wait();
    const course = findCourse(slug);
    if (!course || !visibleTo(course)) throw new ApiError("notFound");
    return course;
  },
  async getCoursesBySlugs(slugs: string[]) {
    await wait();
    const all = allCoursesWithDeleted();
    return slugs.flatMap((s) => { const c = all.find((x) => x.slug === s); return c && (!c.deletedAt || canSeeDeleted(c)) ? [c] : []; });
  },
  async getRecommended(input: RecommendInput = {}) {
    await wait();
    return recommendCourses(publicCourses(), input);
  },
  async getRelated(slug: string, limit = 3) {
    await wait();
    const base = findCourse(slug);
    if (!base) return [];
    return publicCourses().filter((c) => c.category === base.category && c.slug !== slug).slice(0, limit);
  },
  async getCategories() {
    await wait(120);
    return allCategories();
  },
  async getInstructors() {
    await wait();
    return allInstructors();
  },
  async getInstructor(id: string) {
    await wait();
    const instructor = allInstructors().find((i) => i.id === id);
    if (!instructor) throw new ApiError("notFound");
    return { instructor, courses: publicCourses().filter((c) => c.instructorId === id) };
  },
  async getReviews(slug: string) {
    await wait();
    const course = allCourses().find((c) => c.slug === slug);
    return course ? reviewsFor(course) : [];
  },
  async getRoadmaps() {
    await wait();
    return roadmaps;
  },
  async getRoadmap(slug: string) {
    await wait();
    const roadmap = roadmaps.find((r) => r.slug === slug);
    if (!roadmap) throw new ApiError("notFound");
    const pub = publicCourses();
    return { roadmap, courses: roadmap.courses.map((s) => pub.find((c) => c.slug === s)).filter((c) => c !== undefined) };
  },
  async getTestimonials() {
    await wait(100);
    return testimonials;
  },
  /** Live search: small delay, no throw. */
  async search(query: string, limit = 5) {
    await wait(120);
    return searchCorpus(query, { courses: publicCourses(), categories: allCategories(), instructors: allInstructors() }, limit);
  },

  async login({ email, password }: LoginInput): Promise<User> {
    await wait();
    const account = findAccountByEmail(email);
    if (!account || account.password !== password) throw new ApiError("invalidCredentials");
    if (account.bannedAt) throw new ApiError("banned");
    return toUser(account);
  },
  async register({ name, email, password, role }: RegisterInput): Promise<User> {
    await wait();
    if (findAccountByEmail(email)) throw new ApiError("emailTaken");
    const id = `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    let instructorId: string | undefined;
    updateDb((db) => {
      if (role === "instructor") {
        instructorId = uniqueSlug(name, [...allInstructors().map((i) => i.id), ...Object.keys(db.instructors)], "instructor");
        db.instructors[instructorId] = {
          id: instructorId, name: { en: name, ar: name },
          headline: { en: "Instructor", ar: "مدرّب" },
          bio: { en: "Instructor on KnowledgeWave.", ar: "مدرّب على KnowledgeWave." },
          rating: 0, students: 0, courses: 0,
        };
      }
      db.accounts[id] = { id, name, email: email.trim().toLowerCase(), password, role, instructorId, createdAt: timestamp() };
    });
    return toUser(readDb().accounts[id]);
  },
  async forgotPassword(email: string) {
    await wait();
    void email; // mock: nothing is sent
  },
  /** Mock has no real reset link; any token is "expired". */
  async resetPassword(token: string, next: string): Promise<void> {
    await wait();
    void token; void next;
    throw new ApiError("invalid");
  },
  async logout() {},
  /** Mock: nothing is sent anywhere. */
  async sendContact(input: ContactInput): Promise<void> { await wait(600); void input; },
  async subscribe(email: string): Promise<void> { await wait(300); void email; },
  /** Cart coupon check. Unknown, inactive or deleted codes are `notFound`. Display only: checkout recomputes the price. */
  async validateCoupon(code: string): Promise<{ code: string; percent: number }> {
    await wait(200);
    const c = findActiveCoupon(code);
    if (!c) throw new ApiError("notFound");
    return { code: c.code, percent: c.percent };
  },
  /** Admin "acting as". The mock keeps this in the client store only; this just resolves the target. */
  async actAs(userId: string): Promise<User> {
    await wait(150);
    const a = getAccount(userId);
    if (!a || a.deletedAt) throw new ApiError("notFound");
    return toUser(a);
  },
  async exitActAs(): Promise<void> {},

  /**
   * Checked once per page load: has this account been banned, deleted or changed since sign-in?
   * Returns the fresh user so role changes apply on the next load.
   */
  async checkSession(userId: string): Promise<{ status: "ok"; user: User; realUser?: User | null } | { status: "gone" | "banned" | "expired" }> {
    const a = getAccount(userId);
    if (!a || a.deletedAt) return { status: "gone" };
    if (a.bannedAt) return { status: "banned" };
    return { status: "ok", user: toUser(a) };
  },

  async changePassword(userId: string, current: string, next: string) {
    await wait(400);
    const a = getAccount(userId);
    if (a && a.password !== current) throw new ApiError("invalidCredentials");
    if (a) updateDb((db) => { db.accounts[userId].password = next; });
  },
};

export { listAccounts };
