import type { Category, Coupon, Course, Instructor, Review } from "@/lib/schemas";
import { categories as seedCategories, courses as seedCourses, instructors as seedInstructors, reviews as seedReviews } from "@/lib/mock-data";
import { allUsersData, readDb } from "@/lib/db";

/**
 * Catalog reads = seed data overlaid with whatever users created or edited (stored in the mock DB).
 * On the server (no localStorage) this returns the seed data unchanged.
 */
function overlay<T extends { deletedAt?: string }>(seed: T[], idOf: (x: T) => string, edits: Record<string, T>): T[] {
  const map = new Map(seed.map((x) => [idOf(x), x]));
  for (const [id, v] of Object.entries(edits)) map.set(id, v);
  return [...map.values()];
}

/** Every non-deleted course in any status (drafts and archived included). */
export const allCourses = (): Course[] =>
  overlay(seedCourses, (c) => c.slug, readDb().courses).filter((c) => !c.deletedAt);

/** Including soft-deleted ones, for the admin "deleted" view. */
export const allCoursesWithDeleted = (): Course[] => overlay(seedCourses, (c) => c.slug, readDb().courses);

export const isPublic = (c: Course) => c.status === "published" && !c.deletedAt;
export const publicCourses = (): Course[] => allCourses().filter(isPublic);
export const getCourseAny = (slug: string): Course | undefined => allCourses().find((c) => c.slug === slug);
/** Like `getCourseAny` but also finds soft-deleted courses (enrolled learners keep access to those). */
export const findCourse = (slug: string): Course | undefined => allCoursesWithDeleted().find((c) => c.slug === slug);

export const allCategories = (): Category[] => overlay(seedCategories, (c) => c.slug, readDb().categories).filter((c) => !c.deletedAt);
export const allCategoriesWithDeleted = (): Category[] => overlay(seedCategories, (c) => c.slug, readDb().categories);

export const allInstructors = (): Instructor[] => overlay(seedInstructors, (i) => i.id, readDb().instructors).filter((i) => !i.deletedAt);

export const allCoupons = (): Coupon[] => Object.values(readDb().coupons).filter((c) => !c.deletedAt);
export const findActiveCoupon = (code: string): Coupon | undefined => {
  const c = readDb().coupons[code.trim().toUpperCase()];
  return c && c.active && !c.deletedAt ? c : undefined;
};

export const reviewKey = {
  user: (userId: string, slug: string) => `user:${userId}:${slug}`,
};

/** Seed reviews plus reviews written by learners, minus anything an admin hid. */
export function reviewsFor(course: Course, opts: { includeHidden?: boolean } = {}): Review[] {
  const db = readDb();
  const out: Review[] = seedReviews.filter((r) => r.courseId === course.id);
  for (const [userId, data] of Object.entries(allUsersData())) {
    const mine = data.reviews[course.slug];
    if (!mine) continue;
    const name = db.accounts[userId]?.name ?? "Learner";
    out.push({
      id: reviewKey.user(userId, course.slug), courseId: course.id,
      author: { en: name, ar: name }, rating: mine.rating,
      comment: { en: mine.comment || "—", ar: mine.comment || "—" }, date: mine.date,
    });
  }
  return opts.includeHidden ? out : out.filter((r) => !db.hiddenReviews[r.id]);
}

/** Every review on the platform, for moderation. */
export function allReviews(): (Review & { slug: string; hidden: boolean })[] {
  const hidden = readDb().hiddenReviews;
  return allCoursesWithDeleted().flatMap((c) => reviewsFor(c, { includeHidden: true }).map((r) => ({ ...r, slug: c.slug, hidden: !!hidden[r.id] })));
}
