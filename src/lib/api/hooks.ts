"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "./index";
import type { CourseQuery } from "@/lib/catalog";
import type { RecommendInput } from "@/lib/catalog";

/** Thin TanStack Query wrappers. Swap `api` for fetch calls later and nothing here changes. */
export const useCourses = (query: CourseQuery) =>
  useQuery({ queryKey: ["courses", query], queryFn: () => api.listCourses(query), placeholderData: keepPreviousData });

export const useCourse = (slug: string) => useQuery({ queryKey: ["course", slug], queryFn: () => api.getCourse(slug) });

export const useRecommended = (input: RecommendInput) =>
  useQuery({ queryKey: ["recommended", input], queryFn: () => api.getRecommended(input) });

export const useRelated = (slug: string) => useQuery({ queryKey: ["related", slug], queryFn: () => api.getRelated(slug) });
export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: api.getCategories, staleTime: Infinity });
export const useInstructors = () => useQuery({ queryKey: ["instructors"], queryFn: api.getInstructors });
export const useInstructor = (id: string) => useQuery({ queryKey: ["instructor", id], queryFn: () => api.getInstructor(id) });
export const useReviews = (courseId: string | undefined) =>
  useQuery({ queryKey: ["reviews", courseId], queryFn: () => api.getReviews(courseId!), enabled: !!courseId });
export const useRoadmaps = () => useQuery({ queryKey: ["roadmaps"], queryFn: api.getRoadmaps });
export const useRoadmap = (slug: string) => useQuery({ queryKey: ["roadmap", slug], queryFn: () => api.getRoadmap(slug) });
export const useTestimonials = () => useQuery({ queryKey: ["testimonials"], queryFn: api.getTestimonials });
export const useSearch = (q: string) =>
  useQuery({ queryKey: ["search", q], queryFn: () => api.search(q), enabled: q.trim().length > 0, placeholderData: keepPreviousData });

export const useCoursesBySlugs = (slugs: string[]) =>
  useQuery({ queryKey: ["coursesBySlugs", slugs], queryFn: () => api.getCoursesBySlugs(slugs), enabled: slugs.length > 0, placeholderData: keepPreviousData });
