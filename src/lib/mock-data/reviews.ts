import type { Review } from "@/lib/schemas";
import { courses } from "./courses";

const names: [string, string][] = [
  ["Yasmin A.", "ياسمين ع."], ["Jonas W.", "يوناس و."], ["Huda S.", "هدى س."], ["Karim M.", "كريم م."],
  ["Sofia L.", "صوفيا ل."], ["Ali R.", "علي ر."], ["Noor H.", "نور ح."], ["Tom B.", "توم ب."],
  ["Lina K.", "لينا ك."], ["Ahmed F.", "أحمد ف."], ["Maya D.", "مايا د."], ["Omar T.", "عمر ت."],
];
const comments: [string, string, number][] = [
  ["Clear, well paced and easy to follow. Exactly what I needed.", "واضح ومتدرّج وسهل المتابعة. هذا بالضبط ما أحتاجه.", 5],
  ["Great explanations and practical examples. I learned a lot.", "شروحات رائعة وأمثلة عملية. تعلمت الكثير.", 5],
  ["Solid course. A few parts could go deeper, but overall very good.", "كورس قوي. بعض الأجزاء تحتاج عمقاً أكثر لكنه ممتاز عموماً.", 4],
  ["I finally understand the basics. Highly recommended for beginners.", "أخيراً فهمت الأساسيات. أنصح به بشدة للمبتدئين.", 5],
  ["Good value and a friendly teaching style.", "قيمة ممتازة وأسلوب تدريس ودود.", 4],
  ["Helped me move from theory to real practice.", "ساعدني على الانتقال من النظرية إلى التطبيق الفعلي.", 5],
];

/** Four deterministic reviews per course. */
export const reviews: Review[] = courses.flatMap((c, ci) =>
  [0, 1, 2, 3].map((k) => {
    const [nEn, nAr] = names[(ci + k * 3) % names.length];
    const [cEn, cAr, rating] = comments[(ci + k) % comments.length];
    return {
      id: `r-${c.slug}-${k + 1}`,
      courseId: c.id,
      author: { en: nEn, ar: nAr },
      rating,
      comment: { en: cEn, ar: cAr },
      date: `2026-0${1 + ((ci + k) % 9)}-${String(5 + ((ci * 3 + k * 5) % 20)).padStart(2, "0")}`,
    };
  }),
);
