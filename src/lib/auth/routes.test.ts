import { describe, expect, it } from "vitest";
import { resolveAuthRedirect, stripLocale } from "./routes";

describe("stripLocale", () => {
  it("removes a leading locale", () => {
    expect(stripLocale("/ar/courses")).toBe("/courses");
    expect(stripLocale("/en")).toBe("/");
    expect(stripLocale("/courses")).toBe("/courses");
  });
});

describe("resolveAuthRedirect", () => {
  it("lets everyone browse public pages", () => {
    ["/en", "/en/courses", "/ar/courses/react-from-scratch", "/en/pricing", "/en/cart"].forEach((p) => expect(resolveAuthRedirect(p, null)).toBeNull());
  });
  it("sends logged-out users to login and keeps the destination", () => {
    expect(resolveAuthRedirect("/en/dashboard", null)).toBe("/login?next=%2Fdashboard");
    expect(resolveAuthRedirect("/ar/admin/users", null)).toBe("/login?next=%2Fadmin%2Fusers");
  });
  it("redirects logged-in users away from auth pages", () => {
    expect(resolveAuthRedirect("/en/login", "student")).toBe("/dashboard");
    expect(resolveAuthRedirect("/en/register", "admin")).toBe("/dashboard");
  });
  it("enforces roles for admin and instructor areas", () => {
    expect(resolveAuthRedirect("/en/admin", "student")).toBe("/");
    expect(resolveAuthRedirect("/en/admin", "instructor")).toBe("/");
    expect(resolveAuthRedirect("/en/admin/users", "admin")).toBeNull();
    expect(resolveAuthRedirect("/en/instructor/courses", "student")).toBe("/");
    expect(resolveAuthRedirect("/en/instructor/courses", "instructor")).toBeNull();
    expect(resolveAuthRedirect("/en/instructor/courses", "admin")).toBeNull();
  });
  it("does not treat lookalike paths as protected", () => {
    expect(resolveAuthRedirect("/en/administrators", null)).toBeNull();
  });
});
