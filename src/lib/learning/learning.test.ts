import { beforeEach, describe, expect, it } from "vitest";
import { courses } from "@/lib/mock-data";
import { quizFor } from "@/lib/mock-data/quizzes";
import { CheckoutSchema, detectBrand, expiryValid, formatCardNumber, formatExpiry, luhnValid } from "./card";
import { findCoupon, priceCart } from "./coupons";
import { addDays, dayKey, weekStart } from "./dates";
import { activeDays, BADGES, computeStats, levelFromXp, streaks, xpForLevel } from "./gamification";
import * as A from "./actions";
import { adjacentLessons, courseProgress, lessonsOf } from "./progress";
import { seedDemoStudent } from "./seed";
import { buildLeaderboard } from "./leaderboard";
import { getUserData, resetDb, saveUserData } from "@/lib/db";
import { studentApi } from "@/lib/api/student";

const NOW = new Date(2026, 9, 21, 14, 0); // Wed 21 Oct 2026, local time
const course = courses.find((c) => c.slug === "python-for-beginners")!;
const lessons = lessonsOf(course);

describe("card", () => {
  it("validates with Luhn", () => {
    expect(luhnValid("4242 4242 4242 4242")).toBe(true);
    expect(luhnValid("4242 4242 4242 4243")).toBe(false);
    expect(luhnValid("123")).toBe(false);
  });
  it("detects brands and formats numbers", () => {
    expect(detectBrand("4242")).toBe("visa");
    expect(detectBrand("5555 5555")).toBe("mastercard");
    expect(detectBrand("3782")).toBe("amex");
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatExpiry("1228")).toBe("12/28");
  });
  it("checks expiry through the end of the month", () => {
    expect(expiryValid("10/26", NOW)).toBe(true);
    expect(expiryValid("09/26", NOW)).toBe(false);
    expect(expiryValid("13/30", NOW)).toBe(false);
    expect(expiryValid("1/30", NOW)).toBe(false);
  });
  it("validates the whole form", () => {
    const ok = { name: "Amira Student", email: "a@b.co", number: "4242 4242 4242 4242", expiry: "12/40", cvc: "123" };
    expect(CheckoutSchema.safeParse(ok).success).toBe(true);
    expect(CheckoutSchema.safeParse({ ...ok, cvc: "12" }).success).toBe(false);
    expect(CheckoutSchema.safeParse({ ...ok, number: "1111 1111 1111 1111" }).success).toBe(false);
  });
});

describe("coupons", () => {
  it("finds codes case-insensitively and prices carts in cents", () => {
    expect(findCoupon(" wave10 ")?.percent).toBe(10);
    expect(findCoupon("NOPE")).toBeUndefined();
    expect(priceCart([49.99, 29.99], findCoupon("WAVE10"))).toEqual({ subtotal: 79.98, discount: 8, total: 71.98 });
    expect(priceCart([0, 0])).toEqual({ subtotal: 0, discount: 0, total: 0 });
  });
});

describe("levels", () => {
  it("follows 50·n·(n−1) thresholds", () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(299).level).toBe(2);
    expect(levelFromXp(300).level).toBe(3);
    expect(levelFromXp(150)).toMatchObject({ start: 100, next: 300, into: 50, percent: 25 });
  });
});

describe("dates and streaks", () => {
  it("starts weeks on Monday", () => {
    expect(dayKey(weekStart(NOW))).toBe("2026-10-19");
    expect(dayKey(weekStart(new Date(2026, 9, 25)))).toBe("2026-10-19"); // Sunday
  });
  it("counts consecutive days, tolerating an inactive today", () => {
    const d = (n: number) => dayKey(addDays(NOW, -n));
    expect(streaks(new Set([d(0), d(1), d(2)]), NOW).current).toBe(3);
    expect(streaks(new Set([d(1), d(2)]), NOW).current).toBe(2);
    expect(streaks(new Set([d(2), d(3)]), NOW).current).toBe(0);
    expect(streaks(new Set([d(0), d(1), d(5), d(6), d(7), d(8)]), NOW)).toMatchObject({ current: 2, best: 4 });
  });
  it("ignores trivial watch time but counts XP events", () => {
    const d = A.emptyUserData();
    d.activity[dayKey(NOW)] = 10;
    expect(activeDays(d).size).toBe(0);
    d.activity[dayKey(NOW)] = 45;
    expect(activeDays(d).size).toBe(1);
  });
});

describe("lessons and certificates", () => {
  it("awards XP once per lesson", () => {
    let d = A.emptyUserData();
    d = A.completeLesson(d, course, lessons[0].id, NOW).data;
    d = A.completeLesson(d, course, lessons[0].id, NOW).data;
    expect(d.xpEvents).toHaveLength(1);
    expect(d.xpEvents[0].amount).toBe(20);
    expect(d.lastLesson[course.slug]).toBe(lessons[1].id);
  });
  it("issues one certificate and bonus XP when the last lesson is finished", () => {
    let d = A.emptyUserData();
    let cert: string | undefined;
    for (const l of lessons) { const r = A.completeLesson(d, course, l.id, NOW); d = r.data; cert = r.certificateId ?? cert; }
    expect(cert).toBeTruthy();
    expect(d.certificates).toHaveLength(1);
    expect(d.xpEvents.reduce((n, e) => n + e.amount, 0)).toBe(lessons.length * 20 + 150);
    expect(courseProgress(course, d)).toMatchObject({ percent: 100, complete: true });
    A.completeLesson(d, course, lessons[0].id, NOW);
    expect(d.certificates).toHaveLength(1);
  });
  it("resumes at the last unfinished lesson", () => {
    let d = A.emptyUserData();
    d = A.savePosition(d, course, lessons[3].id, 120, 60, NOW);
    expect(courseProgress(course, d).resumeLessonId).toBe(lessons[3].id);
    d = A.completeLesson(d, course, lessons[3].id, NOW).data;
    expect(courseProgress(course, d).resumeLessonId).toBe(lessons[4].id);
    expect(adjacentLessons(course, lessons[0].id)).toMatchObject({ prev: null, next: lessons[1] });
    expect(adjacentLessons(course, lessons[8].id).next).toBeNull();
  });
  it("tracks watch time per day, capped per save", () => {
    const d = A.savePosition(A.emptyUserData(), course, lessons[0].id, 10, 9999, NOW);
    expect(d.activity[dayKey(NOW)]).toBe(120);
  });
});

describe("quizzes", () => {
  const qs = quizFor(course.category);
  it("rewards the first pass fully and retries a little", () => {
    const perfect = qs.map((q) => q.answer);
    const first = A.submitQuiz(A.emptyUserData(), course, qs, perfect, 60, NOW);
    expect(first.result).toMatchObject({ passed: true, perfect: true });
    expect(first.data.xpEvents[0].amount).toBe(75);
    const again = A.submitQuiz(first.data, course, qs, perfect, 60, NOW);
    expect(again.data.xpEvents[1].amount).toBe(5);
    const failed = A.submitQuiz(A.emptyUserData(), course, qs, [-1, -1, -1, -1], 10, NOW);
    expect(failed.result.passed).toBe(false);
  });
  it("every category has a four-question quiz with a valid answer index", () => {
    for (const c of courses) {
      const quiz = quizFor(c.category);
      expect(quiz).toHaveLength(4);
      quiz.forEach((q) => { expect(q.options).toHaveLength(4); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(4); });
    }
  });
});

describe("settle", () => {
  it("unlocks badges once and reports level-ups", () => {
    const before = A.emptyUserData();
    const after = A.completeLesson(before, course, lessons[0].id, NOW).data;
    const first = A.settle(before, after, NOW);
    expect(first.effects.newBadges).toContain("first-lesson");
    expect(first.effects.xpGained).toBe(20);
    expect(A.settle(first.data, first.data, NOW).effects.newBadges).toEqual([]);

    const big = { ...before, xpEvents: [{ id: "x", type: "lesson" as const, amount: 120, at: NOW.toISOString() }] };
    expect(A.settle(before, big, NOW).effects.levelUp).toBe(2);
  });
  it("defines unique badge ids", () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe("orders, wishlist, reviews", () => {
  it("places an order, enrolls, and clears the wishlist entry", () => {
    let d = A.toggleWishlist(A.emptyUserData(), course.slug);
    expect(d.wishlist).toEqual([course.slug]);
    const r = A.placeOrder(d, { items: [{ slug: course.slug, title: course.title, price: course.price }], subtotal: 10, discount: 1, total: 9, cardBrand: "visa", cardLast4: "4242" }, [course], NOW);
    d = r.data;
    expect(r.order.id).toMatch(/^KW-/);
    expect(d.enrollments.map((e) => e.slug)).toEqual([course.slug]);
    expect(d.wishlist).toEqual([]);
    expect(d.orders).toHaveLength(1);
  });
  it("pays XP for the first review only", () => {
    let d = A.submitReview(A.emptyUserData(), course.slug, { rating: 5, comment: "Great" }, NOW);
    d = A.submitReview(d, course.slug, { rating: 4, comment: "Updated" }, NOW);
    expect(d.reviews[course.slug].rating).toBe(4);
    expect(d.xpEvents).toHaveLength(1);
  });
});

describe("demo seed", () => {
  it("has a finished course, two in progress and a long streak", () => {
    const d = seedDemoStudent(courses, NOW);
    const stats = computeStats(d, NOW);
    expect(d.certificates.map((c) => c.courseSlug)).toEqual(["ui-ux-design-figma"]);
    expect(d.enrollments).toHaveLength(3);
    expect(stats.streak).toBeGreaterThanOrEqual(10);
    expect(stats.level).toBeGreaterThanOrEqual(3);
    expect(Object.keys(d.badges)).toEqual(expect.arrayContaining(["first-lesson", "first-course", "quiz-ace", "streak-7"]));
  });
});

describe("leaderboard", () => {
  it("ranks the learner among the peers", () => {
    const rows = buildLeaderboard({ name: "Me", xp: 500 });
    expect(rows.find((r) => r.me)?.rank).toBe(5);
    expect(rows.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe("mock api + storage", () => {
  beforeEach(() => { resetDb(); });
  it("seeds the demo student once and persists changes", async () => {
    const a = getUserData("u-student");
    expect(a.enrollments.length).toBe(3);
    await studentApi.toggleWishlist("u-student", "react-from-scratch");
    expect(getUserData("u-student").wishlist).toContain("react-from-scratch");
  });
  it("gives new users an empty profile", () => {
    expect(getUserData("someone-new").enrollments).toEqual([]);
  });
  it("completes lessons end to end and reports effects", async () => {
    saveUserData("t1", A.emptyUserData());
    await studentApi.enroll("t1", [course.slug]);
    const fx = await studentApi.completeLesson("t1", course.slug, lessons[0].id);
    expect(fx.xpGained).toBe(20);
    expect(fx.newBadges).toContain("first-lesson");
  });
  it("checks out with a test card and rejects the decline card", async () => {
    const card = { name: "Amira Student", email: "a@b.co", number: "4242 4242 4242 4242", expiry: "12/40", cvc: "123" };
    const { order } = await studentApi.checkout("t2", [course.slug], card, "WAVE10");
    expect(order.discount).toBeCloseTo(course.price * 0.1, 1);
    expect(getUserData("t2").enrollments).toHaveLength(1);
    await expect(studentApi.checkout("t2", [course.slug], { ...card, number: "4000 0000 0000 0002" })).rejects.toMatchObject({ code: "cardDeclined" });
  });
  it("survives corrupted storage", () => {
    localStorage.setItem("kw-db-v1", "{not json");
    expect(getUserData("u-student").enrollments.length).toBe(3);
  });
});
