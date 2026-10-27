import type { Category, Course, Instructor } from "@/lib/schemas";

/** Lowercase, strip Arabic diacritics and unify letter variants so "أحمد" matches "احمد". */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const tokens = (q: string) => normalize(q).split(" ").filter(Boolean);

/** Score a haystack against query tokens: every token must match; prefix matches rank higher. */
function scoreText(haystack: string, qTokens: string[]): number {
  if (qTokens.length === 0) return 0;
  let score = 0;
  for (const t of qTokens) {
    const idx = haystack.indexOf(t);
    if (idx === -1) return 0;
    score += idx === 0 || haystack[idx - 1] === " " ? 3 : 1;
  }
  return score;
}

export type SearchResults = {
  courses: Course[];
  categories: Category[];
  instructors: Instructor[];
};

type Corpus = { courses: Course[]; categories: Category[]; instructors: Instructor[] };

export function searchCorpus(query: string, corpus: Corpus, limit = 5): SearchResults {
  const q = tokens(query);
  if (q.length === 0) return { courses: [], categories: [], instructors: [] };

  const instructorName = new Map(corpus.instructors.map((i) => [i.id, normalize(`${i.name.en} ${i.name.ar}`)]));

  const courses = corpus.courses
    .map((c) => {
      const title = normalize(`${c.title.en} ${c.title.ar}`);
      const meta = normalize(`${c.tags.join(" ")} ${c.subtitle.en} ${c.subtitle.ar} ${instructorName.get(c.instructorId) ?? ""}`);
      const score = scoreText(title, q) * 3 + scoreText(meta, q);
      return { c, score: score + (score > 0 ? c.rating / 10 : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.c);

  const match = <T,>(items: T[], text: (t: T) => string) =>
    items.filter((i) => scoreText(normalize(text(i)), q) > 0).slice(0, 3);

  return {
    courses,
    categories: match(corpus.categories, (c) => `${c.name.en} ${c.name.ar}`),
    instructors: match(corpus.instructors, (i) => `${i.name.en} ${i.name.ar} ${i.headline.en}`),
  };
}

/** Split text into highlighted / plain parts for rendering matches. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const qTokens = [...new Set(query.trim().split(/\s+/).filter(Boolean))];
  if (qTokens.length === 0) return [{ text, match: false }];
  const escaped = qTokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  // With one capture group, split() alternates plain / match parts.
  return text
    .split(re)
    .map((part, i) => ({ text: part, match: i % 2 === 1 }))
    .filter((p) => p.text);
}
