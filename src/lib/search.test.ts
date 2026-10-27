import { describe, expect, it } from "vitest";
import { categories, courses, instructors } from "@/lib/mock-data";
import { highlightParts, normalize, searchCorpus } from "./search";

const corpus = { courses, categories, instructors };

describe("normalize", () => {
  it("lowercases and trims", () => expect(normalize("  React  JS ")).toBe("react js"));
  it("unifies Arabic letter variants and strips diacritics", () => {
    expect(normalize("أحمد")).toBe(normalize("احمد"));
    expect(normalize("مَدرسة")).toBe(normalize("مدرسه"));
  });
});

describe("searchCorpus", () => {
  it("returns nothing for an empty query", () => {
    expect(searchCorpus("  ", corpus)).toEqual({ courses: [], categories: [], instructors: [] });
  });
  it("finds courses by title, tag and in Arabic", () => {
    expect(searchCorpus("react", corpus).courses[0].slug).toBe("react-from-scratch");
    expect(searchCorpus("figma", corpus).courses.map((c) => c.slug)).toContain("ui-ux-design-figma");
    expect(searchCorpus("بايثون", corpus).courses.map((c) => c.slug)).toContain("python-for-beginners");
  });
  it("requires every token to match", () => {
    expect(searchCorpus("react zzzz", corpus).courses).toHaveLength(0);
  });
  it("matches categories and instructors", () => {
    expect(searchCorpus("design", corpus).categories.map((c) => c.slug)).toContain("design");
    expect(searchCorpus("Omar", corpus).instructors[0].id).toBe("omar-haddad");
  });
  it("respects the limit", () => expect(searchCorpus("a", corpus, 2).courses.length).toBeLessThanOrEqual(2));
});

describe("highlightParts", () => {
  it("marks matched text", () => {
    expect(highlightParts("Learn React fast", "react")).toEqual([
      { text: "Learn ", match: false },
      { text: "React", match: true },
      { text: " fast", match: false },
    ]);
  });
  it("is safe with regex characters", () => {
    expect(() => highlightParts("C++ basics", "c++")).not.toThrow();
  });
  it("returns the text untouched when the query is empty", () => {
    expect(highlightParts("abc", "")).toEqual([{ text: "abc", match: false }]);
  });
});
