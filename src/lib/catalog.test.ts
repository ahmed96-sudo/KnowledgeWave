import { describe, expect, it } from "vitest";
import { courses } from "@/lib/mock-data";
import { queryCourses, recommendCourses } from "./catalog";

describe("queryCourses", () => {
  it("filters by category and level", () => {
    const r = queryCourses(courses, { category: ["development"], level: ["beginner"], pageSize: 50 });
    expect(r.items.length).toBeGreaterThan(0);
    r.items.forEach((c) => { expect(c.category).toBe("development"); expect(c.level).toBe("beginner"); });
  });
  it("filters by price, rating and language", () => {
    queryCourses(courses, { price: "free", pageSize: 50 }).items.forEach((c) => expect(c.price).toBe(0));
    queryCourses(courses, { price: "paid", pageSize: 50 }).items.forEach((c) => expect(c.price).toBeGreaterThan(0));
    queryCourses(courses, { minRating: 4.8, pageSize: 50 }).items.forEach((c) => expect(c.rating).toBeGreaterThanOrEqual(4.8));
    queryCourses(courses, { language: ["ar"], pageSize: 50 }).items.forEach((c) => expect(c.language).toBe("ar"));
  });
  it("searches titles and tags", () => {
    expect(queryCourses(courses, { q: "seo" }).items.every((c) => /seo/i.test(c.title.en + c.tags.join(" ")))).toBe(true);
  });
  it("sorts", () => {
    const asc = queryCourses(courses, { sort: "price-asc", pageSize: 50 }).items.map((c) => c.price);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const pop = queryCourses(courses, { sort: "popular", pageSize: 50 }).items.map((c) => c.students);
    expect(pop).toEqual([...pop].sort((a, b) => b - a));
  });
  it("paginates and clamps out-of-range pages", () => {
    const first = queryCourses(courses, { pageSize: 5, page: 1 });
    expect(first.items).toHaveLength(5);
    expect(first.pageCount).toBe(Math.ceil(courses.length / 5));
    expect(queryCourses(courses, { pageSize: 5, page: 999 }).page).toBe(first.pageCount);
  });
  it("facet counts ignore their own filter", () => {
    const r = queryCourses(courses, { category: ["design"], pageSize: 50 });
    expect(r.facets.category.development).toBeGreaterThan(0);
    expect(r.total).toBe(r.facets.category.design);
  });
  it("returns an empty page for no matches", () => {
    const r = queryCourses(courses, { q: "zzzzzz" });
    expect(r.items).toEqual([]);
    expect(r.pageCount).toBe(1);
  });
});

describe("recommendCourses", () => {
  it("favours categories the user viewed", () => {
    const r = recommendCourses(courses, { viewedCategories: ["design", "design"], limit: 3 });
    expect(r.every((c) => c.category === "design")).toBe(true);
  });
  it("falls back to top picks and excludes owned courses", () => {
    const r = recommendCourses(courses, { excludeSlugs: ["cs50-introduction"], limit: 4 });
    expect(r).toHaveLength(4);
    expect(r.map((c) => c.slug)).not.toContain("cs50-introduction");
  });
});
