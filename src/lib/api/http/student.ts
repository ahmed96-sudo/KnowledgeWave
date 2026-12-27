import { noEffects, type Effects } from "@/lib/learning/actions";
import { dayKey } from "@/lib/learning/dates";
import { totalXp } from "@/lib/learning/gamification";
import type { CheckoutInput } from "@/lib/learning/card";
import type { ProfileInput, ReviewInput, UserData } from "@/lib/schemas";
import type { CallOpts } from "../types";
import { newKey } from "../use-idempotency-key";
import type { mockStudentApi as MockStudent } from "../mock/student";
import { http } from "./client";

type R<K extends keyof typeof MockStudent> = Awaited<ReturnType<(typeof MockStudent)[K]>>;
const enc = encodeURIComponent;
/** The server derives the learner from the session cookie, so the leading `userId` argument is ignored everywhere. */
const done = (p: Promise<unknown>): Promise<Effects> => p.then(noEffects);

/** Learner endpoints (`/me/*`, quiz, checkout). Everything but the demo-only `resetDemo`. */
export const httpStudent = {
  getData: () => http<UserData>("GET", "/me/learning"),
  enroll: (_userId: string, slugs: string[]) => http<Effects>("POST", "/me/enrollments", { slugs }),
  async completeLesson(_userId: string, slug: string, lessonId: string) {
    const fx = await http<Effects>("POST", `/me/lessons/${enc(lessonId)}/complete`, { courseSlug: slug });
    return { ...fx, certificateId: fx.certificateId, courseCompleted: fx.courseCompleted };
  },
  /** `day` = the learner's local calendar day (the server adds watch time to it). */
  savePosition: (_userId: string, slug: string, lessonId: string, positionSec: number, watchedSec: number, opts?: CallOpts) =>
    done(http("PUT", "/me/progress", { courseSlug: slug, lessonId, positionSec, watchedSec, day: dayKey(new Date()) }, opts)),
  addNote: (_userId: string, n: { courseSlug: string; lessonId: string; atSec: number; text: string }, opts?: CallOpts) => done(http("POST", "/me/notes", n, opts)),
  deleteNote: (_userId: string, id: string) => done(http("DELETE", `/me/notes/${enc(id)}`)),
  /** `saved` = is the course in the wishlist right now (the caller knows), so no lookup request or race is needed. */
  toggleWishlist: (_userId: string, slug: string, saved?: boolean) => done(http(saved ? "DELETE" : "PUT", `/me/wishlist/${enc(slug)}`)),
  markNotificationsRead: (_userId: string, ids?: string[]) => done(http("POST", "/me/notifications/read", ids ? { ids } : {})),
  submitReview: (_userId: string, slug: string, input: ReviewInput) => http<Effects>("PUT", `/me/reviews/${enc(slug)}`, input),
  updateProfile: (_userId: string, p: ProfileInput) => done(http("PATCH", "/me/profile", p)),
  updateSettings: (_userId: string, s: Partial<UserData["settings"]>) => done(http("PATCH", "/me/settings", s)),
  getLeaderboard: () => http<R<"getLeaderboard">>("GET", "/me/leaderboard"),
  getQa: (slug: string, lessonId: string) => http<R<"getQa">>("GET", `/courses/${enc(slug)}/lessons/${enc(lessonId)}/qa`),
  /** `author` is ignored: the server uses the caller's name. */
  askQuestion: (slug: string, lessonId: string, _author: string, text: string, opts?: CallOpts) =>
    http("POST", `/courses/${enc(slug)}/lessons/${enc(lessonId)}/qa`, { text }, opts).then(() => undefined),
  /** `author` and `role` are ignored: the server uses the caller's name and role. */
  replyToQuestion: (threadId: string, _author: string, _role: "student" | "instructor" | "admin", text: string, opts?: CallOpts) =>
    http("POST", `/qa/${enc(threadId)}/replies`, { text }, opts).then(() => undefined),
  /** Questions without answers. `forbidden` until every lesson is done; `{questions: []}` when the course has no quiz. */
  getQuiz: (slug: string) => http<R<"getQuiz">>("GET", `/courses/${enc(slug)}/quiz`),
  submitQuiz: (_userId: string, slug: string, answers: number[], durationSec: number, opts?: CallOpts) =>
    http<R<"submitQuiz">>("POST", `/courses/${enc(slug)}/quiz-attempts`, { answers, durationSec }, opts),
  /** The server requires an Idempotency-Key here; callers pass one, and a missing key is created so an order can never be sent without it. */
  checkout: (_userId: string, slugs: string[], card: CheckoutInput, coupon?: string, opts?: CallOpts) =>
    http<R<"checkout">>("POST", "/me/orders", { slugs, card, ...(coupon ? { coupon } : {}) }, { idempotencyKey: opts?.idempotencyKey ?? newKey() }),
  totalXp: (d: UserData) => totalXp(d.xpEvents),
};
