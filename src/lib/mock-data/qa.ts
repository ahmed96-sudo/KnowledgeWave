import type { QaThread } from "@/lib/schemas";
import { courses } from "./courses";

/** One seeded question with an instructor reply on the first lesson of every course. */
export const seedQa = (): QaThread[] =>
  courses.map((c, i) => {
    const ar = c.language === "ar";
    const lessonId = c.sections[0].lessons[0].id;
    const at = new Date(2026, 8, 1 + (i % 20), 10, 0).toISOString();
    return {
      id: `qa-${c.slug}`,
      courseSlug: c.slug,
      lessonId,
      author: ar ? "ياسمين" : "Yasmin",
      text: ar ? "هل يمكنك اقتراح تمارين إضافية لهذا الجزء؟" : "Could you suggest some extra practice for this part?",
      at,
      replies: [{
        id: `qar-${c.slug}`,
        author: "Instructor",
        role: "instructor",
        text: ar ? "بالتأكيد! حاول إعادة بناء المثال بنفسك دون النظر إلى الشرح، ثم قارن النتيجة." : "Sure! Try rebuilding the example on your own without looking, then compare your result.",
        at: new Date(new Date(at).getTime() + 3_600_000 * 5).toISOString(),
      }],
    };
  });
