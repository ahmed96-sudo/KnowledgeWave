import { describe, expect, it } from "vitest";
import { mockApi } from "../mock";
import { mockStudentApi } from "../mock/student";
import { httpApi } from "./index";
import { httpStudent } from "./student";

// Guards the fallback: any function missing from http would silently run the MOCK in http mode.
describe("http covers the mock", () => {
  it("api: every function except the pure/mock-only ones", () => {
    const missing = Object.keys(mockApi).filter((k) => typeof (mockApi as Record<string, unknown>)[k] === "function" && !(k in httpApi));
    expect(missing).toEqual([]);
  });
  it("studentApi: every function except resetDemo (demo-only)", () => {
    const missing = Object.keys(mockStudentApi).filter((k) => k !== "resetDemo" && !(k in httpStudent));
    expect(missing).toEqual([]);
  });
});
