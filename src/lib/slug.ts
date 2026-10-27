/** URL-safe ASCII slug. Non-Latin text (e.g. Arabic) yields an empty string, so callers add a fallback. */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** A slug that is not in `taken`, appending -2, -3… when needed. */
export function uniqueSlug(base: string, taken: Iterable<string>, fallback = "item"): string {
  const used = new Set(taken);
  const root = slugify(base) || fallback;
  if (!used.has(root)) return root;
  let n = 2;
  while (used.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}
