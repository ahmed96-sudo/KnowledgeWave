import type { DayPoint } from "@/lib/analytics";
import type { Draft } from "@/lib/builder/draft";
import type { Course, CourseStatus } from "@/lib/schemas";
import type { mockInstructorApi as MockInstructor } from "../mock/instructor";
import type { CallOpts } from "../types";
import { http } from "./client";

type R<K extends keyof typeof MockInstructor> = Awaited<ReturnType<(typeof MockInstructor)[K]>>;
const enc = encodeURIComponent;

/** JSON has dates as strings; the charts format `DayPoint.date` as a Date. */
export type WireDayPoint = Omit<DayPoint, "date"> & { date: string };
export const toDayPoints = (series: WireDayPoint[]): DayPoint[] => series.map((p) => ({ ...p, date: new Date(p.date) }));

/** Instructor area (`/instructor/*`). The server derives the instructor from the session; admins pass `canManage`. */
export const httpInstructor = {
  myCourses: () => http<Course[]>("GET", "/instructor/courses"),
  getForEdit: (slug: string) => http<Course>("GET", `/instructor/courses/${enc(slug)}`),
  /** New course = POST (send an idempotencyKey so a retry can't create two); existing = PUT. `creatorName` is ignored (the server knows the owner). */
  saveCourse: (draft: Draft, opts: { slug?: string; creatorName: string } & CallOpts) =>
    opts.slug
      ? http<Course>("PUT", `/instructor/courses/${enc(opts.slug)}`, draft)
      : http<Course>("POST", "/instructor/courses", draft, { idempotencyKey: opts.idempotencyKey }),
  setStatus: (slug: string, status: CourseStatus) => http<Course>("PATCH", `/instructor/courses/${enc(slug)}/status`, { status }),
  deleteCourse: (slug: string) => http("DELETE", `/instructor/courses/${enc(slug)}`),
  async dashboard(): Promise<R<"dashboard">> {
    const d = await http<Omit<R<"dashboard">, "series"> & { series: WireDayPoint[] }>("GET", "/instructor/dashboard");
    return { ...d, series: toDayPoints(d.series) };
  },
  students: () => http<R<"students">>("GET", "/instructor/students"),
  questions: () => http<R<"questions">>("GET", "/instructor/questions"),
  /** `author` and `role` are ignored: the server uses the caller. */
  answer: (threadId: string, _author: string, _role: "instructor" | "admin", text: string) =>
    http("POST", `/instructor/questions/${enc(threadId)}/replies`, { text }).then(() => undefined),
  setResolved: (threadId: string, resolved: boolean) => http("PATCH", `/instructor/questions/${enc(threadId)}`, { resolved }),
  async analytics(slug: string): Promise<R<"analytics">> {
    const a = await http<Omit<R<"analytics">, "series"> & { series: WireDayPoint[] }>("GET", `/instructor/courses/${enc(slug)}/analytics`);
    return { ...a, series: toDayPoints(a.series) };
  },
};
