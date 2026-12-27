import { courses, instructors, roadmaps } from "@/lib/mock-data";
import type { Course, Instructor, Roadmap } from "@/lib/schemas";

/**
 * Server-side reads for page metadata and static params (no cookies, so only public data).
 * mock mode: the bundled mock data. http mode: the backend, revalidated every minute; failure → undefined (no metadata, page still renders).
 */
const isHttp = process.env.NEXT_PUBLIC_API_MODE === "http";

async function get<T>(path: string): Promise<T | undefined> {
  try {
    const res = await fetch(`${process.env.API_ORIGIN ?? "http://localhost:4000"}/api${path}`, { next: { revalidate: 60 } });
    return res.ok ? ((await res.json()) as T) : undefined;
  } catch {
    return undefined;
  }
}

/** In http mode nothing is pre-rendered: new courses must work without a rebuild, so pages render on demand. */
export const staticParamsEnabled = !isHttp;
export const mockCourseSlugs = () => courses.map((c) => c.slug);
export const mockInstructorIds = () => instructors.map((i) => i.id);
export const mockRoadmapSlugs = () => roadmaps.map((r) => r.slug);

export const metaCourse = async (slug: string): Promise<Course | undefined> =>
  isHttp ? get<Course>(`/courses/${encodeURIComponent(slug)}`) : courses.find((c) => c.slug === slug);
export const metaInstructor = async (id: string): Promise<Instructor | undefined> =>
  isHttp ? (await get<{ instructor: Instructor }>(`/instructors/${encodeURIComponent(id)}`))?.instructor : instructors.find((i) => i.id === id);
export const metaRoadmap = async (slug: string): Promise<Roadmap | undefined> =>
  isHttp ? (await get<{ roadmap: Roadmap }>(`/roadmaps/${encodeURIComponent(slug)}`))?.roadmap : roadmaps.find((r) => r.slug === slug);
