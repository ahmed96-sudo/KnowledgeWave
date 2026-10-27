import type { Course, UserData } from "@/lib/schemas";
import { addDays, dayKey } from "./dates";
import { addNote, completeLesson, emptyUserData, enroll, newId, settle, submitQuiz, submitReview } from "./actions";
import { lessonsOf } from "./progress";
import { quizFor } from "@/lib/mock-data/quizzes";

/** A lived-in demo account: one finished course, two in progress, a 12-day streak. */
export function seedDemoStudent(courses: Course[], now: Date): UserData {
  const bySlug = (slug: string) => courses.find((c) => c.slug === slug)!;
  const at = (daysAgo: number, hour = 19) => { const x = addDays(now, -daysAgo); x.setHours(Math.min(hour, daysAgo === 0 ? now.getHours() : 23), 15, 0, 0); return x; };

  let d = emptyUserData();
  const figma = bySlug("ui-ux-design-figma"), js = bySlug("javascript-complete-guide"), py = bySlug("python-for-beginners");
  d = enroll(d, [figma], at(12));
  d = enroll(d, [js], at(5));
  d = enroll(d, [py], at(2));

  const plan: [Course, number[]][] = [
    [figma, [11, 10, 9, 8, 8, 7, 6, 5, 5]],
    [js, [4, 3, 2, 1]],
    [py, [1, 0]],
  ];
  for (const [course, days] of plan) {
    const lessons = lessonsOf(course);
    days.forEach((daysAgo, i) => {
      const when = at(daysAgo, 18);
      d = completeLesson(d, course, lessons[i].id, when).data;
      const key = dayKey(when);
      d = { ...d, activity: { ...d.activity, [key]: (d.activity[key] ?? 0) + Math.min(lessons[i].durationSec, 1800) } };
    });
  }

  d = submitQuiz(d, figma, quizFor(figma.category), quizFor(figma.category).map((q) => q.answer), 142, at(5, 20)).data;
  d = submitReview(d, figma.slug, { rating: 5, comment: "Clear and practical. The wireframing section was my favourite." }, at(4, 20));
  d = addNote(d, { courseSlug: js.slug, lessonId: lessonsOf(js)[0].id, atSec: 95, text: "Remember: const for values that never get reassigned." }, at(4, 19));
  d = { ...d, wishlist: ["seo-for-beginners", "machine-learning-for-everybody"], bio: "Learning something new every day." };
  d = { ...d, notifications: [{ id: newId("n"), kind: "system", title: { en: "Welcome to KnowledgeWave", ar: "مرحباً بك في KnowledgeWave" }, body: { en: "Pick up where you left off, or explore a roadmap.", ar: "أكمل من حيث توقفت أو استكشف خريطة طريق." }, at: at(12).toISOString(), read: true }, ...d.notifications] };

  // Mark everything seeded as already seen except the two newest notifications.
  d = { ...d, notifications: d.notifications.map((n, i) => ({ ...n, read: i >= 2 })) };
  return settle(emptyUserData(), d, now).data;
}
