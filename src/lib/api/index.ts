import { categories, courses, instructors, reviews, roadmaps, testimonials, demoUsers, DEMO_PASSWORD } from "@/lib/mock-data";
import { queryCourses, recommendCourses, type CourseQuery, type RecommendInput } from "@/lib/catalog";
import { searchCorpus } from "@/lib/search";
import type { LoginInput, RegisterInput, User } from "@/lib/schemas";
import { wait } from "./delay";

/**
 * Mock API. Every function is async and returns plain typed data, so replacing the body
 * with `fetch("/api/...")` against Express leaves the UI untouched.
 */
export class ApiError extends Error {
  constructor(public code: "invalidCredentials" | "emailTaken" | "notFound") {
    super(code);
  }
}

export const api = {
  async listCourses(query: CourseQuery = {}) {
    await wait();
    return queryCourses(courses, query);
  },
  async getCourse(slug: string) {
    await wait();
    const course = courses.find((c) => c.slug === slug);
    if (!course) throw new ApiError("notFound");
    return course;
  },
  async getCoursesBySlugs(slugs: string[]) {
    await wait();
    return slugs.map((s) => courses.find((c) => c.slug === s)).filter((c) => c !== undefined);
  },
  async getRecommended(input: RecommendInput = {}) {
    await wait();
    return recommendCourses(courses, input);
  },
  async getRelated(slug: string, limit = 3) {
    await wait();
    const base = courses.find((c) => c.slug === slug);
    if (!base) return [];
    return courses.filter((c) => c.category === base.category && c.slug !== slug).slice(0, limit);
  },
  async getCategories() {
    await wait(120);
    return categories;
  },
  async getInstructors() {
    await wait();
    return instructors;
  },
  async getInstructor(id: string) {
    await wait();
    const instructor = instructors.find((i) => i.id === id);
    if (!instructor) throw new ApiError("notFound");
    return { instructor, courses: courses.filter((c) => c.instructorId === id) };
  },
  async getReviews(courseId: string) {
    await wait();
    return reviews.filter((r) => r.courseId === courseId);
  },
  async getRoadmaps() {
    await wait();
    return roadmaps;
  },
  async getRoadmap(slug: string) {
    await wait();
    const roadmap = roadmaps.find((r) => r.slug === slug);
    if (!roadmap) throw new ApiError("notFound");
    return { roadmap, courses: roadmap.courses.map((s) => courses.find((c) => c.slug === s)).filter((c) => c !== undefined) };
  },
  async getTestimonials() {
    await wait(100);
    return testimonials;
  },
  /** Live search: small delay, no throw. */
  async search(query: string, limit = 5) {
    await wait(120);
    return searchCorpus(query, { courses, categories, instructors }, limit);
  },

  async login({ email, password }: LoginInput): Promise<User> {
    await wait();
    const user = demoUsers.find((u) => u.email === email.toLowerCase());
    if (!user || password !== DEMO_PASSWORD) throw new ApiError("invalidCredentials");
    return user;
  },
  async register({ name, email, role }: RegisterInput): Promise<User> {
    await wait();
    if (demoUsers.some((u) => u.email === email.toLowerCase())) throw new ApiError("emailTaken");
    return { id: `u-${Date.now()}`, name, email: email.toLowerCase(), role };
  },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- mock: Express will send the email
  async forgotPassword(email: string) {
    await wait();
  },
};
