"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTestimonials } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/shared/section-heading";
import { cn } from "@/lib/utils";

export function Testimonials() {
  const t = useTranslations("home.testimonials");
  const locale = useLocale();
  const { data } = useTestimonials();
  const [i, setI] = useState(0);
  const cur = data?.[i];
  const step = (d: 1 | -1) => data && setI((x) => (x + d + data.length) % data.length);
  if (data?.length === 0) return null; // testimonials have no admin screen: they start empty

  return (
    <section className="container-page space-y-10">
      <SectionHeading title={t("title")} description={t("description")} />
      <div className="mx-auto grid max-w-4xl items-center gap-8 rounded-[2rem] border bg-card p-6 shadow-card sm:p-10 md:grid-cols-[1fr_auto]">
        {!cur ? <Skeleton className="h-40 w-full" /> : (
          <div className="space-y-6 text-center md:text-start" aria-live="polite">
            <Quote className="mx-auto size-8 rtl-flip text-primary/40 md:mx-0" />
            <blockquote className="text-pretty text-lg font-medium italic leading-relaxed sm:text-xl">“{pick(cur.quote, locale)}”</blockquote>
            <div>
              <p className="font-bold">{pick(cur.name, locale)}</p>
              <p className="text-sm text-muted-foreground">{pick(cur.role, locale)}</p>
            </div>
            <div className="flex items-center justify-center gap-4 md:justify-start">
              <Button variant="outline" size="icon-lg" className="rounded-full" onClick={() => step(-1)} aria-label={t("previous")}><ArrowLeft className="rtl-flip" /></Button>
              <Button variant="outline" size="icon-lg" className="rounded-full" onClick={() => step(1)} aria-label={t("next")}><ArrowRight className="rtl-flip" /></Button>
              <div className="flex gap-1.5" aria-hidden>
                {data?.map((d, k) => <span key={d.id} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-1.5 bg-border")} />)}
              </div>
            </div>
          </div>
        )}
        <div className="mx-auto grid size-40 place-items-center rounded-[2rem] bg-gradient-to-br from-primary to-primary/60 text-5xl font-extrabold text-primary-foreground md:size-52" aria-hidden>
          {cur ? pick(cur.name, "en").split(" ").map((p) => p[0]).join("") : ""}
        </div>
      </div>
    </section>
  );
}
