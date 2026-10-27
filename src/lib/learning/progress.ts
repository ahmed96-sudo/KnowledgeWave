import type { Course, Lesson, UserData } from "@/lib/schemas";

export const lessonsOf = (c: Course): Lesson[] => c.sections.flatMap((s) => s.lessons);

export function courseProgress(course: Course, data: Pick<UserData, "progress" | "lastLesson">) {
  const lessons = lessonsOf(course);
  const done = lessons.filter((l) => data.progress[l.id]?.completed).length;
  const percent = Math.round((done / lessons.length) * 100);
  const firstOpen = lessons.find((l) => !data.progress[l.id]?.completed) ?? lessons[0];
  const last = data.lastLesson[course.slug];
  // Resume where the learner stopped unless that lesson is already finished.
  const resume = last && lessons.some((l) => l.id === last) && !data.progress[last]?.completed ? last : firstOpen.id;
  return { done, total: lessons.length, percent, complete: done === lessons.length, resumeLessonId: resume };
}

export function adjacentLessons(course: Course, lessonId: string) {
  const lessons = lessonsOf(course);
  const i = lessons.findIndex((l) => l.id === lessonId);
  return { index: i, prev: i > 0 ? lessons[i - 1] : null, next: i >= 0 && i < lessons.length - 1 ? lessons[i + 1] : null };
}

export const isEnrolled = (data: Pick<UserData, "enrollments">, slug: string) => data.enrollments.some((e) => e.slug === slug);
