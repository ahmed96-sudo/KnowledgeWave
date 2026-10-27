"use client";

import { useLocale } from "next-intl";
import type { Course } from "@/lib/schemas";
import { useCategories, useInstructors } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { CourseCard, CourseCardSkeleton } from "./course-card";
import { cn } from "@/lib/utils";

/** Grid of course cards; resolves instructor and category names once for the whole list. */
export function CourseGrid({ courses, loading, skeletons = 3, className }: { courses?: Course[]; loading?: boolean; skeletons?: number; className?: string }) {
  const locale = useLocale();
  const { data: instructors } = useInstructors();
  const { data: categories } = useCategories();
  const grid = cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className);

  if (loading || !courses) {
    return <div className={grid}>{Array.from({ length: skeletons }, (_, i) => <CourseCardSkeleton key={i} />)}</div>;
  }
  return (
    <div className={grid}>
      {courses.map((c) => {
        const ins = instructors?.find((i) => i.id === c.instructorId);
        const cat = categories?.find((x) => x.slug === c.category);
        return <CourseCard key={c.id} course={c} meta={{ instructor: ins && pick(ins.name, locale), category: cat && pick(cat.name, locale) }} />;
      })}
    </div>
  );
}
