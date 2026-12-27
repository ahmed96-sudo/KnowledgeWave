import { afterEach, describe, expect, it, vi } from "vitest";
import { httpInstructor } from "./instructor";
import { httpAdmin } from "./admin";
import { httpUploadVideo, UploadError } from "./upload";

vi.mock("@/lib/storage/video-meta", () => ({ readVideoMeta: async () => ({ durationSec: 9, thumbnail: undefined }) })); // jsdom cannot decode video

const res = (body?: unknown, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const stub = (...rs: Response[]) => { const f = vi.fn(); rs.forEach((r) => f.mockResolvedValueOnce(r)); vi.stubGlobal("fetch", f); return f; };
const call = (f: ReturnType<typeof vi.fn>, i = 0) => ({ method: (f.mock.calls[i][1] as RequestInit).method, url: f.mock.calls[i][0] as string, headers: (f.mock.calls[i][1] as { headers: Record<string, string> }).headers, body: (f.mock.calls[i][1] as RequestInit).body as string | undefined });
afterEach(() => vi.unstubAllGlobals());

describe("instructor requests", () => {
  const draft = { title: { en: "T", ar: "T" } } as never;
  it("new course = POST with the idempotency key; existing = PUT without", async () => {
    const f = stub(res({ slug: "t" }, 201), res({ slug: "t" }));
    await httpInstructor.saveCourse(draft, { creatorName: "x", idempotencyKey: "key-12345678" });
    await httpInstructor.saveCourse(draft, { slug: "t", creatorName: "x" });
    expect([call(f, 0).method, call(f, 0).url, call(f, 0).headers["Idempotency-Key"]]).toEqual(["POST", "/api/instructor/courses", "key-12345678"]);
    expect([call(f, 1).method, call(f, 1).url, call(f, 1).headers["Idempotency-Key"]]).toEqual(["PUT", "/api/instructor/courses/t", undefined]);
  });
  it("status, delete, questions use their routes", async () => {
    const f = stub(res({}), res(undefined, 204), res(undefined, 204), res(undefined, 204));
    await httpInstructor.setStatus("t", "published");
    await httpInstructor.deleteCourse("t");
    await httpInstructor.answer("th1", "ignored", "instructor", "hi");
    await httpInstructor.setResolved("th1", true);
    expect(f.mock.calls.map((c, i) => `${call(f, i).method} ${c[0]}`)).toEqual([
      "PATCH /api/instructor/courses/t/status", "DELETE /api/instructor/courses/t", "POST /api/instructor/questions/th1/replies", "PATCH /api/instructor/questions/th1",
    ]);
  });
  it("chart dates become Date objects (dashboard, analytics, admin overview)", async () => {
    const pt = { day: "2026-12-01", date: "2026-12-01T00:00:00.000Z", enrollments: 1, revenue: 2 };
    stub(res({ series: [pt], totals: {} }), res({ series: [pt], completion: [] }), res({ series: [pt] }));
    expect((await httpInstructor.dashboard()).series[0].date).toBeInstanceOf(Date);
    expect((await httpInstructor.analytics("t")).series[0].date).toBeInstanceOf(Date);
    expect((await httpAdmin.overview()).series[0].date).toBeInstanceOf(Date);
  });
});

describe("admin requests", () => {
  it("verbs follow the boolean: ban/unban, delete/restore, hide/restore", async () => {
    const f = stub(...Array.from({ length: 6 }, () => res(undefined, 204)));
    await httpAdmin.setBanned("u1", true); await httpAdmin.setBanned("u1", false);
    await httpAdmin.setDeleted("u1", true); await httpAdmin.setDeleted("u1", false);
    await httpAdmin.setReviewHidden("r1", true); await httpAdmin.setReviewHidden("r1", false);
    expect(f.mock.calls.map((c, i) => `${call(f, i).method} ${c[0]}`)).toEqual([
      "POST /api/admin/users/u1/ban", "POST /api/admin/users/u1/unban", "DELETE /api/admin/users/u1", "POST /api/admin/users/u1/restore",
      "POST /api/admin/reviews/r1/hide", "POST /api/admin/reviews/r1/restore",
    ]);
  });
  it("refund carries the user id and the key; revert sends force", async () => {
    const f = stub(res(undefined, 204), res({ id: "a2" }));
    await httpAdmin.refundOrder("u1", "o1", { idempotencyKey: "key-12345678" });
    await httpAdmin.revert("a1", true);
    expect(call(f, 0).headers["Idempotency-Key"]).toBe("key-12345678");
    expect(JSON.parse(call(f, 0).body!)).toEqual({ userId: "u1" });
    expect([call(f, 1).url, call(f, 1).body]).toEqual(["/api/admin/audit/a1/revert", '{"force":true}']);
  });
  it("categories and coupons: POST when new, PUT when editing", async () => {
    const f = stub(res(undefined, 204), res(undefined, 204), res(undefined, 204), res(undefined, 204));
    await httpAdmin.saveCategory({ slug: "c" } as never, true); await httpAdmin.saveCategory({ slug: "c" } as never, false);
    await httpAdmin.saveCoupon({ code: "A1", percent: 5, active: true } as never, true); await httpAdmin.saveCoupon({ code: "A1", percent: 5, active: true } as never, false);
    expect(f.mock.calls.map((c, i) => `${call(f, i).method} ${c[0]}`)).toEqual(["POST /api/admin/categories", "PUT /api/admin/categories/c", "POST /api/admin/coupons", "PUT /api/admin/coupons/A1"]);
  });
});

class FakeXhr {
  static last: FakeXhr; static status = 204; static body = "";
  upload: { onprogress?: (e: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
  headers: Record<string, string> = {}; method = ""; url = ""; withCredentials = false; status = 0; responseText = "";
  onload?: () => void; onerror?: () => void; onabort?: () => void;
  constructor() { FakeXhr.last = this; }
  open(m: string, u: string) { this.method = m; this.url = u; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send() { this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 }); this.status = FakeXhr.status; this.responseText = FakeXhr.body; this.onload?.(); }
}

describe("video upload (3 steps)", () => {
  const file = new File([new Uint8Array(10)], "a.mp4", { type: "video/mp4" });
  it("asks for a slot, PUTs with the CSRF header and progress, then completes", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    FakeXhr.status = 204;
    const f = stub(res({ assetId: "as1", uploadUrl: "/api/uploads/videos/as1/content", method: "PUT", headers: { "Content-Type": "video/mp4" } }, 201), res({ assetId: "as1", mimeType: "video/mp4", durationSec: 9 }));
    const progress: number[] = [];
    const out = await httpUploadVideo(file, (p) => progress.push(p));
    expect(JSON.parse(call(f, 0).body!)).toEqual({ fileName: "a.mp4", mimeType: "video/mp4", sizeBytes: 10 });
    expect(FakeXhr.last).toMatchObject({ method: "PUT", url: "/api/uploads/videos/as1/content", withCredentials: true });
    expect(FakeXhr.last.headers).toMatchObject({ "Content-Type": "video/mp4", "X-Requested-With": "fetch" });
    expect(call(f, 1).url).toBe("/api/uploads/videos/as1/complete");
    expect(progress).toContain(50); expect(progress.at(-1)).toBe(100);
    expect(out).toMatchObject({ assetId: "as1", mimeType: "video/mp4", durationSec: 9 });
  });
  it("the server's type/empty/size answers become UploadError reasons", async () => {
    stub(res({ error: { code: "validation", details: [{ message: "size" }] } }, 422));
    await expect(httpUploadVideo(file, () => {})).rejects.toMatchObject({ reason: "size" });
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    FakeXhr.status = 500; FakeXhr.body = "";
    stub(res({ assetId: "as2", uploadUrl: "/u", method: "PUT", headers: {} }, 201));
    await expect(httpUploadVideo(file, () => {})).rejects.toBeInstanceOf(UploadError);
  });

  it("cancelling aborts the PUT and reports 'cancelled' (not a failure)", async () => {
    class HangingXhr extends FakeXhr { send() { /* never finishes */ } abort() { this.onabort?.(); } }
    vi.stubGlobal("XMLHttpRequest", HangingXhr);
    stub(res({ assetId: "as3", uploadUrl: "/u", method: "PUT", headers: {} }, 201));
    const controller = new AbortController();
    const upload = httpUploadVideo(file, () => {}, controller.signal);
    await vi.waitFor(() => expect(HangingXhr.last).toBeDefined());
    await new Promise((r) => setTimeout(r, 0));
    controller.abort();
    await expect(upload).rejects.toMatchObject({ reason: "cancelled" });
  });
});
