import type { Metadata } from "next";
import { Compass, Globe2, HeartHandshake, Sparkles } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/shared/page-header";
import { Cta } from "@/components/home/cta";
import { Stats } from "@/components/home/stats";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "about" }))("title") };
}

const values = [
  { icon: Sparkles, key: "quality" },
  { icon: Globe2, key: "access" },
  { icon: HeartHandshake, key: "community" },
  { icon: Compass, key: "clarity" },
] as const;

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="space-y-20 py-14">
        <section className="container-page mx-auto max-w-3xl space-y-4 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">{t("missionTitle")}</h2>
          <p className="text-pretty text-lg text-muted-foreground">{t("mission")}</p>
        </section>
        <Stats />
        <section className="container-page grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, key }) => (
            <div key={key} className="space-y-3 rounded-3xl border bg-card p-6 shadow-card">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-primary"><Icon className="size-5" /></span>
              <h3 className="font-bold">{t(`values.${key}.title`)}</h3>
              <p className="text-sm text-muted-foreground">{t(`values.${key}.body`)}</p>
            </div>
          ))}
        </section>
        <Cta />
      </div>
    </>
  );
}
