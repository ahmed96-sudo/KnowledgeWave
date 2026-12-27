import { quizForCourse } from "@/lib/mock-data/quizzes";
import { priceCart } from "@/lib/learning/coupons";
import { findActiveCoupon, findCourse, getCourseAny } from "@/lib/data/catalog";
import { commitChange } from "@/lib/data/audit";
import { CheckoutSchema, DECLINE_TEST_NUMBER, detectBrand, digitsOnly, type CheckoutInput } from "@/lib/learning/card";
import * as A from "@/lib/learning/actions";
import { buildLeaderboard } from "@/lib/learning/leaderboard";
import { computeStats, totalXp } from "@/lib/learning/gamification";
import { getQa, getUserData, resetDb, saveQa, saveUserData, updateDb } from "@/lib/db";
import { changeContext } from "./context";
import type { PublicQuizQuestion, QaThread, ProfileInput, ReviewInput, UserData } from "@/lib/schemas";
import type { CallOpts } from "../types";
import { wait } from "./delay";
import { ApiError } from "../errors";

/** Learning actions still work on a soft-deleted course (enrolled learners keep access); buying one does not. */
const course = (slug: string, { deleted = true } = {}) => {
  const c = deleted ? findCourse(slug) : getCourseAny(slug);
  if (!c) throw new ApiError("notFound");
  return c;
};

/**
 * Load → apply a pure transition → settle badges/levels → save. Returns what changed for toasts.
 * While an admin is acting as this user, important changes are written to the audit log (and are revertible).
 */
async function commit(userId: string, fn: (d: UserData, now: Date) => UserData, opts: { delay?: number; audit?: string } = {}): Promise<A.Effects> {
  if (opts.delay) await wait(opts.delay);
  const now = new Date();
  const before = getUserData(userId);
  const { data, effects } = A.settle(before, fn(before, now), now);
  const ctx = changeContext();
  if (opts.audit && ctx?.actingAs) {
    commitChange(ctx, { table: "users", key: userId, after: data, action: "update", entity: "learner data", summary: `${opts.audit} (as ${ctx.actingAs.name})` });
  } else {
    saveUserData(userId, data);
  }
  return effects;
}

export const mockStudentApi = {
  async getData(userId: string) {
    await wait(120);
    return getUserData(userId);
  },

  async enroll(userId: string, slugs: string[]) {
    return commit(userId, (d, now) => A.enroll(d, slugs.map((s) => course(s, { deleted: false })), now), { delay: 150, audit: "Enrolled in courses" });
  },

  async completeLesson(userId: string, slug: string, lessonId: string) {
    let certificateId: string | undefined;
    let courseCompleted: string | undefined;
    const effects = await commit(userId, (d, now) => {
      const r = A.completeLesson(d, course(slug), lessonId, now);
      certificateId = r.certificateId;
      if (r.courseCompleted) courseCompleted = slug;
      return r.data;
    }, { audit: "Completed a lesson" });
    return { ...effects, certificateId, courseCompleted };
  },

  /** Called every few seconds by the player; no latency, no toasts. */
  async savePosition(userId: string, slug: string, lessonId: string, positionSec: number, watchedSec: number, opts?: CallOpts) {
    void opts;
    return commit(userId, (d, now) => A.savePosition(d, course(slug), lessonId, positionSec, watchedSec, now));
  },

  addNote: (userId: string, n: { courseSlug: string; lessonId: string; atSec: number; text: string }, opts?: CallOpts) => { void opts; return commit(userId, (d, now) => A.addNote(d, n, now), { audit: "Added a note" }); },
  deleteNote: (userId: string, id: string) => commit(userId, (d) => A.deleteNote(d, id)),
  /** `saved` (is it in the wishlist now?) is only needed by the http version to pick PUT or DELETE; the mock just flips it. */
  toggleWishlist: (userId: string, slug: string, saved?: boolean) => { void saved; return commit(userId, (d) => A.toggleWishlist(d, slug), { audit: "Changed wishlist" }); },
  markNotificationsRead: (userId: string, ids?: string[]) => commit(userId, (d) => A.markRead(d, ids)),
  submitReview: (userId: string, slug: string, input: ReviewInput) => commit(userId, (d, now) => A.submitReview(d, slug, input, now), { audit: "Submitted a review" }),
  updateProfile: (userId: string, p: ProfileInput) => {
    // The name lives on the account (it is what the session and reviews read), the rest on learner data.
    updateDb((db) => { if (db.accounts[userId]) db.accounts[userId].name = p.name; });
    return commit(userId, (d) => A.updateProfile(d, p), { audit: "Updated profile" });
  },
  updateSettings: (userId: string, s: Partial<UserData["settings"]>) => commit(userId, (d) => ({ ...d, settings: { ...d.settings, ...s } })),

  /** Questions WITHOUT answers, like the real API. Empty when the course has no quiz. */
  async getQuiz(slug: string): Promise<{ questions: PublicQuizQuestion[] }> {
    await wait(100);
    return { questions: quizForCourse(course(slug)).map(({ id, q, options }) => ({ id, q, options })) };
  },

  async submitQuiz(userId: string, slug: string, answers: number[], durationSec: number, opts?: CallOpts) {
    void opts;
    const c = course(slug);
    const questions = quizForCourse(c);
    if (questions.length === 0) throw new ApiError("invalid");
    let out: ReturnType<typeof A.submitQuiz> | undefined;
    const effects = await commit(userId, (d, now) => { out = A.submitQuiz(d, c, questions, answers, durationSec, now); return out.data; }, { delay: 300, audit: "Took a quiz" });
    return { effects, attempt: out!.attempt, result: { ...out!.result, correct: questions.map((q) => q.answer) } };
  },

  /** Mock payment: validates the card, simulates processing, creates the order and enrolls. */
  async checkout(userId: string, slugs: string[], card: CheckoutInput, couponCode?: string, opts?: CallOpts) {
    void opts;
    await wait(1400);
    const parsed = CheckoutSchema.safeParse(card);
    if (!parsed.success) throw new ApiError("cardInvalid");
    if (digitsOnly(card.number) === DECLINE_TEST_NUMBER) throw new ApiError("cardDeclined");
    const items = slugs.map((s) => course(s, { deleted: false }));
    const coupon = couponCode ? findActiveCoupon(couponCode) : undefined;
    const { subtotal, discount, total } = priceCart(items.map((c) => c.price), coupon);
    let order: ReturnType<typeof A.placeOrder>["order"] | undefined;
    const effects = await commit(userId, (d, now) => {
      const r = A.placeOrder(d, {
        items: items.map((c) => ({ slug: c.slug, title: c.title, price: c.price })),
        subtotal, discount, total, coupon: coupon?.code,
        cardBrand: detectBrand(card.number), cardLast4: digitsOnly(card.number).slice(-4),
      }, items, now);
      order = r.order;
      return r.data;
    }, { audit: "Placed an order" });
    return { order: order!, effects };
  },

  async getLeaderboard(userId: string, name: string) {
    await wait(120);
    const d = getUserData(userId);
    const weekly = computeStats(d).weeklyXp;
    return buildLeaderboard({ name, xp: weekly });
  },

  async getQa(slug: string, lessonId: string) {
    await wait(100);
    return getQa(slug, lessonId);
  },
  async askQuestion(slug: string, lessonId: string, author: string, text: string, opts?: CallOpts) {
    void opts;
    const t: QaThread = { id: A.newId("qa"), courseSlug: slug, lessonId, author, text, at: new Date().toISOString(), replies: [] };
    saveQa((all) => [t, ...all]);
  },
  async replyToQuestion(threadId: string, author: string, role: "student" | "instructor" | "admin", text: string, opts?: CallOpts) {
    void opts;
    saveQa((all) => all.map((t) => (t.id === threadId ? { ...t, replies: [...t.replies, { id: A.newId("qar"), author, role, text, at: new Date().toISOString() }] } : t)));
  },

  async resetDemo() {
    resetDb();
  },

  totalXp: (d: UserData) => totalXp(d.xpEvents),
};
