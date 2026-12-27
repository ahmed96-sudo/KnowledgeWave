"use client";

import { useEffect, useState } from "react";
import { Award, Check, Clock, Globe, Infinity as InfinityIcon, Lock, PlayCircle, ShoppingCart, Smartphone, Star, Users, Video } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { useCategories, useCourse, useInstructors, useRelated, useReviews } from "@/lib/api/hooks";
import type { Course, Lesson } from "@/lib/schemas";
import { formatDate, formatNumber, formatPrice, pick } from "@/lib/format";
import { lessonCount, totalMinutes } from "@/lib/catalog";
import { useCart } from "@/stores/cart";
import { useUserData } from "@/lib/api/student-hooks";
import { isEnrolled } from "@/lib/learning/progress";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { usePrefs } from "@/stores/prefs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoSourceView } from "@/components/player/video-source-view";
import { CourseGrid } from "./course-grid";
import { RatingStars } from "./rating-stars";
import { EmptyState } from "@/components/shared/empty-state";

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

function EnrollCard({ course, className }: { course: Course; className?: string }) {
  const t = useTranslations("course");
  const locale = useLocale();
  const { slugs, add } = useCart();
  const { data: userData } = useUserData();
  const enrolled = !!userData && isEnrolled(userData, course.slug);
  const inCart = slugs.includes(course.slug);
  const price = formatPrice(course.price, locale);
  const was = course.originalPrice ? formatPrice(course.originalPrice, locale) : null;
  const off = course.originalPrice ? Math.round((1 - course.price / course.originalPrice) * 100) : 0;
  const hours = Math.max(1, Math.round(totalMinutes(course) / 60));

  const onAdd = () => {
    if (inCart) return;
    add(course.slug);
    toast.success(t("addedToCart"), { description: pick(course.title, locale) });
  };

  return (
    <div className={className}>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-extrabold text-primary">{price ?? t("free")}</span>
        {was && <span className="text-muted-foreground line-through">{was}</span>}
        {off > 0 && <Badge className="bg-success/15 text-success-ink">{t("off", { percent: formatNumber(off, locale) })}</Badge>}
      </div>
      <div className="mt-4 flex items-center gap-2">
        {enrolled ? (
          <Link href={`/learn/${course.slug}`} className={buttonVariants({ size: "lg", className: "h-12 flex-1 rounded-full text-base" })}><PlayCircle /> {t("continueLearning")}</Link>
        ) : (
          <Button size="lg" className="h-12 flex-1 rounded-full text-base" onClick={onAdd} disabled={inCart}>
            {inCart ? <><Check /> {t("inCart")}</> : <><ShoppingCart /> {price ? t("addToCart") : t("enrollFree")}</>}
          </Button>
        )}
        <WishlistButton slug={course.slug} className="size-12 border bg-card" />
      </div>
      <ul className="mt-5 space-y-2.5 text-sm text-muted-foreground">
        <li className="flex items-center gap-2.5"><Video className="size-4 text-primary" /> {t("includes.hours", { count: hours })}</li>
        <li className="flex items-center gap-2.5"><InfinityIcon className="size-4 text-primary" /> {t("includes.lifetime")}</li>
        <li className="flex items-center gap-2.5"><Smartphone className="size-4 text-primary" /> {t("includes.devices")}</li>
        <li className="flex items-center gap-2.5"><Award className="size-4 text-primary" /> {t("includes.certificate")}</li>
      </ul>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="container-page min-h-dvh space-y-6 py-12" aria-busy>
      <Skeleton className="h-5 w-64" />
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-6 w-1/2" />
      <div className="grid gap-8 pt-6 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    </div>
  );
}

export function CourseDetail({ slug }: { slug: string }) {
  const t = useTranslations("course");
  const locale = useLocale();
  const { data: course, isPending, isError } = useCourse(slug);
  const { data: instructors } = useInstructors();
  const { data: categories } = useCategories();
  const { data: reviews } = useReviews(course?.slug);
  const { data: related } = useRelated(slug);
  const { data: me } = useUserData();
  const myReview = me?.reviews[slug];
  const viewCategory = usePrefs((s) => s.viewCategory);
  const [preview, setPreview] = useState<Lesson | null>(null);

  useEffect(() => {
    if (course) viewCategory(course.category);
  }, [course, viewCategory]);

  if (isPending) return <DetailSkeleton />;
  if (isError || !course) return <div className="container-page py-20"><EmptyState title={t("notFound")} action={<Link href="/courses" className="font-semibold text-primary hover:underline">{t("backToCourses")}</Link>} /></div>;

  const instructor = instructors?.find((i) => i.id === course.instructorId);
  const category = categories?.find((c) => c.slug === course.category);
  const title = pick(course.title, locale);
  const lessons = lessonCount(course);
  const hours = Math.max(1, Math.round(totalMinutes(course) / 60));
  const video = preview?.video ?? course.previewVideo;

  return (
    <>
      <div className="border-b bg-gradient-to-b from-brand-soft/60 to-transparent">
        <div className="container-page space-y-5 py-10 sm:py-14">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink render={<Link href="/courses" />}>{t("breadcrumb")}</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator className="rtl-flip" />
              {category && <><BreadcrumbItem><BreadcrumbLink render={<Link href={`/courses?category=${category.slug}`} />}>{pick(category.name, locale)}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator className="rtl-flip" /></>}
              <BreadcrumbItem><BreadcrumbPage className="line-clamp-1">{title}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="max-w-4xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
          <p className="max-w-3xl text-pretty text-muted-foreground sm:text-lg">{pick(course.subtitle, locale)}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {course.bestseller && <Badge className="bg-warning text-warning-foreground">{t("bestseller")}</Badge>}
            {course.ratingCount > 0
              ? <span className="inline-flex items-center gap-1.5"><span className="font-bold">{formatNumber(course.rating, locale)}</span><RatingStars value={course.rating} /><span className="text-muted-foreground">({formatNumber(course.ratingCount, locale)})</span></span>
              : <Badge className="bg-success/15 text-success-ink">{t("new")}</Badge>}
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Users className="size-4" />{t("students", { count: formatNumber(course.students, locale) })}</span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Globe className="size-4" />{t(`languages.${course.language}`)}</span>
            <span className="text-muted-foreground">{t("updated", { date: formatDate(course.updatedAt, locale) })}</span>
          </div>
          {instructor && (
            <p className="text-sm text-muted-foreground">{t("by")} <Link href={`/instructors/${instructor.id}`} className="font-semibold text-primary hover:underline">{pick(instructor.name, locale)}</Link></p>
          )}
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 pb-28 lg:grid-cols-[1fr_22rem] lg:pb-10">
        <div className="min-w-0 space-y-12">
          <div className="space-y-3">
            <VideoSourceView key={JSON.stringify(video)} source={video} title={preview ? `${title} – ${pick(preview.title, locale)}` : title} />
            <p className="text-xs text-muted-foreground">
              {preview ? t("previewing", { lesson: pick(preview.title, locale) }) : t("previewHint")} · {t("credit", { channel: course.credit.channel })}
            </p>
          </div>

          <section aria-labelledby="learn" className="space-y-4 rounded-3xl border bg-card p-6 shadow-card">
            <h2 id="learn" className="text-xl font-bold">{t("whatYoullLearn")}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {course.outcomes.map((o) => (
                <li key={o.en} className="flex gap-2.5 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-success-ink" />{pick(o, locale)}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="curriculum" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="curriculum" className="text-xl font-bold">{t("curriculum")}</h2>
              <p className="text-sm text-muted-foreground">{t("curriculumMeta", { sections: course.sections.length, lessons, hours })}</p>
            </div>
            <Accordion defaultValue={[course.sections[0].id]} multiple className="overflow-hidden rounded-3xl border bg-card px-5 shadow-card">
              {course.sections.map((s) => (
                <AccordionItem key={s.id} value={s.id}>
                  <AccordionTrigger className="py-4 text-base font-semibold">
                    <span>{pick(s.title, locale)} <span className="ms-2 text-sm font-normal text-muted-foreground">· {t("lessonsCount", { count: s.lessons.length })}</span></span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-1 pb-3">
                      {s.lessons.map((l) => (
                        <li key={l.id} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm">
                          {l.preview ? <PlayCircle className="size-4 shrink-0 text-primary" /> : <Lock className="size-4 shrink-0 text-muted-foreground" />}
                          <span className="flex-1">{pick(l.title, locale)}</span>
                          {l.preview && (
                            <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => { setPreview(l); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{t("preview")}</button>
                          )}
                          <span className="tabular-nums text-muted-foreground">{clock(l.durationSec)}</span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <section aria-labelledby="req" className="space-y-3">
            <h2 id="req" className="text-xl font-bold">{t("requirements")}</h2>
            <ul className="list-disc space-y-1.5 ps-5 text-muted-foreground marker:text-primary">{course.requirements.map((r) => <li key={r.en}>{pick(r, locale)}</li>)}</ul>
          </section>

          <section aria-labelledby="desc" className="space-y-3">
            <h2 id="desc" className="text-xl font-bold">{t("description")}</h2>
            <p className="text-pretty leading-relaxed text-muted-foreground">{pick(course.description, locale)}</p>
          </section>

          {instructor && (
            <section aria-labelledby="inst" className="space-y-4">
              <h2 id="inst" className="text-xl font-bold">{t("instructor")}</h2>
              <div className="flex flex-col gap-5 rounded-3xl border bg-card p-6 shadow-card sm:flex-row">
                <span className="grid size-20 shrink-0 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground" aria-hidden>{pick(instructor.name, "en").split(" ").map((p) => p[0]).join("")}</span>
                <div className="space-y-2">
                  <Link href={`/instructors/${instructor.id}`} className="text-lg font-bold hover:text-primary">{pick(instructor.name, locale)}</Link>
                  <p className="text-sm font-medium text-primary">{pick(instructor.headline, locale)}</p>
                  <p className="flex flex-wrap gap-x-5 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Star className="size-4 fill-warning text-warning" />{formatNumber(instructor.rating, locale)}</span>
                    <span className="inline-flex items-center gap-1"><Users className="size-4" />{t("students", { count: formatNumber(instructor.students, locale) })}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="size-4" />{t("coursesCount", { count: instructor.courses })}</span>
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{pick(instructor.bio, locale)}</p>
                </div>
              </div>
            </section>
          )}

          <section aria-labelledby="reviews" className="space-y-4">
            <h2 id="reviews" className="text-xl font-bold">{t("reviews")}</h2>
            <div className="flex items-center gap-5 rounded-3xl border bg-card p-6 shadow-card">
              <div className="text-center">
                <p className="text-5xl font-extrabold text-primary">{formatNumber(course.rating, locale)}</p>
                <RatingStars value={course.rating} />
              </div>
              <p className="text-sm text-muted-foreground">{t("basedOn", { count: formatNumber(course.ratingCount, locale) })}</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {!reviews && [0, 1].map((i) => <li key={i} aria-hidden><Skeleton className="h-32 rounded-2xl" /></li>)}
              {myReview && (
                <li className="space-y-2 rounded-2xl border border-primary/30 bg-brand-soft/60 p-5">
                  <div className="flex items-center justify-between"><span className="font-semibold">{t("yourReview")}</span><span className="text-xs text-muted-foreground">{formatDate(myReview.date, locale)}</span></div>
                  <RatingStars value={myReview.rating} className="size-3.5" />
                  {myReview.comment && <p className="text-sm text-muted-foreground">{myReview.comment}</p>}
                </li>
              )}
              {reviews?.map((r) => (
                <li key={r.id} className="space-y-2 rounded-2xl border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{pick(r.author, locale)}</span>
                    <span className="text-xs text-muted-foreground">{formatDate(r.date, locale)}</span>
                  </div>
                  <RatingStars value={r.rating} className="size-3.5" />
                  <p className="text-sm text-muted-foreground">{pick(r.comment, locale)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="hidden lg:block">
          <EnrollCard course={course} className="sticky top-24 rounded-3xl border bg-card p-6 shadow-card" />
        </aside>
      </div>

      {related?.length !== 0 && (
        <section className="container-page space-y-6 pb-8">
          <h2 className="text-2xl font-bold">{t("related")}</h2>
          <CourseGrid courses={related} loading={!related} />
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-3 backdrop-blur lg:hidden">
        <EnrollCard course={course} className="mx-auto max-w-md [&>ul]:hidden [&>div]:justify-center [&>button]:mt-2" />
      </div>
    </>
  );
}
