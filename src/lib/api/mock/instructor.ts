import { CourseSchema, type Course, type CourseStatus, type Review } from "@/lib/schemas";
import { allCourses, getCourseAny, reviewsFor } from "@/lib/data/catalog";
import { commitChange } from "@/lib/data/audit";
import { allUsersData, getUserData, readDb, saveQa } from "@/lib/db";
import { courseProgress } from "@/lib/learning/progress";
import { dailySeries, demoStudents, lessonCompletion, ratingDistribution, sum, type DayPoint, type StudentRow } from "@/lib/analytics";
import { dayKey } from "@/lib/learning/dates";
import { draftToCourse, type Draft } from "@/lib/builder/draft";
import { uniqueSlug } from "@/lib/slug";
import { newId } from "@/lib/learning/actions";
import { wait } from "./delay";
import { ApiError } from "../errors";
import type { CallOpts } from "../types";
import { changeContext, currentUsers } from "./context";

/** Admins (real or acting) can manage anything; instructors only their own courses. */
function canManage(instructorId: string): boolean {
  const { user, realUser } = currentUsers();
  if (realUser?.role === "admin" || user?.role === "admin") return true;
  return !!user?.instructorId && user.instructorId === instructorId;
}
const assertManage = (instructorId: string) => { if (!canManage(instructorId)) throw new ApiError("forbidden"); };

/** The instructor profile id whose data we are showing (the signed-in instructor). */
export const myInstructorId = () => currentUsers().user?.instructorId;

export function coursesOf(instructorId: string): Course[] {
  return allCourses().filter((c) => c.instructorId === instructorId);
}

/** Dates of real enrollments per course (from every learner in this browser's DB). */
function realEnrollmentDays(slug: string): string[] {
  return Object.values(allUsersData()).flatMap((u) => u.enrollments.filter((e) => e.slug === slug).map((e) => dayKey(e.at)));
}

export type DashboardData = {
  courses: Course[];
  totals: { students: number; revenue30: number; rating: number; published: number; drafts: number };
  series: DayPoint[];
  top: { course: Course; students: number; revenue30: number }[];
  recentReviews: (Review & { courseTitle: Course["title"]; slug: string })[];
  openQuestions: number;
};

export const mockInstructorApi = {
  async myCourses() {
    await wait(150);
    const id = myInstructorId();
    return id ? coursesOf(id) : [];
  },

  /** For the builder: the course if the caller may edit it. */
  async getForEdit(slug: string) {
    await wait(120);
    const c = getCourseAny(slug);
    if (!c) throw new ApiError("notFound");
    assertManage(c.instructorId);
    return c;
  },

  /** Creates (new slug) or updates a course. Admin edits are audited and revertible. */
  async saveCourse(draft: Draft, opts: { slug?: string; creatorName: string } & CallOpts): Promise<Course> {
    await wait(250);
    assertManage(draft.instructorId);
    const existing = opts.slug ? getCourseAny(opts.slug) : undefined;
    if (opts.slug && !existing) throw new ApiError("notFound");
    if (existing) assertManage(existing.instructorId);
    const slug = existing?.slug ?? uniqueSlug(draft.title.en || draft.title.ar, Object.keys(readDb().courses).concat(allCourses().map((c) => c.slug)), "course");
    const course = draftToCourse(draft, { slug, existing, creatorName: opts.creatorName });
    commitChange(changeContext(), {
      table: "courses", key: slug, after: course, action: existing ? "update" : "create", entity: "course",
      summary: `${existing ? "Updated" : "Created"} course “${course.title.en}” (${course.status})`,
    });
    return course;
  },

  async setStatus(slug: string, status: CourseStatus) {
    await wait(150);
    const c = getCourseAny(slug);
    if (!c) throw new ApiError("notFound");
    assertManage(c.instructorId);
    const next = CourseSchema.parse({ ...c, status, updatedAt: dayKey(new Date()) });
    commitChange(changeContext(), { table: "courses", key: slug, after: next, action: "update", entity: "course", summary: `Set “${c.title.en}” to ${status}` });
    return next;
  },

  /** Soft delete: learners who already enrolled keep access, and an admin can restore it. */
  async deleteCourse(slug: string) {
    await wait(150);
    const c = getCourseAny(slug);
    if (!c) throw new ApiError("notFound");
    assertManage(c.instructorId);
    commitChange(changeContext(), { table: "courses", key: slug, after: { ...c, deletedAt: new Date().toISOString() }, action: "delete", entity: "course", summary: `Deleted course “${c.title.en}”` });
  },

  async dashboard(): Promise<DashboardData> {
    await wait(200);
    const id = myInstructorId();
    const now = new Date();
    const courses = id ? coursesOf(id) : [];
    const perCourse = courses.map((c) => {
      const realDays = realEnrollmentDays(c.slug);
      const series = dailySeries(c, 30, now, realDays);
      return { course: c, series, students: c.students + realDays.length, revenue30: sum(series.map((p) => p.revenue)) };
    });
    const series: DayPoint[] = Array.from({ length: 30 }, (_, i) => ({
      day: perCourse[0]?.series[i].day ?? "", date: perCourse[0]?.series[i].date ?? now,
      enrollments: sum(perCourse.map((p) => p.series[i].enrollments)), revenue: Math.round(sum(perCourse.map((p) => p.series[i].revenue)) * 100) / 100,
    }));
    const rated = courses.filter((c) => c.ratingCount > 0);
    const rating = rated.length ? sum(rated.map((c) => c.rating * c.ratingCount)) / sum(rated.map((c) => c.ratingCount)) : 0;
    const recentReviews = courses
      .flatMap((c) => reviewsFor(c).map((r) => ({ ...r, courseTitle: c.title, slug: c.slug })))
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const slugs = new Set(courses.map((c) => c.slug));
    const openQuestions = readDb().qa.filter((t) => slugs.has(t.courseSlug) && t.replies.every((r) => r.role === "student") && !t.resolved).length;
    return {
      courses,
      totals: { students: sum(perCourse.map((p) => p.students)), revenue30: Math.round(sum(perCourse.map((p) => p.revenue30)) * 100) / 100, rating, published: courses.filter((c) => c.status === "published").length, drafts: courses.filter((c) => c.status === "draft").length },
      series,
      top: [...perCourse].sort((a, b) => b.revenue30 - a.revenue30).slice(0, 5).map(({ course, students, revenue30 }) => ({ course, students, revenue30: Math.round(revenue30 * 100) / 100 })),
      recentReviews,
      openQuestions,
    };
  },

  /** Real learners from this browser's DB, plus a few demo rows per seeded course. */
  async students(): Promise<(StudentRow & { courseTitle: Course["title"] })[]> {
    await wait(150);
    const id = myInstructorId();
    const now = new Date();
    const courses = id ? coursesOf(id) : [];
    const db = readDb();
    const users = allUsersData();
    const rows: (StudentRow & { courseTitle: Course["title"] })[] = [];
    for (const c of courses) {
      for (const [userId, data] of Object.entries(users)) {
        if (!data.enrollments.some((e) => e.slug === c.slug)) continue;
        const acc = db.accounts[userId];
        if (!acc || acc.deletedAt) continue;
        const days = Object.keys(data.activity).sort();
        rows.push({
          id: `${userId}:${c.slug}`, name: acc.name, email: acc.email, course: c.slug, courseTitle: c.title,
          progress: courseProgress(c, getUserData(userId)).percent, lastActive: days[days.length - 1] ?? dayKey(data.enrollments.find((e) => e.slug === c.slug)!.at), real: true,
        });
      }
      rows.push(...demoStudents(c, now).map((r) => ({ ...r, courseTitle: c.title })));
    }
    return rows;
  },

  async questions() {
    await wait(150);
    const id = myInstructorId();
    const courses = id ? coursesOf(id) : [];
    const bySlug = new Map(courses.map((c) => [c.slug, c]));
    return readDb().qa
      .filter((t) => bySlug.has(t.courseSlug))
      .map((t) => {
        const c = bySlug.get(t.courseSlug)!;
        const lesson = c.sections.flatMap((s) => s.lessons).find((l) => l.id === t.lessonId);
        return { ...t, courseTitle: c.title, lessonTitle: lesson?.title };
      })
      .sort((a, b) => b.at.localeCompare(a.at));
  },

  async answer(threadId: string, author: string, role: "instructor" | "admin", text: string) {
    await wait(120);
    saveQa((all) => all.map((t) => (t.id === threadId ? { ...t, replies: [...t.replies, { id: newId("qar"), author, role, text, at: new Date().toISOString() }] } : t)));
  },

  async setResolved(threadId: string, resolved: boolean) {
    saveQa((all) => all.map((t) => (t.id === threadId ? { ...t, resolved } : t)));
  },

  async analytics(slug: string) {
    await wait(200);
    const c = getCourseAny(slug);
    if (!c) throw new ApiError("notFound");
    assertManage(c.instructorId);
    const realDays = realEnrollmentDays(slug);
    const lessons = c.sections.flatMap((s) => s.lessons);
    return {
      course: c,
      series: dailySeries(c, 90, new Date(), realDays),
      completion: lessonCompletion(c).map((p, i) => ({ ...p, title: lessons[i].title })),
      ratings: ratingDistribution(c.rating, c.ratingCount),
      students: c.students + realDays.length,
    };
  },
};
