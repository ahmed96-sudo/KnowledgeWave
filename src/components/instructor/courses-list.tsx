"use client";

import { useState } from "react";
import { Archive, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Trash2, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { instructorApi } from "@/lib/api/instructor";
import { useCatalogAction, useMyCourses } from "@/lib/api/instructor-hooks";
import { formatNumber, formatPrice, pick } from "@/lib/format";
import type { Course, CourseStatus } from "@/lib/schemas";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

const statusStyle: Record<CourseStatus, string> = { published: "bg-success/15 text-success-ink", draft: "bg-warning/15 text-warning-ink", archived: "bg-muted text-muted-foreground" };

/** Course table shared by the instructor ("my courses") and the admin ("all courses") areas. */
export function CourseRows({ courses, editBase, extraActions }: { courses: Course[]; editBase: string; extraActions?: (c: Course) => React.ReactNode }) {
  const t = useTranslations("instructor.courses");
  const locale = useLocale();
  const setStatus = useCatalogAction(instructorApi.setStatus);
  const remove = useCatalogAction(instructorApi.deleteCourse);
  const [deleting, setDeleting] = useState<Course | null>(null);

  const change = async (c: Course, status: CourseStatus) => { await setStatus.run(c.slug, status); toast.success(t(`toast.${status}`)); };

  return (
    <>
      <ul className="space-y-3">
        {courses.map((c) => (
          <li key={c.slug} className="flex flex-col gap-4 rounded-3xl border bg-card p-4 shadow-card sm:flex-row sm:items-center" data-testid="course-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.thumbnail} alt="" className="aspect-video w-full rounded-2xl object-cover sm:w-44" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold leading-snug">{pick(c.title, locale)}</h2><Badge className={cn("rounded-md", statusStyle[c.status])}>{t(`status.${c.status}`)}</Badge>{c.featured && <Badge className="rounded-md bg-primary/10 text-primary">{t("featured")}</Badge>}</div>
              <p className="text-sm text-muted-foreground">{formatPrice(c.price, locale) ?? t("free")} · {t("students", { count: formatNumber(c.students, locale) })} · {c.ratingCount > 0 ? `★ ${formatNumber(c.rating, locale)}` : t("noRatings")}</p>
              <p className="text-xs text-muted-foreground">{t("lessons", { count: c.sections.reduce((n, s) => n + s.lessons.length, 0) })}</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`${editBase}/${c.slug}/edit`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 rounded-full px-4" })}><Pencil /> {t("edit")}</Link>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("more", { title: pick(c.title, locale) })} />}><MoreHorizontal /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {c.status === "published"
                    ? <DropdownMenuItem onClick={() => change(c, "draft")}><EyeOff /> {t("unpublish")}</DropdownMenuItem>
                    : <DropdownMenuItem onClick={() => change(c, "published")}><Eye /> {t("publish")}</DropdownMenuItem>}
                  {c.status !== "archived" && <DropdownMenuItem onClick={() => change(c, "archived")}><Archive /> {t("archive")}</DropdownMenuItem>}
                  {c.status === "published" && <DropdownMenuItem render={<Link href={`/courses/${c.slug}`} />}><ExternalLink /> {t("view")}</DropdownMenuItem>}
                  {extraActions?.(c)}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleting(c)}><Trash2 /> {t("delete")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("deleteTitle")}</DialogTitle><DialogDescription>{t("deleteBody", { title: deleting ? pick(deleting.title, locale) : "" })}</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDeleting(null)}>{t("cancel")}</Button>
            <Button variant="destructive" className="rounded-full" onClick={async () => { if (deleting) { await remove.run(deleting.slug); toast.success(t("toast.deleted")); setDeleting(null); } }}>{t("delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function InstructorCourses() {
  const t = useTranslations("instructor.courses");
  const { data } = useMyCourses();
  const [tab, setTab] = useState<"all" | CourseStatus>("all");
  const shown = data?.filter((c) => tab === "all" || c.status === tab) ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <Link href="/instructor/courses/new" className={buttonVariants({ className: "h-10 rounded-full px-5" })}><Plus /> {t("create")}</Link>
      </header>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="h-10 rounded-full p-1">{(["all", "published", "draft", "archived"] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-full px-4">{t(`tabs.${k}`)}</TabsTrigger>)}</TabsList>
      </Tabs>
      {!data && <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>}
      {data && shown.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/instructor/courses/new" className={buttonVariants({ className: "rounded-full" })}><Plus /> {t("create")}</Link>} />}
      {data && shown.length > 0 && <CourseRows courses={shown} editBase="/instructor/courses" />}
    </div>
  );
}
