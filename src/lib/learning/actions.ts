import type { Course, Localized, Notification, Order, ProfileInput, ReviewInput, UserData, XpEvent } from "@/lib/schemas";
import type { QuizQuestion } from "@/lib/mock-data/quizzes";
import { dayKey } from "./dates";
import { XP, computeStats, levelFromXp, newlyUnlocked, totalXp } from "./gamification";
import { adjacentLessons, lessonsOf } from "./progress";
import { gradeQuiz } from "./quiz";

/**
 * Pure state transitions over one learner's data. The mock API applies them to localStorage;
 * Express will own the same rules later. None of these mutate their input.
 */
let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const emptyUserData = (): UserData => ({
  enrollments: [], progress: {}, lastLesson: {}, notes: [], wishlist: [], orders: [], reviews: {},
  quizAttempts: [], xpEvents: [], badges: {}, notifications: [], certificates: [], activity: {},
  settings: { weeklyGoal: 5, emailNotifications: true, productUpdates: false, autoplayNext: true },
  bio: "",
});

export type Effects = {
  xpGained: number;
  levelUp?: number;
  newBadges: string[];
  certificateId?: string;
  courseCompleted?: string;
};
export const noEffects = (): Effects => ({ xpGained: 0, newBadges: [] });

const L = (en: string, ar: string): Localized => ({ en, ar });

function xp(d: UserData, type: XpEvent["type"], amount: number, at: Date, refId?: string): UserData {
  return { ...d, xpEvents: [...d.xpEvents, { id: newId("xp"), type, amount, at: at.toISOString(), refId }] };
}

function notify(d: UserData, kind: Notification["kind"], title: Localized, body: Localized, at: Date): UserData {
  return { ...d, notifications: [{ id: newId("n"), kind, title, body, at: at.toISOString(), read: false }, ...d.notifications] };
}

/** Awards newly earned badges and reports XP / level changes between two snapshots. */
export function settle(before: UserData, after: UserData, now: Date): { data: UserData; effects: Effects } {
  let data = after;
  const stats = computeStats(data, now);
  const unlocked = newlyUnlocked(stats, data);
  for (const b of unlocked) {
    data = { ...data, badges: { ...data.badges, [b.id]: now.toISOString() } };
    data = notify(data, "badge", L("Badge unlocked", "تم فتح وسام جديد"), L(`You earned “${b.name.en}”.`, `حصلت على «${b.name.ar}».`), now);
  }
  const lvlBefore = levelFromXp(totalXp(before.xpEvents)).level;
  const lvlAfter = levelFromXp(totalXp(data.xpEvents)).level;
  if (lvlAfter > lvlBefore) {
    data = notify(data, "xp", L(`Level ${lvlAfter} reached!`, `وصلت إلى المستوى ${lvlAfter}!`), L("Keep going, you are on a roll.", "واصل التقدم، أنت في تقدم رائع."), now);
  }
  return {
    data,
    effects: {
      xpGained: totalXp(data.xpEvents) - totalXp(before.xpEvents),
      levelUp: lvlAfter > lvlBefore ? lvlAfter : undefined,
      newBadges: unlocked.map((b) => b.id),
    },
  };
}

export function enroll(d: UserData, courses: Course[], now: Date): UserData {
  let out = d;
  for (const c of courses) {
    if (out.enrollments.some((e) => e.slug === c.slug)) continue;
    out = { ...out, enrollments: [...out.enrollments, { slug: c.slug, at: now.toISOString() }], wishlist: out.wishlist.filter((s) => s !== c.slug) };
    out = notify(out, "course", L("You are enrolled!", "تم تسجيلك في الدورة!"), L(`Start learning “${c.title.en}”.`, `ابدأ تعلّم «${c.title.ar}».`), now);
  }
  return out;
}

export function completeLesson(d: UserData, course: Course, lessonId: string, now: Date): { data: UserData; certificateId?: string; courseCompleted?: boolean } {
  if (d.progress[lessonId]?.completed) return { data: d };
  const lessons = lessonsOf(course);
  const lesson = lessons.find((l) => l.id === lessonId);
  if (!lesson) return { data: d };

  let out: UserData = { ...d, progress: { ...d.progress, [lessonId]: { completed: true, positionSec: 0, completedAt: now.toISOString() } } };
  out = xp(out, "lesson", XP.lesson, now, lessonId);
  const next = adjacentLessons(course, lessonId).next;
  if (next) out = { ...out, lastLesson: { ...out.lastLesson, [course.slug]: next.id } };

  const allDone = lessons.every((l) => out.progress[l.id]?.completed);
  if (allDone && !out.certificates.some((c) => c.courseSlug === course.slug)) {
    const cert = { id: newId("cert").toUpperCase(), courseSlug: course.slug, issuedAt: now.toISOString() };
    out = { ...out, certificates: [...out.certificates, cert] };
    out = xp(out, "course", XP.courseComplete, now, course.slug);
    out = notify(out, "certificate", L("Certificate ready", "الشهادة جاهزة"), L(`You completed “${course.title.en}”.`, `أتممت دورة «${course.title.ar}».`), now);
    return { data: out, certificateId: cert.id, courseCompleted: true };
  }
  return { data: out };
}

/** Saves resume position and adds watch time to today's activity. */
export function savePosition(d: UserData, course: Course, lessonId: string, positionSec: number, watchedSec: number, now: Date): UserData {
  const prev = d.progress[lessonId];
  const day = dayKey(now);
  return {
    ...d,
    progress: { ...d.progress, [lessonId]: { completed: prev?.completed ?? false, positionSec: prev?.completed ? 0 : Math.max(0, Math.floor(positionSec)), completedAt: prev?.completedAt } },
    lastLesson: { ...d.lastLesson, [course.slug]: lessonId },
    activity: watchedSec > 0 ? { ...d.activity, [day]: (d.activity[day] ?? 0) + Math.min(watchedSec, 120) } : d.activity,
  };
}

export const addNote = (d: UserData, n: { courseSlug: string; lessonId: string; atSec: number; text: string }, now: Date): UserData => ({
  ...d, notes: [...d.notes, { id: newId("note"), createdAt: now.toISOString(), ...n, atSec: Math.floor(n.atSec) }],
});
export const deleteNote = (d: UserData, id: string): UserData => ({ ...d, notes: d.notes.filter((n) => n.id !== id) });

export const toggleWishlist = (d: UserData, slug: string): UserData => ({
  ...d, wishlist: d.wishlist.includes(slug) ? d.wishlist.filter((s) => s !== slug) : [...d.wishlist, slug],
});

export function placeOrder(d: UserData, order: Omit<Order, "id" | "createdAt" | "status">, courses: Course[], now: Date): { data: UserData; order: Order } {
  const full: Order = { ...order, id: `KW-${Math.floor(now.getTime() / 1000).toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`, createdAt: now.toISOString(), status: "paid" };
  let out: UserData = { ...d, orders: [full, ...d.orders] };
  out = enroll(out, courses, now);
  out = notify(out, "order", L("Order confirmed", "تم تأكيد الطلب"), L(`Order ${full.id} is complete.`, `تم إكمال الطلب ${full.id}.`), now);
  return { data: out, order: full };
}

export function submitQuiz(d: UserData, course: Course, questions: QuizQuestion[], answers: number[], durationSec: number, now: Date) {
  const g = gradeQuiz(questions, answers);
  const alreadyPassed = d.quizAttempts.some((a) => a.courseSlug === course.slug && a.passed);
  const attempt = { id: newId("quiz"), courseSlug: course.slug, score: g.score, total: g.total, passed: g.passed, at: now.toISOString(), durationSec, answers };
  let out: UserData = { ...d, quizAttempts: [attempt, ...d.quizAttempts] };
  const reward = g.passed && !alreadyPassed ? XP.quizPass + (g.perfect ? XP.quizPerfectBonus : 0) : XP.quizRetry;
  out = xp(out, "quiz", reward, now, attempt.id);
  return { data: out, attempt, result: g };
}

export function submitReview(d: UserData, slug: string, input: ReviewInput, now: Date): UserData {
  const first = !d.reviews[slug];
  let out: UserData = { ...d, reviews: { ...d.reviews, [slug]: { rating: input.rating, comment: input.comment.trim(), date: now.toISOString() } } };
  if (first) out = xp(out, "review", XP.review, now, slug);
  return out;
}

export const markRead = (d: UserData, ids?: string[]): UserData => ({
  ...d, notifications: d.notifications.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n)),
});

export const updateProfile = (d: UserData, p: Pick<ProfileInput, "bio" | "weeklyGoal">): UserData => ({
  ...d, bio: p.bio, settings: { ...d.settings, weeklyGoal: p.weeklyGoal },
});

