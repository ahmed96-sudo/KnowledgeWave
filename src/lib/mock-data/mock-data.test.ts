import { describe, expect, it } from "vitest";
import { CategorySchema, CourseSchema, InstructorSchema, ReviewSchema, RoadmapSchema, TestimonialSchema, UserSchema } from "@/lib/schemas";
import { categories, courses, demoUsers, instructors, reviews, roadmaps, testimonials } from "./index";

describe("mock data", () => {
  it("validates against the Zod schemas", () => {
    courses.forEach((c) => expect(() => CourseSchema.parse(c), c.slug).not.toThrow());
    categories.forEach((c) => CategorySchema.parse(c));
    instructors.forEach((i) => InstructorSchema.parse(i));
    reviews.forEach((r) => ReviewSchema.parse(r));
    roadmaps.forEach((r) => RoadmapSchema.parse(r));
    testimonials.forEach((t) => TestimonialSchema.parse(t));
    demoUsers.forEach((u) => UserSchema.parse(u));
  });

  it("has unique ids and slugs", () => {
    expect(new Set(courses.map((c) => c.slug)).size).toBe(courses.length);
    expect(new Set(courses.map((c) => c.id)).size).toBe(courses.length);
    expect(new Set(reviews.map((r) => r.id)).size).toBe(reviews.length);
  });

  it("keeps references consistent", () => {
    const slugs = new Set(courses.map((c) => c.slug));
    courses.forEach((c) => {
      expect(categories.some((k) => k.slug === c.category), `${c.slug} category`).toBe(true);
      expect(instructors.some((i) => i.id === c.instructorId), `${c.slug} instructor`).toBe(true);
    });
    roadmaps.forEach((r) => r.courses.forEach((s) => expect(slugs.has(s), `${r.slug} -> ${s}`).toBe(true)));
    reviews.forEach((r) => expect(courses.some((c) => c.id === r.courseId)).toBe(true));
  });

  it("splits each video into contiguous lessons that add up to the course duration", () => {
    courses.forEach((c) => {
      const lessons = c.sections.flatMap((s) => s.lessons);
      expect(lessons.reduce((n, l) => n + l.durationSec, 0), c.slug).toBe(c.durationSec);
      lessons.forEach((l, i) => {
        if (l.video.type !== "youtube" || i === 0) return;
        const prev = lessons[i - 1].video;
        if (prev.type === "youtube") expect(l.video.start).toBe(prev.end);
      });
    });
  });

  it("instructor profiles report the right number of courses", () => {
    instructors.forEach((i) => expect(i.courses, i.id).toBe(courses.filter((c) => c.instructorId === i.id).length));
  });

  it("covers both languages in the catalog", () => {
    expect(courses.some((c) => c.language === "ar")).toBe(true);
    expect(courses.some((c) => c.language === "en")).toBe(true);
  });
});
