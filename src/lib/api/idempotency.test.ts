import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { createKeyHolder, newKey, useIdempotencyKey } from "./use-idempotency-key";
import { http } from "./http/client";
import { ApiError } from "./errors";

describe("idempotency key holder", () => {
  it("is stable until reset, then new", () => {
    const h = createKeyHolder();
    const a = h.key();
    expect(h.key()).toBe(a);
    h.reset();
    expect(h.key()).not.toBe(a);
  });
  it("keys match the backend format (8-128 of [A-Za-z0-9_.:-])", () => {
    for (let i = 0; i < 20; i++) expect(newKey()).toMatch(/^[A-Za-z0-9_.:-]{8,128}$/);
  });
  it("the hook keeps the same key across re-renders", () => {
    const { result, rerender } = renderHook(() => useIdempotencyKey());
    const k = result.current.key();
    rerender();
    expect(result.current.key()).toBe(k);
    result.current.reset();
    expect(result.current.key()).not.toBe(k);
  });
});

const reply = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });
const keyOf = (f: ReturnType<typeof vi.fn>, i: number) => (f.mock.calls[i][1] as { headers: Record<string, string> }).headers["Idempotency-Key"];

describe("http retries (only with a key, always the same key)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("retries a 5xx and re-sends the identical key", async () => {
    const f = vi.fn().mockResolvedValueOnce(reply(500, { error: { code: "internal" } })).mockResolvedValueOnce(reply(201, { id: "o1" }));
    vi.stubGlobal("fetch", f);
    const p = http("POST", "/me/orders", { a: 1 }, { idempotencyKey: "key-12345678" });
    await vi.runAllTimersAsync();
    await expect(p).resolves.toEqual({ id: "o1" });
    expect(f).toHaveBeenCalledTimes(2);
    expect(keyOf(f, 0)).toBe("key-12345678");
    expect(keyOf(f, 1)).toBe("key-12345678");
  });
  it("a network error is retried too, then gives up after 3 tries", async () => {
    const f = vi.fn().mockRejectedValue(new TypeError("offline"));
    vi.stubGlobal("fetch", f);
    const p = http("POST", "/x", {}, { idempotencyKey: "key-12345678" }).catch((e) => e);
    await vi.runAllTimersAsync();
    expect(await p).toMatchObject({ code: "internal" });
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("409 requestInProgress waits and retries with the same key", async () => {
    const f = vi.fn().mockResolvedValueOnce(reply(409, { error: { code: "requestInProgress" } })).mockResolvedValueOnce(reply(200, { ok: true }));
    vi.stubGlobal("fetch", f);
    const p = http("POST", "/x", {}, { idempotencyKey: "key-12345678" });
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toEqual({ ok: true });
    expect(keyOf(f, 1)).toBe("key-12345678");
  });
  it("a definite answer (declined card) is not retried", async () => {
    const f = vi.fn().mockResolvedValue(reply(402, { error: { code: "cardDeclined" } }));
    vi.stubGlobal("fetch", f);
    await expect(http("POST", "/me/orders", {}, { idempotencyKey: "key-12345678" })).rejects.toBeInstanceOf(ApiError);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("without a key nothing is retried", async () => {
    const f = vi.fn().mockResolvedValue(reply(500, { error: { code: "internal" } }));
    vi.stubGlobal("fetch", f);
    await expect(http("POST", "/x", {})).rejects.toMatchObject({ code: "internal" });
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("keyFor (same body = same key)", () => {
  it("reuses the key for an identical request and renews it when the body changes or after reset", () => {
    const h = createKeyHolder();
    const a = h.keyFor('{"t":1}');
    expect(h.keyFor('{"t":1}')).toBe(a);
    const b = h.keyFor('{"t":2}');
    expect(b).not.toBe(a);
    h.reset();
    expect(h.keyFor('{"t":2}')).not.toBe(b);
  });
});
