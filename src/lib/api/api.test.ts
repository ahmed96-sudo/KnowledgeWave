import { describe, expect, it } from "vitest";
import { api, ApiError } from "./index";
import { DEMO_PASSWORD } from "@/lib/mock-data";

describe("mock api", () => {
  it("logs in demo users and rejects bad credentials", async () => {
    const user = await api.login({ email: "ADMIN@knowledgewave.dev", password: DEMO_PASSWORD });
    expect(user.role).toBe("admin");
    await expect(api.login({ email: "admin@knowledgewave.dev", password: "nope1234" })).rejects.toMatchObject({ code: "invalidCredentials" });
  });
  it("refuses to register an existing email", async () => {
    await expect(api.register({ name: "X Y", email: "student@knowledgewave.dev", password: "password1", role: "student" })).rejects.toBeInstanceOf(ApiError);
  });
  it("creates a new user", async () => {
    const u = await api.register({ name: "New User", email: "New@Example.com", password: "password1", role: "instructor" });
    expect(u).toMatchObject({ email: "new@example.com", role: "instructor" });
  });
  it("gets courses and throws notFound for unknown slugs", async () => {
    expect((await api.getCourse("react-from-scratch")).slug).toBe("react-from-scratch");
    await expect(api.getCourse("nope")).rejects.toMatchObject({ code: "notFound" });
  });
  it("resolves a roadmap to its courses in order", async () => {
    const { roadmap, courses } = await api.getRoadmap("frontend-developer");
    expect(courses.map((c) => c.slug)).toEqual(roadmap.courses);
  });
  it("searches", async () => {
    expect((await api.search("react")).courses.length).toBeGreaterThan(0);
  });
});
