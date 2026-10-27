"use client";

import { Award, Printer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCoursesBySlugs, useCourse, useInstructors } from "@/lib/api/hooks";
import { useUserData } from "@/lib/api/student-hooks";
import { formatDate, pick } from "@/lib/format";
import { totalMinutes } from "@/lib/catalog";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { LogoMark } from "@/components/layout/logo";
import { Skeleton } from "@/components/ui/skeleton";

export function CertificatesList() {
  const t = useTranslations("certificates");
  const locale = useLocale();
  const { data } = useUserData();
  const slugs = data?.certificates.map((c) => c.courseSlug) ?? [];
  const { data: courses } = useCoursesBySlugs(slugs);
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      {!data && <Skeleton className="h-40 rounded-3xl" />}
      {data && slugs.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/my-courses" className={buttonVariants({ className: "rounded-full" })}>{t("continue")}</Link>} />}
      <ul className="grid gap-4 sm:grid-cols-2">
        {data?.certificates.map((cert) => {
          const c = courses?.find((x) => x.slug === cert.courseSlug);
          return (
            <li key={cert.id}>
              <Link href={`/certificates/${cert.id}`} className="flex h-full items-center gap-4 rounded-3xl border bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Award className="size-7" /></span>
                <span className="min-w-0"><span className="block truncate font-bold">{c ? pick(c.title, locale) : "…"}</span><span className="text-sm text-muted-foreground">{formatDate(cert.issuedAt, locale)}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Printable certificate. Printing hides the site chrome (print:hidden on header/footer/sidebar). */
export function CertificateView({ id }: { id: string }) {
  const t = useTranslations("certificates");
  const locale = useLocale();
  const { data, user } = useUserData();
  const cert = data?.certificates.find((c) => c.id === id);
  const { data: course } = useCourse(cert?.courseSlug ?? "");
  const { data: instructors } = useInstructors();

  if (!data || (cert && !course)) return <Skeleton className="h-[28rem] rounded-3xl" />;
  if (!cert || !course || !user) return <EmptyState title={t("notFound")} action={<Link href="/certificates" className="font-semibold text-primary hover:underline">{t("back")}</Link>} />;
  const instructor = instructors?.find((i) => i.id === course.instructorId);

  return (
    <div className="space-y-5">
      <div className="flex justify-end gap-2 print:hidden">
        <Button className="rounded-full" onClick={() => window.print()}><Printer /> {t("print")}</Button>
      </div>
      <div className="mx-auto max-w-3xl rounded-[2rem] border-2 border-primary/30 bg-card p-3 shadow-card print:shadow-none">
        <div className="rounded-[1.5rem] border border-primary/20 px-6 py-10 text-center sm:px-14 sm:py-14">
          <LogoMark className="mx-auto h-12 text-primary" />
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-primary">{t("kicker")}</p>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("heading")}</h1>
          <p className="mt-8 text-muted-foreground">{t("presentedTo")}</p>
          <p className="mt-2 border-b pb-3 text-3xl font-bold text-primary sm:text-4xl">{user.name}</p>
          <p className="mt-6 text-muted-foreground">{t("forCompleting")}</p>
          <p className="mt-2 text-2xl font-bold">{pick(course.title, locale)}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("hours", { count: Math.max(1, Math.round(totalMinutes(course) / 60)) })}</p>
          <div className="mt-12 grid grid-cols-2 gap-6 text-sm">
            <div><p className="border-t pt-2 font-semibold">{formatDate(cert.issuedAt, locale)}</p><p className="text-muted-foreground">{t("date")}</p></div>
            <div><p className="border-t pt-2 font-semibold">{instructor ? pick(instructor.name, locale) : "KnowledgeWave"}</p><p className="text-muted-foreground">{t("instructor")}</p></div>
          </div>
          <p className="mt-10 text-xs text-muted-foreground" dir="ltr">{t("id")}: {cert.id}</p>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground print:hidden">{t("demoNote")}</p>
    </div>
  );
}
