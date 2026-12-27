"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { errorText } from "./errors";
import { instructorApi } from "./instructor";
import { useSession } from "@/stores/session";

const useUserId = () => useSession((s) => s.user?.id);

export const useMyCourses = () => { const id = useUserId(); return useQuery({ queryKey: ["instructor", "courses", id], queryFn: instructorApi.myCourses, enabled: !!id }); };
export const useInstructorDashboard = () => { const id = useUserId(); return useQuery({ queryKey: ["instructor", "dashboard", id], queryFn: instructorApi.dashboard, enabled: !!id }); };
export const useInstructorStudents = () => { const id = useUserId(); return useQuery({ queryKey: ["instructor", "students", id], queryFn: instructorApi.students, enabled: !!id }); };
export const useInstructorQuestions = () => { const id = useUserId(); return useQuery({ queryKey: ["instructor", "questions", id], queryFn: instructorApi.questions, enabled: !!id }); };
export const useCourseAnalytics = (slug: string | undefined) => useQuery({ queryKey: ["instructor", "analytics", slug], queryFn: () => instructorApi.analytics(slug!), enabled: !!slug });
export const useCourseForEdit = (slug: string | undefined) => useQuery({ queryKey: ["instructor", "edit", slug], queryFn: () => instructorApi.getForEdit(slug!), enabled: !!slug, retry: false });

/**
 * Wraps a catalog-changing API call and refreshes every cached query afterwards (the data set is small).
 * A failure shows an error toast (forbidden, emailTaken, rate limit, network...) unless the caller shows its own: `{ handled: true }`.
 * The error is still thrown, so `await run(); toast.success()` never reports success after a failure.
 */
export function useCatalogAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>, opts: { handled?: boolean } = {}) {
  const qc = useQueryClient();
  const e = useTranslations("errors");
  const m = useMutation({
    mutationFn: (args: A) => fn(...args),
    onSuccess: () => qc.invalidateQueries(),
    onError: (err) => { if (!opts.handled) toast.error(errorText(e, err)); },
  });
  return { run: (...args: A) => m.mutateAsync(args), isPending: m.isPending };
}
