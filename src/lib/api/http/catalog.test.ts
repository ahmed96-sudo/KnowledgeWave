import { afterEach, describe, expect, it, vi } from "vitest";
import { httpCatalog, qs } from "./catalog";
import { httpStudent } from "./student";

const ok = (body?: unknown, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const stub = (...rs: Response[]) => {
  const f = vi.fn();
  rs.forEach((r) => f.mockResolvedValueOnce(r));
  vi.stubGlobal("fetch", f);
  return f;
};
const call = (f: ReturnType<typeof vi.fn>, i = 0) => ({ url: f.mock.calls[i][0] as string, init: f.mock.calls[i][1] as RequestInit & { headers: Record<string, string> } });
afterEach(() => vi.unstubAllGlobals());

describe("query strings", () => {
  it("joins arrays with commas and drops empty values", () => {
    expect(qs({ category: ["a", "b"], q: "", page: 2, level: undefined })).toBe("?category=a%2Cb&page=2");
    expect(qs({})).toBe("");
  });
  it("listCourses and search build the URL", async () => {
    const f = stub(ok({ items: [] }), ok({}));
    await httpCatalog.listCourses({ q: "react", level: ["beginner"], price: "free", sort: "rating", page: 2 });
    await httpCatalog.search("ai", 3);
    expect(call(f, 0).url).toBe("/api/courses?q=react&level=beginner&price=free&sort=rating&page=2");
    expect(call(f, 1).url).toBe("/api/search?q=ai&limit=3");
  });
  it("by-slugs skips the request when empty; reviews use the slug", async () => {
    const f = stub(ok([]), ok([]));
    await expect(httpCatalog.getCoursesBySlugs([])).resolves.toEqual([]);
    expect(f).not.toHaveBeenCalled();
    await httpCatalog.getCoursesBySlugs(["a", "b"]);
    await httpCatalog.getReviews("my-course");
    expect(call(f, 0).url).toBe("/api/courses/by-slugs?slugs=a%2Cb");
    expect(call(f, 1).url).toBe("/api/courses/my-course/reviews");
  });
});

describe("learner requests", () => {
  it("wishlist: PUT when not saved, DELETE when saved (no lookup request)", async () => {
    const f = stub(ok(undefined, 204), ok(undefined, 204));
    await httpStudent.toggleWishlist("u", "c1", false);
    await httpStudent.toggleWishlist("u", "c1", true);
    expect(f).toHaveBeenCalledTimes(2);
    expect([call(f, 0).init.method, call(f, 1).init.method]).toEqual(["PUT", "DELETE"]);
    expect(call(f, 0).url).toBe("/api/me/wishlist/c1");
  });
  it("savePosition sends the learner's local day", async () => {
    const f = stub(ok(undefined, 204));
    await httpStudent.savePosition("u", "c1", "l1", 12, 10);
    const body = JSON.parse(call(f).init.body as string);
    expect(body).toMatchObject({ courseSlug: "c1", lessonId: "l1", positionSec: 12, watchedSec: 10 });
    expect(body.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(call(f).init.method).toBe("PUT");
  });
  it("enroll, complete, notes, Q&A use the right routes and ignore client-side identity", async () => {
    const f = stub(ok({ xpGained: 5, newBadges: [] }), ok({ xpGained: 10, newBadges: [], certificateId: "cert1", courseCompleted: "c1" }), ok(undefined, 204), ok(undefined, 204), ok({}, 201), ok({}, 201));
    await httpStudent.enroll("u", ["a"]);
    const res = await httpStudent.completeLesson("u", "c1", "l1");
    await httpStudent.addNote("u", { courseSlug: "c1", lessonId: "l1", atSec: 3, text: "hi" });
    await httpStudent.markNotificationsRead("u");
    await httpStudent.askQuestion("c1", "l1", "Me", "why?");
    await httpStudent.replyToQuestion("t1", "Me", "student", "because");
    expect(res).toMatchObject({ certificateId: "cert1", courseCompleted: "c1" });
    expect(f.mock.calls.map((c) => [(c[1] as RequestInit).method, c[0]])).toEqual([
      ["POST", "/api/me/enrollments"], ["POST", "/api/me/lessons/l1/complete"], ["POST", "/api/me/notes"],
      ["POST", "/api/me/notifications/read"], ["POST", "/api/courses/c1/lessons/l1/qa"], ["POST", "/api/qa/t1/replies"],
    ]);
    expect(JSON.parse(call(f, 4).init.body as string)).toEqual({ text: "why?" });
  });
});
