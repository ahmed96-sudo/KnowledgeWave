"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { BarChart3 } from "lucide-react";
import { weekActivity } from "@/lib/learning/gamification";
import type { UserData } from "@/lib/schemas";
import { dayKey } from "@/lib/learning/dates";

/** Last seven days of learning minutes. The chart itself stays LTR; labels are localised. */
export function ActivityChart({ activity }: { activity: UserData["activity"] }) {
  const t = useTranslations("dashboard.activity");
  const locale = useLocale();
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { weekday: "short" });
  const today = dayKey(new Date());
  const data = weekActivity({ activity }, new Date()).map((d) => ({ ...d, label: fmt.format(d.date), isToday: d.day === today }));
  const total = data.reduce((n, d) => n + d.minutes, 0);

  return (
    <div className="flex h-full flex-col rounded-3xl border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold"><BarChart3 className="size-4 text-primary" /> {t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("total", { minutes: total })}</p>
      </div>
      <div className="mt-4 h-48 w-full" dir="ltr" role="img" aria-label={t("aria", { minutes: total })}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={44} allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
              formatter={(v) => [t("minutes", { minutes: Number(v) }), ""]} labelStyle={{ fontWeight: 600 }} separator="" />
            <Bar dataKey="minutes" radius={[8, 8, 0, 0]} fill="var(--primary)" fillOpacity={0.85} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
