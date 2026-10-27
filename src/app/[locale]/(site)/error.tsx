"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errorPage");
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="space-y-5">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-destructive/10 text-destructive"><TriangleAlert className="size-9" /></div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="mx-auto max-w-md text-muted-foreground">{t("body")}</p>
        <Button size="lg" className="h-11 rounded-full px-6" onClick={reset}>{t("retry")}</Button>
      </div>
    </div>
  );
}
