"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const plans = [
  { key: "free", monthly: 0, yearly: 0, popular: false },
  { key: "pro", monthly: 19, yearly: 15, popular: true },
  { key: "team", monthly: 49, yearly: 39, popular: false },
] as const;

export function Pricing() {
  const t = useTranslations("pricing");
  const locale = useLocale();
  const [yearly, setYearly] = useState(true);

  return (
    <div className="container-page space-y-10 py-12">
      <div className="flex items-center justify-center gap-3">
        <Label htmlFor="billing" className="text-base">{t("monthly")}</Label>
        <Switch id="billing" checked={yearly} onCheckedChange={setYearly} />
        <Label htmlFor="billing" className="text-base">{t("yearly")} <span className="ms-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold text-success-ink">{t("save")}</span></Label>
      </div>
      <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
        {plans.map((p) => {
          const price = yearly ? p.yearly : p.monthly;
          const features = t.raw(`plans.${p.key}.features`) as string[];
          return (
            <div key={p.key} className={cn("relative flex flex-col gap-6 rounded-3xl border bg-card p-7 shadow-card", p.popular && "border-primary ring-2 ring-primary/20 md:-my-3 md:py-10")}>
              {p.popular && <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground rtl:translate-x-1/2">{t("popular")}</span>}
              <div>
                <h2 className="text-xl font-bold">{t(`plans.${p.key}.name`)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t(`plans.${p.key}.description`)}</p>
              </div>
              <p className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-primary">{formatMoney(price, locale)}</span>
                {price > 0 && <span className="text-sm text-muted-foreground">{t("perMonth")}</span>}
              </p>
              <ul className="flex-1 space-y-3 text-sm">
                {features.map((f) => <li key={f} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-success-ink" />{f}</li>)}
              </ul>
              <Link href="/register" className={buttonVariants({ variant: p.popular ? "default" : "outline", size: "lg", className: "h-11 rounded-full" })}>{t(`plans.${p.key}.cta`)}</Link>
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm text-muted-foreground">{t("note")}</p>
    </div>
  );
}
