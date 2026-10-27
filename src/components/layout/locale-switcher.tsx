"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

/** Switch EN/AR keeping the current page and query string. */
export function LocaleSwitcher({ showLabel = false }: { showLabel?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const next = locale === "en" ? "ar" : "en";

  const switchTo = () => {
    const qs = window.location.search;
    router.replace(`${pathname}${qs}`, { locale: next });
  };

  return (
    <Button variant="ghost" size={showLabel ? "default" : "icon"} onClick={switchTo} aria-label={t("switchLanguage")} lang={next}>
      <Languages className="size-[1.15rem]" />
      {showLabel && <span>{next === "ar" ? "العربية" : "English"}</span>}
    </Button>
  );
}
