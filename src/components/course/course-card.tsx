import { Clock, Star, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Course } from "@/lib/schemas";
import { formatNumber, formatPrice, pick } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { totalMinutes } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Meta = { instructor?: string; category?: string };

/** `heading` should follow the page outline: h3 under a section title, h2 when the grid sits directly under the page h1. */
export function CourseCard({ course, meta, className, heading: Heading = "h3" }: { course: Course; meta?: Meta; className?: string; heading?: "h2" | "h3" }) {
  const t = useTranslations("course");
  const locale = useLocale();
  const price = formatPrice(course.price, locale);
  const was = course.originalPrice ? formatPrice(course.originalPrice, locale) : null;
  const hours = Math.max(1, Math.round(totalMinutes(course) / 60));

  return (
    <article className={cn("group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lg", className)}>
      <div className="relative aspect-video overflow-hidden bg-muted p-2 pb-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={course.thumbnail} alt="" loading="lazy" className="size-full rounded-2xl object-cover transition duration-500 group-hover:scale-[1.03]" />
        {course.bestseller && <Badge className="absolute start-4 top-4 bg-warning text-warning-foreground">{t("bestseller")}</Badge>}
        <WishlistButton slug={course.slug} className="absolute end-4 top-4" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        {meta?.category && <Badge variant="secondary" className="w-fit rounded-md bg-brand-soft text-primary">{meta.category}</Badge>}
        <Heading className="line-clamp-2 min-h-[3rem] text-base font-bold leading-snug">
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:rounded-3xl after:focus-visible:ring-3 after:focus-visible:ring-ring/50">
            {pick(course.title, locale)}
          </Link>
        </Heading>
        {meta?.instructor && <p className="text-sm text-muted-foreground">{meta.instructor}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {course.ratingCount > 0
            ? <span className="inline-flex items-center gap-1"><Star className="size-4 fill-warning text-warning" /><span className="font-semibold text-foreground">{formatNumber(course.rating, locale)}</span></span>
            : <span className="rounded-md bg-success/15 px-1.5 py-0.5 text-xs font-bold text-success-ink">{t("new")}</span>}
          <span className="inline-flex items-center gap-1"><Users className="size-4" />{formatNumber(course.students, locale, true)}</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-4" />{t("hoursShort", { count: hours })}</span>
        </div>
        <div className="flex items-baseline gap-2 border-t pt-3">
          <span className="text-lg font-extrabold text-primary">{price ?? t("free")}</span>
          {was && <span className="text-sm text-muted-foreground line-through">{was}</span>}
        </div>
      </div>
    </article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card p-2 pb-5" aria-hidden>
      <Skeleton className="aspect-video w-full rounded-2xl" />
      <div className="space-y-3 p-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}
