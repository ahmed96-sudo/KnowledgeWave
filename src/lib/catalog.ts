import type { Course, Level } from "@/lib/schemas";
import { normalize } from "./search";

export type CourseSort = "popular" | "rating" | "newest" | "price-asc" | "price-desc";

export type CourseQuery = {
  q?: string;
  category?: string[];
  level?: Level[];
  language?: ("en" | "ar")[];
  price?: "free" | "paid";
  minRating?: number;
  sort?: CourseSort;
  page?: number;
  pageSize?: number;
};

export type CourseListResult = {
  items: Course[];
  total: number;
  page: number;
  pageCount: number;
  facets: { category: Record<string, number>; level: Record<string, number> };
};

const sorters: Record<CourseSort, (a: Course, b: Course) => number> = {
  popular: (a, b) => b.students - a.students,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  newest: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

export function queryCourses(all: Course[], query: CourseQuery): CourseListResult {
  const { q, category, level, language, price, minRating, sort = "popular", page = 1, pageSize = 9 } = query;
  const nq = q ? normalize(q) : "";

  const matches = (c: Course, skip?: "category" | "level") =>
    (!nq || normalize(`${c.title.en} ${c.title.ar} ${c.tags.join(" ")}`).includes(nq)) &&
    (skip === "category" || !category?.length || category.includes(c.category)) &&
    (skip === "level" || !level?.length || level.includes(c.level)) &&
    (!language?.length || language.includes(c.language)) &&
    (!price || (price === "free" ? c.price === 0 : c.price > 0)) &&
    (!minRating || c.rating >= minRating);

  const filtered = all.filter((c) => matches(c)).sort(sorters[sort]);

  // Facet counts ignore their own filter so the user can see alternatives.
  const count = (key: "category" | "level") => {
    const out: Record<string, number> = {};
    for (const c of all) if (matches(c, key)) out[c[key]] = (out[c[key]] ?? 0) + 1;
    return out;
  };

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  return {
    items: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    total: filtered.length,
    page: safePage,
    pageCount,
    facets: { category: count("category"), level: count("level") },
  };
}

export type RecommendInput = { viewedCategories?: string[]; excludeSlugs?: string[]; limit?: number };

/** Mock "recommended for you": favour categories the user looked at, then rating and popularity. */
export function recommendCourses(all: Course[], { viewedCategories = [], excludeSlugs = [], limit = 4 }: RecommendInput = {}): Course[] {
  const weight = new Map<string, number>();
  viewedCategories.forEach((c, i) => weight.set(c, (weight.get(c) ?? 0) + 1 + i * 0.01));
  return all
    .filter((c) => !excludeSlugs.includes(c.slug))
    .map((c) => ({
      c,
      score: (weight.get(c.category) ?? 0) * 5 + c.rating + (c.bestseller ? 0.6 : 0) + Math.log10(c.students) / 3,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.c);
}

export const totalMinutes = (c: Course) => Math.round(c.durationSec / 60);
export const lessonCount = (c: Course) => c.sections.reduce((n, s) => n + s.lessons.length, 0);
