import type { Localized, UserData, XpEvent } from "@/lib/schemas";
import { addDays, dayKey, sameWeek } from "./dates";

export const XP = { lesson: 20, courseComplete: 150, quizPass: 50, quizPerfectBonus: 25, quizRetry: 5, review: 15 } as const;
export const PASS_MARK = 0.7;

/** Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000… */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFromXp(xp: number) {
  const level = Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2));
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xp, start, next, into: xp - start, span: next - start, percent: Math.round(((xp - start) / (next - start)) * 100) };
}

export const totalXp = (events: XpEvent[]) => events.reduce((n, e) => n + e.amount, 0);

/** Days with any learning activity (watch time or XP). */
export function activeDays(data: Pick<UserData, "activity" | "xpEvents">): Set<string> {
  const days = new Set<string>();
  for (const [day, sec] of Object.entries(data.activity)) if (sec >= 30) days.add(day);
  for (const e of data.xpEvents) days.add(dayKey(e.at));
  return days;
}

/** Current streak counts back from today; a streak stays alive if you were active yesterday. */
export function streaks(days: Set<string>, now: Date) {
  let current = 0;
  let cursor = days.has(dayKey(now)) ? now : addDays(now, -1);
  while (days.has(dayKey(cursor))) { current++; cursor = addDays(cursor, -1); }

  const sorted = [...days].sort();
  let best = 0, run = 0, prev: string | null = null;
  for (const d of sorted) {
    run = prev && dayKey(addDays(new Date(prev + "T12:00:00"), 1)) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best, activeToday: days.has(dayKey(now)) };
}

export type Stats = ReturnType<typeof computeStats>;

export function computeStats(data: UserData, now = new Date()) {
  const lvl = levelFromXp(totalXp(data.xpEvents));
  const st = streaks(activeDays(data), now);
  const doneLessons = Object.entries(data.progress).filter(([, p]) => p.completed);
  const weeklyLessons = doneLessons.filter(([, p]) => p.completedAt && sameWeek(p.completedAt, now)).length;
  const weeklyXp = data.xpEvents.filter((e) => sameWeek(e.at, now)).reduce((n, e) => n + e.amount, 0);
  const secondsLearned = Object.values(data.activity).reduce((a, b) => a + b, 0);
  return {
    ...lvl,
    streak: st.current,
    bestStreak: st.best,
    activeToday: st.activeToday,
    lessonsDone: doneLessons.length,
    coursesCompleted: data.certificates.length,
    weeklyLessons,
    weeklyXp,
    minutesLearned: Math.round(secondsLearned / 60),
  };
}

export type BadgeDef = { id: string; icon: string; name: Localized; description: Localized; test: (s: Stats, d: UserData) => boolean };

const B = (id: string, icon: string, en: [string, string], ar: [string, string], test: BadgeDef["test"]): BadgeDef => ({
  id, icon, name: { en: en[0], ar: ar[0] }, description: { en: en[1], ar: ar[1] }, test,
});

export const BADGES: BadgeDef[] = [
  B("first-lesson", "play", ["First step", "Complete your first lesson"], ["الخطوة الأولى", "أكمل درسك الأول"], (s) => s.lessonsDone >= 1),
  B("first-course", "graduation", ["Graduate", "Finish a whole course"], ["خريج", "أنهِ دورة كاملة"], (s) => s.coursesCompleted >= 1),
  B("streak-3", "flame", ["On a roll", "Learn 3 days in a row"], ["في تقدم", "تعلّم 3 أيام متتالية"], (s) => s.bestStreak >= 3),
  B("streak-7", "flame", ["Unstoppable", "Learn 7 days in a row"], ["لا يُوقف", "تعلّم 7 أيام متتالية"], (s) => s.bestStreak >= 7),
  B("quiz-ace", "target", ["Quiz ace", "Score 100% on a quiz"], ["بطل الاختبارات", "احصل على 100% في اختبار"], (_s, d) => d.quizAttempts.some((q) => q.score === q.total)),
  B("reviewer", "star", ["Helpful reviewer", "Review a course"], ["مقيّم مفيد", "قيّم دورة"], (_s, d) => Object.keys(d.reviews).length >= 1),
  B("collector", "library", ["Curious mind", "Enroll in 3 courses"], ["عقل فضولي", "سجّل في 3 دورات"], (_s, d) => d.enrollments.length >= 3),
  B("marathon", "zap", ["Marathoner", "Complete 10 lessons"], ["عدّاء ماراثون", "أكمل 10 دروس"], (s) => s.lessonsDone >= 10),
  B("level-5", "trophy", ["Level 5", "Reach level 5"], ["المستوى 5", "ابلغ المستوى 5"], (s) => s.level >= 5),
];

export const newlyUnlocked = (s: Stats, d: UserData) => BADGES.filter((b) => !d.badges[b.id] && b.test(s, d));

/** Last 7 days (oldest first) of learning minutes, for the activity chart. */
export function weekActivity(data: Pick<UserData, "activity">, now: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(now, i - 6);
    return { day: dayKey(d), date: d, minutes: Math.round((data.activity[dayKey(d)] ?? 0) / 60) };
  });
}
