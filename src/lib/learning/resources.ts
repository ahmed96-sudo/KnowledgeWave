import type { Course, Lesson, Note } from "@/lib/schemas";

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

const pick = (v: { en: string; ar: string }, locale: string) => (locale === "ar" ? v.ar : v.en);

/** Markdown cheat sheet for a whole course: outcomes, requirements and the lesson outline. */
export function courseSheet(course: Course, locale: string): string {
  const ar = locale === "ar";
  const lines = [
    `# ${pick(course.title, locale)}`,
    "",
    pick(course.subtitle, locale),
    "",
    `## ${ar ? "ماذا ستتعلّم" : "What you will learn"}`,
    ...course.outcomes.map((o) => `- ${pick(o, locale)}`),
    "",
    `## ${ar ? "المتطلبات" : "Requirements"}`,
    ...course.requirements.map((r) => `- ${pick(r, locale)}`),
    "",
    `## ${ar ? "المنهج" : "Outline"}`,
    ...course.sections.flatMap((s) => [`### ${pick(s.title, locale)}`, ...s.lessons.map((l) => `- ${pick(l.title, locale)} (${clock(l.durationSec)})`), ""]),
    `${ar ? "الفيديو من" : "Video by"} ${course.credit.channel} (YouTube)`,
  ];
  return lines.join("\n");
}

/** The learner's own notes for one lesson, with timestamps. */
export function notesSheet(course: Course, lesson: Lesson, notes: Note[], locale: string): string {
  const ar = locale === "ar";
  const mine = notes.filter((n) => n.lessonId === lesson.id).sort((a, b) => a.atSec - b.atSec);
  return [
    `# ${pick(course.title, locale)}`,
    `## ${pick(lesson.title, locale)}`,
    "",
    ...(mine.length ? mine.map((n) => `- **${clock(n.atSec)}** ${n.text}`) : [ar ? "لا توجد ملاحظات بعد." : "No notes yet."]),
  ].join("\n");
}
