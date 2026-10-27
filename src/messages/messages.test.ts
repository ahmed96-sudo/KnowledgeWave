import { describe, expect, it } from "vitest";
import en from "./en.json";
import ar from "./ar.json";
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";

const keys = (o: unknown, prefix = ""): string[] =>
  Array.isArray(o)
    ? [prefix]
    : typeof o === "object" && o
      ? Object.entries(o).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      : [prefix];

describe("translations", () => {
  it("English and Arabic have identical keys", () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
  it("has no empty strings", () => {
    const empty = (o: unknown): boolean => (typeof o === "string" ? o.trim() === "" : typeof o === "object" && o ? Object.values(o).some(empty) : false);
    expect(empty(en)).toBe(false);
    expect(empty(ar)).toBe(false);
  });
  it("array messages have the same length in both languages", () => {
    expect(ar.faq.items).toHaveLength(en.faq.items.length);
    (["free", "pro", "team"] as const).forEach((p) => expect(ar.pricing.plans[p].features).toHaveLength(en.pricing.plans[p].features.length));
  });
  it("keeps ICU placeholders in sync", () => {
    // Collect every argument name used by a message, including inside plural branches and rich tags.
    const args = (s: string): string[] => {
      const out: string[] = [];
      const visit = (nodes: MessageFormatElement[]) =>
        nodes.forEach((n) => {
          if (n.type !== TYPE.literal && n.type !== TYPE.pound) out.push(n.value);
          if (n.type === TYPE.plural || n.type === TYPE.select) Object.values(n.options).forEach((o) => visit(o.value));
          if (n.type === TYPE.tag) visit(n.children);
        });
      visit(parse(s));
      return [...new Set(out)].sort();
    };
    const walk = (a: unknown, b: unknown, path: string) => {
      if (typeof a === "string" && typeof b === "string") expect(args(b), path).toEqual(args(a));
      else if (a && typeof a === "object" && b && typeof b === "object")
        Object.keys(a).forEach((k) => walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`));
    };
    walk(en, ar, "");
  });
});
