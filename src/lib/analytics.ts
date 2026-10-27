import type { Course } from "@/lib/schemas";
import { addDays, dayKey } from "@/lib/learning/dates";

/**
 * Charts mix real activity (what is in this browser's mock DB) with a deterministic baseline, so the demo
 * looks alive. Everything is seeded by the course slug, so the numbers are stable between visits.
 */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const PLATFORM_FEE = 0.15;

export type DayPoint = { day: string; date: Date; enrollments: number; revenue: number };

/** Daily enrollments and net revenue for the last `days` days. `realDays` are the dates of real enrollments. */
export function dailySeries(course: Pick<Course, "slug" | "students" | "price">, days: number, now: Date, realDays: string[] = []): DayPoint[] {
  const perDay = course.students / 6000; // a 40k-student course gains roughly 7 enrollments a day
  const real = new Map<string, number>();
  for (const d of realDays) real.set(d, (real.get(d) ?? 0) + 1);
  // Seeded per slug AND day, so a given date always gets the same value however far back the window starts.
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(now, i - (days - 1));
    const key = dayKey(date);
    const r = rng(`${course.slug}:${key}`)();
    const base = Math.round(perDay * (0.4 + r * 1.2));
    const enrollments = base + (real.get(key) ?? 0);
    return { day: key, date, enrollments, revenue: Math.round(enrollments * course.price * (1 - PLATFORM_FEE) * 100) / 100 };
  });
}

/** Share of enrolled learners who finished each lesson: a decaying curve with seeded noise. */
export function lessonCompletion(course: Pick<Course, "slug" | "sections">): { lessonId: string; percent: number }[] {
  const rand = rng(`${course.slug}:completion`);
  const lessons = course.sections.flatMap((s) => s.lessons);
  let p = 96;
  return lessons.map((l) => { p = Math.max(8, p * (0.9 + rand() * 0.07)); return { lessonId: l.id, percent: Math.round(p) }; });
}

export type StudentRow = { id: string; name: string; email: string; course: string; progress: number; lastActive: string; real: boolean };

const FIRST = ["Yasmin", "Jonas", "Huda", "Karim", "Sofia", "Ali", "Noor", "Tom", "Lina", "Ahmed", "Maya", "Omar"];
const LAST = ["A.", "W.", "S.", "M.", "L.", "R.", "H.", "B.", "K.", "F.", "D.", "T."];

/** A few believable learners per seeded course so the students table is never empty. */
export function demoStudents(course: Pick<Course, "slug" | "students">, now: Date, count = 6): StudentRow[] {
  if (course.students === 0) return [];
  const rand = rng(`${course.slug}:students`);
  return Array.from({ length: count }, (_, i) => {
    const name = `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`;
    return {
      id: `demo-${course.slug}-${i}`, name, email: `${name.split(" ")[0].toLowerCase()}${i}@example.com`, course: course.slug,
      progress: Math.round(rand() * 100), lastActive: dayKey(addDays(now, -Math.floor(rand() * 20))), real: false,
    };
  });
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Review counts for 5★…1★ that average out to `rating` (a bell curve centred on it). */
export function ratingDistribution(rating: number, count: number): { stars: number; count: number }[] {
  if (count === 0) return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 }));
  const w = [5, 4, 3, 2, 1].map((k) => Math.exp(-((k - rating) ** 2) / 0.9));
  const total = sum(w);
  const counts = w.map((x) => Math.round((x / total) * count));
  counts[0] += count - sum(counts); // keep the total exact
  return [5, 4, 3, 2, 1].map((stars, i) => ({ stars, count: counts[i] }));
}
