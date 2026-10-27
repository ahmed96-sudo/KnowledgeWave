import type { Course, Level, Localized, Section } from "@/lib/schemas";

type Flag = "featured" | "bestseller" | "both";
type Def = {
  slug: string; cat: string; ins: string; level: Level; lang?: "en" | "ar";
  price: number; was?: number; yt: string; min: number; channel: string;
  en: [string, string]; ar: [string, string]; tags: string[];
  rating: number; count: number; students: number; flag?: Flag;
};

const L = (en: string, ar: string): Localized => ({ en, ar });

/** Learning outcomes per category (every course shows four). */
const outcomes: Record<string, Localized[]> = {
  development: [
    L("Write clean, modern code you can maintain", "كتابة كود حديث ونظيف يسهل صيانته"),
    L("Build real features step by step", "بناء ميزات حقيقية خطوة بخطوة"),
    L("Debug problems with confidence", "تتبّع الأخطاء وإصلاحها بثقة"),
    L("Understand how the pieces fit together", "فهم كيف تتكامل الأجزاء معاً"),
  ],
  design: [
    L("Apply core design principles to any project", "تطبيق مبادئ التصميم الأساسية على أي مشروع"),
    L("Work fluently in professional tools", "العمل بطلاقة في الأدوات الاحترافية"),
    L("Create polished, consistent visuals", "إنشاء عناصر بصرية متقنة ومتناسقة"),
    L("Present your work with clarity", "عرض أعمالك بوضوح"),
  ],
  "computer-science": [
    L("Think like a programmer and break down problems", "التفكير كمبرمج وتقسيم المشكلات"),
    L("Learn the fundamentals every engineer relies on", "تعلّم الأساسيات التي يعتمد عليها كل مهندس"),
    L("Solve problems with efficient solutions", "حل المشكلات بحلول فعّالة"),
    L("Get ready for more advanced topics", "الاستعداد للمواضيع المتقدمة"),
  ],
  "data-science": [
    L("Clean, explore and analyse real datasets", "تنظيف واستكشاف وتحليل بيانات حقيقية"),
    L("Turn data into clear insights", "تحويل البيانات إلى رؤى واضحة"),
    L("Use the tools analysts use every day", "استخدام الأدوات اليومية للمحللين"),
    L("Build a foundation for machine learning", "بناء أساس لتعلّم الآلة"),
  ],
  business: [
    L("Understand how businesses create value", "فهم كيف تخلق الشركات القيمة"),
    L("Plan, organise and deliver with confidence", "التخطيط والتنظيم والتنفيذ بثقة"),
    L("Read the numbers behind decisions", "قراءة الأرقام وراء القرارات"),
    L("Apply frameworks to real situations", "تطبيق الأطر العملية على مواقف حقيقية"),
  ],
  marketing: [
    L("Reach and understand the right audience", "الوصول إلى الجمهور المناسب وفهمه"),
    L("Plan campaigns that drive results", "تخطيط حملات تحقق نتائج"),
    L("Measure what works and improve it", "قياس ما ينجح وتحسينه"),
    L("Communicate value persuasively", "إيصال القيمة بأسلوب مقنع"),
  ],
  "personal-development": [
    L("Build habits that stick", "بناء عادات تدوم"),
    L("Work and study more effectively", "العمل والدراسة بفعالية أكبر"),
    L("Communicate with clarity and confidence", "التواصل بوضوح وثقة"),
    L("Reflect and keep improving", "المراجعة والتحسّن المستمر"),
  ],
  "art-culture": [
    L("Learn the fundamentals behind great work", "تعلّم الأساسيات وراء الأعمال الرائعة"),
    L("Practise with simple, repeatable exercises", "التدرّب بتمارين بسيطة قابلة للتكرار"),
    L("Develop your own eye and style", "تطوير نظرتك وأسلوبك الخاص"),
    L("Share your work with confidence", "مشاركة أعمالك بثقة"),
  ],
};

const requirementsByLevel: Record<Level, Localized[]> = {
  beginner: [L("No prior experience needed", "لا حاجة لخبرة سابقة"), L("A computer or phone with internet access", "جهاز كمبيوتر أو هاتف مع اتصال بالإنترنت")],
  intermediate: [L("Basic familiarity with the subject", "إلمام أساسي بالموضوع"), L("Willingness to practise alongside the lessons", "الاستعداد للتطبيق أثناء الدروس")],
  advanced: [L("Solid grounding in the fundamentals", "أساس متين في الأساسيات"), L("Experience working on real projects", "خبرة في العمل على مشاريع حقيقية")],
};

const sectionTitles: Localized[] = [L("Foundations", "الأساسيات"), L("Core skills", "المهارات الأساسية"), L("Practice & next steps", "التطبيق والخطوات التالية")];

const defs: Def[] = [
  { slug: "javascript-complete-guide", cat: "development", ins: "omar-haddad", level: "beginner", price: 49.99, was: 89.99, yt: "PkZNo7MFNFg", min: 206, channel: "freeCodeCamp.org",
    en: ["Complete JavaScript Guide", "Master the language of the web, from variables to the DOM."], ar: ["دليل جافاسكريبت الشامل", "أتقن لغة الويب، من المتغيرات حتى التعامل مع DOM."],
    tags: ["javascript", "web", "programming"], rating: 4.8, count: 12840, students: 58400, flag: "both" },
  { slug: "react-from-scratch", cat: "development", ins: "omar-haddad", level: "intermediate", price: 59.99, was: 99.99, yt: "IJ85kCdqWao", min: 283, channel: "freeCodeCamp.org",
    en: ["React from Scratch with Tailwind", "Build modern interfaces with components, state and hooks."], ar: ["ريأكت من الصفر مع Tailwind", "ابنِ واجهات حديثة بالمكوّنات والحالة والـ Hooks."],
    tags: ["react", "tailwind", "frontend"], rating: 4.8, count: 9610, students: 41200, flag: "bestseller" },
  { slug: "nodejs-express-backend", cat: "development", ins: "yusuf-karim", level: "intermediate", price: 54.99, was: 94.99, yt: "G8uL0lFFoN0", min: 148, channel: "freeCodeCamp.org",
    en: ["Node.js & Express Backend Essentials", "Create REST APIs and server apps with Node.js and Express."], ar: ["أساسيات الباك إند بـ Node.js و Express", "أنشئ واجهات REST وتطبيقات خادم باستخدام Node.js وExpress."],
    tags: ["node", "express", "api", "backend"], rating: 4.7, count: 7420, students: 29800 },
  { slug: "ui-ux-design-figma", cat: "design", ins: "layla-mansour", level: "beginner", price: 39.99, was: 69.99, yt: "c9Wg6Cb_YlU", min: 86, channel: "freeCodeCamp.org",
    en: ["UI/UX Design with Figma", "Go from wireframe to mockup to a finished interface design."], ar: ["تصميم UI/UX باستخدام Figma", "انتقل من الهيكل التخطيطي إلى النموذج حتى التصميم النهائي للواجهة."],
    tags: ["figma", "ui", "ux", "wireframe"], rating: 4.9, count: 10230, students: 36800, flag: "both" },
  { slug: "graphic-design-essentials", cat: "design", ins: "layla-mansour", level: "beginner", price: 0, yt: "SnxFkHqN1RA", min: 171, channel: "Flux Academy",
    en: ["Graphic Design Essentials", "Learn layout, colour, typography and composition from the ground up."], ar: ["أساسيات التصميم الجرافيكي", "تعلّم التخطيط والألوان والخطوط والتكوين من الصفر."],
    tags: ["graphic design", "typography", "color"], rating: 4.7, count: 6830, students: 31500 },
  { slug: "photoshop-for-beginners", cat: "design", ins: "emily-carter", level: "beginner", price: 34.99, was: 59.99, yt: "IyR_uYsRdPs", min: 187, channel: "Envato",
    en: ["Photoshop for Beginners", "Edit, retouch and compose images with confidence."], ar: ["فوتوشوب للمبتدئين", "حرّر الصور وعدّلها وركّبها بثقة."],
    tags: ["photoshop", "editing", "adobe"], rating: 4.6, count: 5240, students: 24600 },
  { slug: "photoshop-arabic", cat: "design", ins: "emily-carter", level: "beginner", lang: "ar", price: 0, yt: "WlTsKiVwZAM", min: 249, channel: "Nour Design",
    en: ["Photoshop Complete Course (Arabic)", "A full Arabic-language Photoshop course from zero to confident."], ar: ["كورس فوتوشوب كامل بالعربي", "كورس فوتوشوب كامل باللغة العربية من الصفر حتى الاحتراف."],
    tags: ["photoshop", "arabic", "adobe"], rating: 4.8, count: 4120, students: 19800 },
  { slug: "cs50-introduction", cat: "computer-science", ins: "daniel-brooks", level: "beginner", price: 0, yt: "UuIEbpQms8o", min: 120, channel: "CS50",
    en: ["Introduction to Computer Science", "Harvard CS50's opening lecture: think like a computer scientist."], ar: ["مقدمة في علوم الحاسب", "المحاضرة الافتتاحية لـ CS50 من هارفارد: فكّر كعالم حاسب."],
    tags: ["cs50", "scratch", "fundamentals"], rating: 4.9, count: 15620, students: 72100, flag: "both" },
  { slug: "data-structures-algorithms", cat: "computer-science", ins: "daniel-brooks", level: "intermediate", price: 44.99, was: 79.99, yt: "8hly31xKli0", min: 322, channel: "freeCodeCamp.org",
    en: ["Data Structures & Algorithms", "Understand the structures and algorithms behind efficient software."], ar: ["هياكل البيانات والخوارزميات", "افهم الهياكل والخوارزميات وراء البرمجيات الفعّالة."],
    tags: ["algorithms", "data structures", "interviews"], rating: 4.7, count: 8450, students: 33700, flag: "bestseller" },
  { slug: "python-for-beginners", cat: "computer-science", ins: "daniel-brooks", level: "beginner", price: 29.99, was: 59.99, yt: "rfscVS0vtbw", min: 266, channel: "freeCodeCamp.org",
    en: ["Python for Beginners", "Learn Python from your first line of code to real programs."], ar: ["بايثون للمبتدئين", "تعلّم بايثون من أول سطر كود حتى كتابة برامج حقيقية."],
    tags: ["python", "programming"], rating: 4.8, count: 14200, students: 66300, flag: "both" },
  { slug: "data-analysis-python", cat: "data-science", ins: "sara-al-khatib", level: "intermediate", price: 49.99, was: 84.99, yt: "r-uOLxNrNk8", min: 262, channel: "freeCodeCamp.org",
    en: ["Data Analysis with Python", "Analyse and visualise data with NumPy, Pandas, Matplotlib and Seaborn."], ar: ["تحليل البيانات بلغة بايثون", "حلّل البيانات وصوّرها بـ NumPy وPandas وMatplotlib وSeaborn."],
    tags: ["python", "pandas", "numpy", "visualization"], rating: 4.8, count: 7930, students: 35200, flag: "featured" },
  { slug: "machine-learning-for-everybody", cat: "data-science", ins: "sara-al-khatib", level: "intermediate", price: 59.99, was: 99.99, yt: "i_LwzRVP7bg", min: 233, channel: "freeCodeCamp.org",
    en: ["Machine Learning for Everybody", "A friendly, practical introduction to machine learning."], ar: ["تعلّم الآلة للجميع", "مقدمة عملية وودودة إلى تعلّم الآلة."],
    tags: ["machine learning", "ai", "python"], rating: 4.7, count: 6720, students: 30400 },
  { slug: "sql-database-fundamentals", cat: "data-science", ins: "sara-al-khatib", level: "beginner", price: 0, yt: "HXV3zeQKqGY", min: 260, channel: "freeCodeCamp.org",
    en: ["SQL & Database Fundamentals", "Query, design and manage relational databases."], ar: ["أساسيات SQL وقواعد البيانات", "استعلم عن قواعد البيانات العلائقية وصمّمها وأدرها."],
    tags: ["sql", "database", "mysql"], rating: 4.8, count: 11050, students: 49600, flag: "bestseller" },
  { slug: "foundations-of-entrepreneurship", cat: "business", ins: "marcus-reed", level: "beginner", price: 39.99, was: 74.99, yt: "UEngvxZ11sw", min: 346, channel: "freeCodeCamp.org",
    en: ["Foundations of Entrepreneurship", "From idea to validation to launch: the entrepreneur's playbook."], ar: ["أسس ريادة الأعمال", "من الفكرة إلى التحقق ثم الإطلاق: دليل رائد الأعمال."],
    tags: ["startup", "entrepreneurship", "strategy"], rating: 4.6, count: 5380, students: 22900 },
  { slug: "project-management-essentials", cat: "business", ins: "rania-youssef", level: "beginner", price: 34.99, was: 64.99, yt: "SJcHiiNpUds", min: 141, channel: "David McLachlan",
    en: ["Project Management Essentials", "Plan, run and deliver projects from kickoff to close."], ar: ["أساسيات إدارة المشاريع", "خطّط للمشاريع ونفّذها وسلّمها من البداية حتى الإغلاق."],
    tags: ["project management", "agile", "planning"], rating: 4.7, count: 4960, students: 20800 },
  { slug: "finance-economics-crash-course", cat: "business", ins: "rania-youssef", level: "beginner", price: 24.99, was: 49.99, yt: "EJHPltmAULA", min: 98, channel: "freeCodeCamp.org",
    en: ["Finance & Economics Crash Course", "The finance and economics concepts every business person needs."], ar: ["دورة مكثفة في المالية والاقتصاد", "مفاهيم المالية والاقتصاد التي يحتاجها كل شخص في الأعمال."],
    tags: ["finance", "economics", "business"], rating: 4.6, count: 3870, students: 17400 },
  { slug: "digital-marketing-101", cat: "marketing", ins: "nadia-farouk", level: "beginner", price: 0, yt: "Ro9kzZWARZc", min: 21, channel: "Reliablesoft Academy",
    en: ["Digital Marketing 101", "A quick, practical tour of every digital marketing channel."], ar: ["التسويق الرقمي 101", "جولة سريعة وعملية على جميع قنوات التسويق الرقمي."],
    tags: ["digital marketing", "social media", "email"], rating: 4.5, count: 8260, students: 44100 },
  { slug: "seo-for-beginners", cat: "marketing", ins: "nadia-farouk", level: "beginner", price: 29.99, was: 54.99, yt: "xsVTqzratPs", min: 117, channel: "Ahrefs",
    en: ["SEO for Beginners", "Learn how to rank on Google with a clear, repeatable process."], ar: ["تحسين محركات البحث للمبتدئين", "تعلّم كيف تتصدر نتائج جوجل بعملية واضحة قابلة للتكرار."],
    tags: ["seo", "google", "keywords"], rating: 4.8, count: 9120, students: 38900, flag: "bestseller" },
  { slug: "seo-arabic", cat: "marketing", ins: "nadia-farouk", level: "beginner", lang: "ar", price: 0, yt: "9AcpLGRaya0", min: 178, channel: "Intalek Online",
    en: ["SEO Course (Arabic)", "A complete Arabic-language SEO course for beginners."], ar: ["كورس سيو بالعربي", "كورس شامل لتحسين محركات البحث باللغة العربية للمبتدئين."],
    tags: ["seo", "arabic", "search"], rating: 4.6, count: 3140, students: 15200 },
  { slug: "sales-skills-masterclass", cat: "marketing", ins: "hassan-ibrahim", level: "intermediate", price: 44.99, was: 79.99, yt: "U2w7SQ7NEUQ", min: 118, channel: "Shelby Sapp",
    en: ["Sales Skills Masterclass", "Discovery, objections and closing: how to sell almost anything."], ar: ["ماستر كلاس مهارات البيع", "اكتشاف الاحتياج والاعتراضات والإغلاق: كيف تبيع أي منتج تقريباً."],
    tags: ["sales", "negotiation", "closing"], rating: 4.6, count: 4410, students: 18900 },
  { slug: "public-speaking-confidence", cat: "personal-development", ins: "mona-salem", level: "beginner", price: 0, yt: "MXKkXXYUxBc", min: 149, channel: "David JP Phillips",
    en: ["Public Speaking with Confidence", "Speak clearly, calmly and persuasively in front of any audience."], ar: ["الخطابة والتحدث بثقة", "تحدّث بوضوح وهدوء وإقناع أمام أي جمهور."],
    tags: ["public speaking", "communication", "confidence"], rating: 4.8, count: 6210, students: 27600, flag: "featured" },
  { slug: "time-management-productivity", cat: "personal-development", ins: "mona-salem", level: "beginner", price: 19.99, was: 39.99, yt: "Yq3vog9H7uc", min: 170, channel: "Your Life Your Project",
    en: ["Time Management & Productivity", "Practical systems to plan your time and protect your focus."], ar: ["إدارة الوقت والإنتاجية", "أنظمة عملية لتخطيط وقتك وحماية تركيزك."],
    tags: ["productivity", "time management", "focus"], rating: 4.5, count: 4750, students: 21700 },
  { slug: "learn-how-to-learn", cat: "personal-development", ins: "mona-salem", level: "beginner", price: 24.99, was: 49.99, yt: "waGRF_ZApfI", min: 294, channel: "iCanStudy",
    en: ["Learn How to Learn", "Evidence-based methods to understand and remember more, faster."], ar: ["تعلّم كيف تتعلّم", "أساليب مبنية على الأدلة لتفهم وتتذكر أكثر وبشكل أسرع."],
    tags: ["learning", "study skills", "memory"], rating: 4.8, count: 7340, students: 33800, flag: "bestseller" },
  { slug: "drawing-for-beginners", cat: "art-culture", ins: "emily-carter", level: "beginner", price: 0, yt: "pVePCjlBHOY", min: 64, channel: "Artwod",
    en: ["Drawing for Beginners", "Start drawing from imagination with simple, guided exercises."], ar: ["الرسم للمبتدئين", "ابدأ الرسم من خيالك بتمارين بسيطة موجّهة."],
    tags: ["drawing", "sketching", "art"], rating: 4.9, count: 5560, students: 28300, flag: "featured" },
  { slug: "photography-fundamentals", cat: "art-culture", ins: "lucas-meyer", level: "beginner", price: 39.99, was: 69.99, yt: "yhAmMUi2NmM", min: 241, channel: "Parker Photographic",
    en: ["Photography Fundamentals", "Exposure, composition and light: take better photos today."], ar: ["أساسيات التصوير الفوتوغرافي", "التعريض والتكوين والإضاءة: التقط صوراً أفضل منذ اليوم."],
    tags: ["photography", "camera", "composition"], rating: 4.7, count: 6890, students: 30100 },
  { slug: "music-theory-complete", cat: "art-culture", ins: "lucas-meyer", level: "beginner", price: 29.99, was: 54.99, yt: "_VvKeiwddPI", min: 172, channel: "Woochia",
    en: ["Music Theory Complete", "Everything you need to read, write and understand music."], ar: ["نظرية الموسيقى الكاملة", "كل ما تحتاجه لقراءة الموسيقى وكتابتها وفهمها."],
    tags: ["music", "theory", "notation"], rating: 4.8, count: 4380, students: 19600 },
];

function buildSections(d: Def): Section[] {
  const total = d.min * 60;
  const seg = Math.floor(total / 9);
  return sectionTitles.map((title, s) => ({
    id: `${d.slug}-s${s + 1}`,
    title,
    lessons: [0, 1, 2].map((l) => {
      const n = s * 3 + l;
      return {
        id: `${d.slug}-s${s + 1}-l${l + 1}`,
        title: L(`Part ${n + 1}`, `الجزء ${n + 1}`),
        durationSec: seg,
        // Cut one long video into nine lessons by time range.
        video: { type: "youtube" as const, id: d.yt, start: n * seg, end: n === 8 ? undefined : (n + 1) * seg },
        preview: n === 0,
      };
    }),
  }));
}

export const courses: Course[] = defs.map((d, idx) => {
  const [titleEn, subEn] = d.en;
  const [titleAr, subAr] = d.ar;
  const month = String(1 + (idx % 9)).padStart(2, "0");
  return {
    id: `c-${d.slug}`,
    slug: d.slug,
    title: L(titleEn, titleAr),
    subtitle: L(subEn, subAr),
    description: L(
      `${subEn} This course walks you through the essentials step by step with clear explanations and practical examples, so you can go from the first lesson to confident, hands-on use.`,
      `${subAr} يأخذك هذا الكورس عبر الأساسيات خطوة بخطوة بشروحات واضحة وأمثلة عملية، لتنتقل من الدرس الأول إلى الاستخدام العملي بثقة.`,
    ),
    category: d.cat,
    instructorId: d.ins,
    level: d.level,
    language: d.lang ?? "en",
    price: d.price,
    originalPrice: d.was,
    rating: d.rating,
    ratingCount: d.count,
    students: d.students,
    durationSec: Math.floor(d.min * 60 / 9) * 9,
    updatedAt: `2026-${month}-15`,
    thumbnail: `https://img.youtube.com/vi/${d.yt}/hqdefault.jpg`,
    previewVideo: { type: "youtube", id: d.yt, start: 0, end: Math.min(180, Math.floor(d.min * 60 / 9)) },
    outcomes: outcomes[d.cat],
    requirements: requirementsByLevel[d.level],
    tags: d.tags,
    credit: { channel: d.channel },
    featured: d.flag === "featured" || d.flag === "both",
    bestseller: d.flag === "bestseller" || d.flag === "both",
    sections: buildSections(d),
    status: "published" as const,
  };
});
