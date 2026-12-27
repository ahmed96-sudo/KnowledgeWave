import { describe, expect, it } from "vitest";
import { ApiError, errorKey, errorRef, errorText, packError, unpackError } from "./errors";

const t = (key: string, values?: Record<string, string | number>) => (key === "reference" ? `Reference: ${values?.id}` : `[${key}]`);

describe("error messages", () => {
  it("a server error carries the request id into the message so support can find the log line", () => {
    const err = new ApiError("internal", { status: 500, requestId: "req-42" });
    expect(errorRef(err)).toBe("req-42");
    expect(packError(err)).toBe("generic#req-42");
    expect(errorText(t, err)).toBe("[generic] Reference: req-42");
  });
  it("other errors, and server errors without an id (network), have no reference", () => {
    expect(errorText(t, new ApiError("tooManyRequests", { status: 429, requestId: "x" }))).toBe("[tooManyRequests]");
    expect(errorText(t, new ApiError("internal", { message: "Network error" }))).toBe("[generic]");
    expect(errorText(t, new Error("boom"))).toBe("[generic]");
    expect(errorRef(new ApiError("notFound", { requestId: "x" }))).toBeNull();
  });
  it("round-trips through a react-hook-form root error string", () => {
    expect(unpackError(t, "cardDeclined")).toBe("[cardDeclined]");
    expect(unpackError(t, packError(new ApiError("internal", { requestId: "abc" })))).toBe("[generic] Reference: abc");
    expect(errorKey(new ApiError("gone"))).toBe("accountGone");
  });
});
