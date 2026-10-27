import { describe, expect, it } from "vitest";
import { courses } from "@/lib/mock-data";
import { CourseSchema, type Lesson } from "@/lib/schemas";
import { draftFromCourse, draftToCourse, emptyDraft, mirror, parseYouTubeUrl, uid, validateDraft, validateVideoFile, MAX_VIDEO_BYTES, type Draft } from "./draft";
import { dailySeries, demoStudents, lessonCompletion, PLATFORM_FEE, rng } from "@/lib/analytics";

const lesson = (over: Partial<Lesson> = {}): Lesson => ({
  id: uid("les"), title: { en: "Intro", ar: "" }, durationSec: 600, video: { type: "youtube", id: "PkZNo7MFNFg" }, preview: false, ...over,
});

const validDraft = (): Draft => ({
  ...emptyDraft("omar-haddad"),
  title: { en: "My course", ar: "" }, subtitle: { en: "A short subtitle", ar: "" }, description: { en: "A description that is long enough to publish.", ar: "" },
  outcomes: [{ en: "Learn things", ar: "" }],
  sections: [{ id: "s1", title: { en: "Basics", ar: "" }, lessons: [lesson()] }],
});

describe("parseYouTubeUrl", () => {
  it.each([
    ["https://www.youtube.com/watch?v=PkZNo7MFNFg", "PkZNo7MFNFg", undefined],
    ["https://youtu.be/PkZNo7MFNFg?t=90", "PkZNo7MFNFg", 90],
    ["youtube.com/watch?v=PkZNo7MFNFg&t=1m30s", "PkZNo7MFNFg", 90],
    ["https://www.youtube.com/embed/PkZNo7MFNFg", "PkZNo7MFNFg", undefined],
    ["https://www.youtube.com/shorts/PkZNo7MFNFg", "PkZNo7MFNFg", undefined],
    ["https://m.youtube.com/watch?v=PkZNo7MFNFg&start=12", "PkZNo7MFNFg", 12],
    ["PkZNo7MFNFg", "PkZNo7MFNFg", undefined],
  ])("%s", (input, id, start) => {
    expect(parseYouTubeUrl(input)).toEqual({ id, start });
  });
  it("rejects things that are not videos", () => {
    for (const bad of ["", "hello", "https://example.com/watch?v=PkZNo7MFNFg", "https://www.youtube.com/watch?v=short", "https://www.youtube.com/"]) expect(parseYouTubeUrl(bad)).toBeNull();
  });
});

describe("validateVideoFile", () => {
  it("accepts mp4 and webm within 500 MB", () => {
    expect(validateVideoFile({ type: "video/mp4", size: 1000 })).toBeNull();
    expect(validateVideoFile({ type: "video/webm", size: MAX_VIDEO_BYTES })).toBeNull();
  });
  it("rejects other types, empty files and oversized files", () => {
    expect(validateVideoFile({ type: "video/quicktime", size: 10 })).toBe("type");
    expect(validateVideoFile({ type: "application/pdf", size: 10 })).toBe("type");
    expect(validateVideoFile({ type: "video/mp4", size: 0 })).toBe("empty");
    expect(validateVideoFile({ type: "video/mp4", size: MAX_VIDEO_BYTES + 1 })).toBe("size");
  });
});

describe("validateDraft", () => {
  it("flags the minimum for saving a draft", () => {
    const issues = validateDraft(emptyDraft("omar-haddad"), "draft").map((i) => i.key);
    expect(issues).toEqual(expect.arrayContaining(["title", "noLessons"]));
  });
  it("accepts a complete draft at both levels", () => {
    expect(validateDraft(validDraft(), "draft")).toEqual([]);
    expect(validateDraft(validDraft(), "publish")).toEqual([]);
  });
  it("needs more to publish", () => {
    const d = { ...validDraft(), description: { en: "short", ar: "" }, subtitle: { en: "", ar: "" }, outcomes: [{ en: "", ar: "" }] };
    expect(validateDraft(d, "draft")).toEqual([]);
    expect(validateDraft(d, "publish").map((i) => i.key)).toEqual(expect.arrayContaining(["description", "subtitle", "outcomes"]));
  });
  it("checks lessons, quiz questions and pricing", () => {
    const d = validDraft();
    d.sections[0].lessons = [lesson({ video: { type: "youtube", id: "bad" } }), lesson({ title: { en: "", ar: "" } }), lesson({ durationSec: 0 })];
    d.quiz = [{ id: "q", q: { en: "Q?", ar: "" }, options: [{ en: "a", ar: "" }, { en: "b", ar: "" }, { en: "", ar: "" }, { en: "d", ar: "" }], answer: 0 }];
    d.price = 20; d.originalPrice = 10;
    expect(validateDraft(d, "draft").map((i) => i.key)).toEqual(expect.arrayContaining(["lessonVideo", "lessonTitle", "lessonDuration", "questionIncomplete", "originalPrice"]));
  });
  it("accepts an uploaded video source", () => {
    const d = validDraft();
    d.sections[0].lessons = [lesson({ video: { type: "upload", assetId: "asset-1", mimeType: "video/webm" } })];
    expect(validateDraft(d, "publish")).toEqual([]);
  });
});

describe("draftToCourse", () => {
  it("builds a valid stored course with mirrored languages and a free preview", () => {
    const c = draftToCourse(validDraft(), { slug: "my-course", creatorName: "Omar" });
    expect(CourseSchema.safeParse(c).success).toBe(true);
    expect(c.title).toEqual({ en: "My course", ar: "My course" });
    expect(c.sections[0].lessons[0].preview).toBe(true);
    expect(c.id).toBe("c-my-course");
    expect(c).toMatchObject({ rating: 0, ratingCount: 0, students: 0, status: "draft", durationSec: 600, credit: { channel: "Omar" } });
    expect(c.thumbnail).toContain("PkZNo7MFNFg");
    expect(c.previewVideo).toMatchObject({ type: "youtube", end: 180 });
  });
  it("drops empty sections, fills defaults and keeps stats when editing", () => {
    const base = courses[0];
    const d = { ...draftFromCourse(base), sections: [...draftFromCourse(base).sections, { id: "empty", title: { en: "", ar: "" }, lessons: [] }], outcomes: [] };
    const c = draftToCourse(d, { slug: base.slug, existing: base, creatorName: "x" });
    expect(c.sections).toHaveLength(base.sections.length);
    expect(c.outcomes).toHaveLength(1);
    expect([c.rating, c.ratingCount, c.students, c.id]).toEqual([base.rating, base.ratingCount, base.students, base.id]);
  });
  it("caps the preview at three minutes and uses the upload poster", () => {
    const d = validDraft();
    d.sections[0].lessons = [lesson({ video: { type: "youtube", id: "PkZNo7MFNFg", start: 100, end: 2000 } })];
    expect(draftToCourse(d, { slug: "a", creatorName: "x" }).previewVideo).toMatchObject({ start: 100, end: 280 });
    d.sections[0].lessons = [lesson({ video: { type: "upload", assetId: "a1" }, thumbnail: "data:image/jpeg;base64,AAA" })];
    const c = draftToCourse(d, { slug: "b", creatorName: "x" });
    expect(c.thumbnail).toBe("data:image/jpeg;base64,AAA");
    expect(c.previewVideo.type).toBe("upload");
  });
  it("round-trips a seeded course unchanged where it matters", () => {
    const base = courses[3];
    const back = draftToCourse(draftFromCourse(base), { slug: base.slug, existing: base, creatorName: "x" });
    expect(back.title).toEqual(base.title);
    expect(back.sections.map((s) => s.lessons.length)).toEqual(base.sections.map((s) => s.lessons.length));
    expect(back.price).toBe(base.price);
  });
  it("mirror fills the missing language", () => {
    expect(mirror({ en: " Hi ", ar: "" })).toEqual({ en: "Hi", ar: "Hi" });
    expect(mirror({ en: "", ar: "مرحبا" })).toEqual({ en: "مرحبا", ar: "مرحبا" });
  });
});

describe("analytics", () => {
  const now = new Date(2026, 9, 21, 12);
  const course = { slug: "react-from-scratch", students: 41200, price: 59.99 };

  it("is deterministic and totals net revenue", () => {
    const a = dailySeries(course, 30, now), b = dailySeries(course, 30, now);
    expect(a).toEqual(b);
    expect(a).toHaveLength(30);
    expect(a[0].revenue).toBeCloseTo(a[0].enrollments * 59.99 * (1 - PLATFORM_FEE), 1);
  });
  it("gives the same value for the same date regardless of window size", () => {
    const short = dailySeries(course, 7, now), long = dailySeries(course, 30, now);
    expect(long.slice(-7).map((p) => p.enrollments)).toEqual(short.map((p) => p.enrollments));
  });
  it("adds real enrollments on top and is quiet for brand-new courses", () => {
    const today = dailySeries({ ...course, students: 0 }, 3, now, ["2026-10-21", "2026-10-21"]);
    expect(today.map((p) => p.enrollments)).toEqual([0, 0, 2]);
  });
  it("completion decays along the lessons", () => {
    const c = courses[0];
    const pts = lessonCompletion(c);
    expect(pts).toHaveLength(c.sections.flatMap((s) => s.lessons).length);
    expect(pts[0].percent).toBeGreaterThan(pts[pts.length - 1].percent);
    expect(pts.every((p) => p.percent >= 8 && p.percent <= 100)).toBe(true);
  });
  it("demo students are stable and absent for new courses", () => {
    expect(demoStudents({ slug: "a", students: 100 }, now)).toEqual(demoStudents({ slug: "a", students: 100 }, now));
    expect(demoStudents({ slug: "a", students: 0 }, now)).toEqual([]);
    expect(rng("x")()).toBe(rng("x")());
  });
});
