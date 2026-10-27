import { CourseSchema, type Course, type CourseStatus, type Level, type Lesson, type Localized, type QuizQuestion, type VideoSource } from "@/lib/schemas";

/** The course builder edits plain objects; these helpers convert to/from the stored Course and validate each step. */
export type L = Localized;
export type DraftSection = { id: string; title: L; lessons: Lesson[] };

export type Draft = {
  slug?: string;
  instructorId: string;
  title: L; subtitle: L; description: L;
  category: string; level: Level; language: "en" | "ar";
  price: number; originalPrice?: number;
  tags: string[];
  outcomes: L[]; requirements: L[];
  sections: DraftSection[];
  quiz: QuizQuestion[];
  status: CourseStatus;
  thumbnail?: string;
};

export const emptyL = (): L => ({ en: "", ar: "" });
let counter = 0;
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const emptyDraft = (instructorId: string, category = "development"): Draft => ({
  instructorId, title: emptyL(), subtitle: emptyL(), description: emptyL(), category, level: "beginner", language: "en",
  price: 0, tags: [], outcomes: [emptyL()], requirements: [],
  sections: [{ id: uid("sec"), title: emptyL(), lessons: [] }], quiz: [], status: "draft",
});

export function draftFromCourse(c: Course): Draft {
  return {
    slug: c.slug, instructorId: c.instructorId, title: { ...c.title }, subtitle: { ...c.subtitle }, description: { ...c.description },
    category: c.category, level: c.level, language: c.language, price: c.price, originalPrice: c.originalPrice,
    tags: [...c.tags], outcomes: c.outcomes.map((o) => ({ ...o })), requirements: c.requirements.map((r) => ({ ...r })),
    sections: c.sections.map((s) => ({ id: s.id, title: { ...s.title }, lessons: s.lessons.map((l) => ({ ...l })) })),
    quiz: (c.quiz ?? []).map((q) => ({ ...q, q: { ...q.q }, options: q.options.map((o) => ({ ...o })) })),
    status: c.status, thumbnail: c.thumbnail,
  };
}

const filled = (s: string) => s.trim().length > 0;
const either = (l: L) => filled(l.en) || filled(l.ar);

/** Bilingual fields may be filled in only one language; the other mirrors it so the UI never shows blanks. */
export const mirror = (l: L): L => {
  const en = l.en.trim(), ar = l.ar.trim();
  return { en: en || ar, ar: ar || en };
};

// ---------- videos ----------

export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export function validateVideoFile(file: { type: string; size: number }): null | "type" | "size" | "empty" {
  if (!(VIDEO_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size === 0) return "empty";
  if (file.size > MAX_VIDEO_BYTES) return "size";
  return null;
}

const parseTime = (t: string | null): number | undefined => {
  if (!t) return undefined;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  if (!m || (!m[1] && !m[2] && !m[3])) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
};

/** Accepts a watch/share/embed/shorts URL or a bare 11-character id. Returns the id and optional start time. */
export function parseYouTubeUrl(input: string): { id: string; start?: number } | null {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return { id: text };
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v");
    const m = /^\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(url.pathname);
    if (!id && m) id = m[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return { id, start: parseTime(url.searchParams.get("t") ?? url.searchParams.get("start")) };
}

export const youtubeThumb = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

const validVideo = (v: VideoSource) => (v.type === "youtube" ? /^[\w-]{11}$/.test(v.id) : v.assetId.length > 0);

// ---------- validation ----------

export type Step = "basics" | "curriculum" | "quiz" | "pricing";
export type Issue = { step: Step; key: string };

/**
 * `draft` level = the minimum needed to store the course safely (so a half-finished course can be saved);
 * `publish` level = everything a learner needs.
 */
export function validateDraft(d: Draft, level: "draft" | "publish"): Issue[] {
  const out: Issue[] = [];
  const add = (step: Step, key: string) => out.push({ step, key });
  const lessons = d.sections.flatMap((s) => s.lessons);

  if (!either(d.title)) add("basics", "title");
  if (!d.category) add("basics", "category");
  if (lessons.length === 0) add("curriculum", "noLessons");
  for (const l of lessons) {
    if (!either(l.title)) { add("curriculum", "lessonTitle"); break; }
  }
  for (const l of lessons) {
    if (!validVideo(l.video)) { add("curriculum", "lessonVideo"); break; }
  }
  for (const l of lessons) {
    if (!(l.durationSec > 0)) { add("curriculum", "lessonDuration"); break; }
  }
  for (const q of d.quiz) {
    const complete = either(q.q) && q.options.every(either) && q.answer >= 0 && q.answer <= 3;
    if (!complete) { add("quiz", "questionIncomplete"); break; }
  }
  if (d.price < 0 || Number.isNaN(d.price)) add("pricing", "price");
  if (d.originalPrice !== undefined && d.originalPrice < d.price) add("pricing", "originalPrice");

  if (level === "publish") {
    if (!(d.description.en.trim().length >= 20 || d.description.ar.trim().length >= 20)) add("basics", "description");
    if (!either(d.subtitle)) add("basics", "subtitle");
    if (!d.outcomes.some(either)) add("basics", "outcomes");
    if (d.sections.some((s) => s.lessons.length > 0 && !either(s.title))) add("curriculum", "sectionTitle");
  }
  return out;
}

// ---------- draft → stored course ----------

/** Builds the stored Course (validated by CourseSchema). Keeps stats from `existing` when editing. */
export function draftToCourse(d: Draft, opts: { slug: string; existing?: Course; creatorName: string; now?: Date }): Course {
  const now = opts.now ?? new Date();
  const sections = d.sections
    .filter((s) => s.lessons.length > 0)
    .map((s, i) => ({
      id: s.id, title: mirror(either(s.title) ? s.title : { en: `Section ${i + 1}`, ar: `القسم ${i + 1}` }),
      lessons: s.lessons.map((l) => ({ ...l, title: mirror(l.title), durationSec: Math.max(1, Math.round(l.durationSec)) })),
    }));
  const lessons = sections.flatMap((s) => s.lessons);
  // Learners always get one free preview.
  if (!lessons.some((l) => l.preview)) lessons[0].preview = true;

  const first = lessons[0];
  const thumbnail = d.thumbnail ?? (first.video.type === "youtube" ? youtubeThumb(first.video.id) : first.thumbnail ?? placeholderThumb(mirror(d.title).en));
  // The public preview is the first lesson, capped at three minutes.
  const preview: VideoSource = first.video.type === "youtube"
    ? { ...first.video, end: first.video.end ? Math.min(first.video.end, (first.video.start ?? 0) + 180) : (first.video.start ?? 0) + 180 }
    : first.video;

  const course = {
    id: opts.existing?.id ?? `c-${opts.slug}`,
    slug: opts.slug,
    title: mirror(d.title), subtitle: mirror(d.subtitle).en ? mirror(d.subtitle) : mirror(d.title),
    description: mirror(d.description).en ? mirror(d.description) : mirror(d.title),
    category: d.category, instructorId: d.instructorId, level: d.level, language: d.language,
    price: d.price, originalPrice: d.originalPrice && d.originalPrice > d.price ? d.originalPrice : undefined,
    rating: opts.existing?.rating ?? 0, ratingCount: opts.existing?.ratingCount ?? 0, students: opts.existing?.students ?? 0,
    durationSec: lessons.reduce((n, l) => n + l.durationSec, 0),
    updatedAt: now.toISOString().slice(0, 10),
    thumbnail, previewVideo: preview,
    outcomes: d.outcomes.filter(either).map(mirror).length ? d.outcomes.filter(either).map(mirror) : [{ en: "Learn the fundamentals", ar: "تعلّم الأساسيات" }],
    requirements: d.requirements.filter(either).map(mirror),
    tags: d.tags.map((t) => t.trim()).filter(Boolean),
    credit: { channel: opts.creatorName },
    featured: opts.existing?.featured ?? false, bestseller: opts.existing?.bestseller ?? false,
    sections, status: d.status,
    quiz: d.quiz.length ? d.quiz.map((q) => ({ id: q.id, q: mirror(q.q), options: q.options.map(mirror), answer: q.answer })) : undefined,
  };
  return CourseSchema.parse(course);
}

/** A neutral SVG poster for courses whose first lesson has no frame yet. */
export function placeholderThumb(title: string): string {
  const letter = (title.trim()[0] ?? "K").toUpperCase().replace(/[<>&"']/g, "K");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#164e88"/><text x="240" y="160" font-size="120" font-family="sans-serif" font-weight="700" fill="#e5f0f1" text-anchor="middle">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
