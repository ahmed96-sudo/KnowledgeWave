import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";

/**
 * Static safety net: every literal `t("some.key")` must exist in the English messages.
 * Finds `const t = useTranslations("ns")` / `await getTranslations("ns")` and checks calls on that variable.
 * Dynamic keys (template strings) are skipped.
 */
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|ts)$/.test(f) && !/\.test\./.test(f) ? [p] : [];
  });

const has = (path: string): boolean => {
  let node: unknown = en;
  for (const part of path.split(".")) {
    if (node && typeof node === "object" && part in (node as object)) node = (node as Record<string, unknown>)[part];
    else return false;
  }
  return true;
};

describe("translation keys used in source", () => {
  it("all exist in en.json", () => {
    const missing: string[] = [];
    for (const file of walk("src")) {
      const src = readFileSync(file, "utf8");
      const decls = [...src.matchAll(/const (\w+) = (?:await )?(?:useTranslations|getTranslations)\(\s*(?:\{[^}]*namespace:\s*)?"([^"]+)"/g)];
      decls.forEach((d, i) => {
        const [, name, ns] = d;
        // A declaration applies until the next declaration of the same variable name (components in one file reuse `t`).
        const next = decls.slice(i + 1).find((x) => x[1] === name);
        const scope = src.slice(d.index, next?.index ?? src.length);
        for (const m of scope.matchAll(new RegExp(`\\b${name}(?:\\.rich|\\.raw)?\\(\\s*"([^"]+)"`, "g"))) {
          if (!has(`${ns}.${m[1]}`)) missing.push(`${file}: ${ns}.${m[1]}`);
        }
      });
      // `(await getTranslations({ locale, namespace: "x" }))("key")`
      for (const m of src.matchAll(/getTranslations\(\{[^}]*namespace:\s*"([^"]+)"[^}]*\}\)\)\("([^"]+)"\)/g)) {
        if (!has(`${m[1]}.${m[2]}`)) missing.push(`${file}: ${m[1]}.${m[2]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
