import type { CourseQuery, RecommendInput } from "@/lib/catalog";
import type { mockApi as MockApi } from "../mock";
import { http } from "./client";

type R<K extends keyof typeof MockApi> = Awaited<ReturnType<(typeof MockApi)[K]>>;

/** `?a=1&b=x,y`: arrays become comma lists, empty/undefined values are dropped. */
export function qs(params: Record<string, string | number | string[] | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    const val = Array.isArray(v) ? v.join(",") : v;
    if (val !== undefined && val !== "") sp.set(k, String(val));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

const enc = encodeURIComponent;

/** Public catalog (read-only). The server applies the visibility rules from the session cookie. */
export const httpCatalog = {
  listCourses: (query: CourseQuery = {}) => http<R<"listCourses">>("GET", `/courses${qs({ ...query })}`),
  getCourse: (slug: string) => http<R<"getCourse">>("GET", `/courses/${enc(slug)}`),
  getCoursesBySlugs: (slugs: string[]) => (slugs.length ? http<R<"getCoursesBySlugs">>("GET", `/courses/by-slugs${qs({ slugs })}`) : Promise.resolve([])),
  getRecommended: (input: RecommendInput = {}) => http<R<"getRecommended">>("GET", `/courses/recommended${qs({ ...input })}`),
  getRelated: (slug: string, limit = 3) => http<R<"getRelated">>("GET", `/courses/${enc(slug)}/related${qs({ limit })}`),
  getCategories: () => http<R<"getCategories">>("GET", "/categories"),
  getInstructors: () => http<R<"getInstructors">>("GET", "/instructors"),
  getInstructor: (id: string) => http<R<"getInstructor">>("GET", `/instructors/${enc(id)}`),
  /** Takes the course SLUG (the backend route is by slug). */
  getReviews: (slug: string) => http<R<"getReviews">>("GET", `/courses/${enc(slug)}/reviews`),
  getRoadmaps: () => http<R<"getRoadmaps">>("GET", "/roadmaps"),
  getRoadmap: (slug: string) => http<R<"getRoadmap">>("GET", `/roadmaps/${enc(slug)}`),
  getTestimonials: () => http<R<"getTestimonials">>("GET", "/testimonials"),
  search: (query: string, limit = 5) => http<R<"search">>("GET", `/search${qs({ q: query, limit })}`),
};
