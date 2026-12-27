"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCategories, useCourses, useInstructors } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { CourseCard, CourseCardSkeleton } from "@/components/course/course-card";
import { SectionHeading } from "@/components/shared/section-heading";

// One card per view on phones, two on tablets, three on desktop; the gap is subtracted from the width.
const slide = "w-full shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";

/** Contained scroll-snap carousel. Arrows follow the reading direction and disable at the ends. */
export function PopularCourses() {
  const t = useTranslations("home.popular");
  const locale = useLocale();
  const rtl = locale === "ar";
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const { data } = useCourses({ sort: "popular", pageSize: 8 });
  const { data: instructors } = useInstructors();
  const { data: categories } = useCategories();

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // scrollLeft is 0 at the start in both directions (negative going forward in RTL), so use its magnitude.
    const pos = Math.abs(el.scrollLeft);
    setEdge({ start: pos < 4, end: pos + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, data]);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth, behavior: "smooth" });
  };

  if (data?.items.length === 0) return null; // nothing to show on a fresh server

  return (
    <section className="container-page space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading align="start" title={t("title")} description={t("description")} className="mx-0" />
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
          <Link href="/courses" className={buttonVariants({ variant: "secondary", className: "h-10 rounded-full px-5 font-semibold" })}>
            {t("viewAll")} <ArrowRight className="size-4 rtl-flip" />
          </Link>
          <div className="flex gap-2">
            <Button variant="outline" size="icon-lg" className="rounded-full" onClick={() => scroll(-1)} disabled={edge.start} aria-label={t("previous")}><ArrowLeft className="rtl-flip" /></Button>
            <Button variant="outline" size="icon-lg" className="rounded-full" onClick={() => scroll(1)} disabled={edge.end} aria-label={t("next")}><ArrowRight className="rtl-flip" /></Button>
          </div>
        </div>
      </div>

      {/* Vertical padding + negative margin leave room for card shadows and hover lift without clipping. */}
      <div
        ref={ref}
        onScroll={measure}
        tabIndex={0}
        role="region"
        aria-label={t("title")}
        className="-my-6 flex snap-x snap-mandatory gap-6 overflow-x-auto py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {!data && Array.from({ length: 3 }, (_, i) => <div key={i} className={slide}><CourseCardSkeleton /></div>)}
        {data?.items.map((c) => {
          const ins = instructors?.find((x) => x.id === c.instructorId);
          const cat = categories?.find((x) => x.slug === c.category);
          return (
            <div key={c.id} className={slide}>
              <CourseCard course={c} meta={{ instructor: ins && pick(ins.name, locale), category: cat && pick(cat.name, locale) }} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
