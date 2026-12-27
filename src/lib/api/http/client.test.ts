import { afterEach, describe, expect, it, vi } from "vitest";
import { http, onAuthLost, onStillProcessing } from "./client";
import { httpApi } from "./index";
import { ApiError } from "../errors";

const reply = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const mockFetch = (...rs: Response[]) => {
  const f = vi.fn();
  rs.forEach((r) => f.mockResolvedValueOnce(r));
  vi.stubGlobal("fetch", f);
  return f;
};
afterEach(() => { vi.unstubAllGlobals(); onAuthLost(null); });

describe("http client", () => {
  it("GET: /api base, cookies, no CSRF header", async () => {
    const f = mockFetch(reply(200, { ok: 1 }));
    await expect(http("GET", "/x")).resolves.toEqual({ ok: 1 });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("/api/x");
    expect(init.credentials).toBe("include");
    expect(init.headers["X-Requested-With"]).toBeUndefined();
  });
  it("non-GET: sends X-Requested-With, JSON body and the idempotency key", async () => {
    const f = mockFetch(reply(204));
    await expect(http("POST", "/y", { a: 1 }, { idempotencyKey: "k-123456789" })).resolves.toBeUndefined();
    const init = f.mock.calls[0][1];
    expect(init.headers).toMatchObject({ "X-Requested-With": "fetch", "Content-Type": "application/json", "Idempotency-Key": "k-123456789" });
    expect(init.body).toBe('{"a":1}');
  });
  it("maps the error body to ApiError with code, details and request id", async () => {
    mockFetch(reply(422, { error: { code: "validation", message: "bad", details: [{ step: "basics", key: "title" }] } }, { "X-Request-Id": "rid-1" }));
    const err = await http("PUT", "/z", {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: "validation", status: 422, requestId: "rid-1", details: [{ step: "basics", key: "title" }] });
  });
  it("unknown code falls back by status; network failure is internal", async () => {
    mockFetch(reply(500, "oops" as unknown), reply(418, { error: { code: "weird" } }));
    await expect(http("GET", "/a")).rejects.toMatchObject({ code: "internal" });
    await expect(http("GET", "/b")).rejects.toMatchObject({ code: "invalid" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(http("GET", "/c")).rejects.toMatchObject({ code: "internal" });
  });
  it("banned/gone/unauthenticated outside /auth trigger the global handler", async () => {
    const spy = vi.fn();
    onAuthLost(spy);
    mockFetch(reply(403, { error: { code: "banned" } }), reply(401, { error: { code: "invalidCredentials" } }), reply(401, { error: { code: "gone" } }));
    await http("GET", "/me/learning").catch(() => {});
    await http("POST", "/auth/login", {}).catch(() => {});
    await http("GET", "/auth/me").catch(() => {});
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("banned");
  });
});

describe("httpApi auth", () => {
  it("checkSession maps /auth/me", async () => {
    const user = { id: "1", name: "A", email: "a@b.c", role: "admin" };
    mockFetch(reply(200, { status: "ok", user, realUser: null }), reply(403, { error: { code: "banned" } }), reply(401, { error: { code: "unauthenticated" } }));
    await expect(httpApi.checkSession("1")).resolves.toEqual({ status: "ok", user, realUser: null });
    await expect(httpApi.checkSession("1")).resolves.toEqual({ status: "banned" });
    await expect(httpApi.checkSession("1")).resolves.toEqual({ status: "expired" });
  });
  it("change/reset/forgot password request shapes", async () => {
    const f = mockFetch(reply(204), reply(204), reply(204));
    await httpApi.changePassword("ignored", "old", "newpassword");
    await httpApi.resetPassword("tok", "newpassword");
    await httpApi.forgotPassword("a@b.c");
    expect(f.mock.calls.map((c) => [c[0], c[1].body])).toEqual([
      ["/api/auth/change-password", '{"current":"old","next":"newpassword"}'],
      ["/api/auth/reset-password", '{"token":"tok","next":"newpassword"}'],
      ["/api/auth/forgot-password", '{"email":"a@b.c"}'],
    ]);
  });
});

describe("still processing notice", () => {
  it("tells the app while a 409 requestInProgress is being waited out, and when it is over", async () => {
    vi.useFakeTimers();
    const events: boolean[] = [];
    onStillProcessing((on) => events.push(on));
    const f = vi.fn().mockResolvedValueOnce(reply(409, { error: { code: "requestInProgress" } })).mockResolvedValueOnce(reply(200, { ok: true }));
    vi.stubGlobal("fetch", f);
    const p = http("POST", "/x", {}, { idempotencyKey: "key-12345678" });
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toEqual({ ok: true });
    expect(events).toEqual([true, false]);
    onStillProcessing(null);
    vi.useRealTimers(); vi.unstubAllGlobals();
  });
});
