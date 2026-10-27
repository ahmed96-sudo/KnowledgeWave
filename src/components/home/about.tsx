import Image from "next/image";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function About() {
  const t = useTranslations("home.about");
  return (
    <section className="container-page grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="relative mx-auto w-full max-w-lg">
        <div className="overflow-hidden rounded-[2rem] bg-brand-soft">
          <Image src="/images/about.jpg" alt={t("imageAlt")} width={1000} height={1000} sizes="(min-width: 1024px) 480px, 90vw" className="aspect-[4/3] w-full object-cover" />
        </div>
        <div className="absolute -bottom-6 end-4 flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card sm:-end-6">
          <div className="flex items-end gap-1" aria-hidden>
            {[16, 28, 20, 34].map((h, i) => <span key={i} className="w-2.5 rounded-sm bg-primary/80" style={{ height: h }} />)}
          </div>
          <div>
            <p className="flex items-center gap-1 text-sm font-bold"><BarChart3 className="size-4 text-primary" /> {t("rating")}</p>
            <p className="text-xs text-muted-foreground">{t("ratingSub")}</p>
          </div>
        </div>
      </div>
      <div className="space-y-5 text-center lg:text-start">
        <h2 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
        <p className="text-pretty text-muted-foreground sm:text-lg">{t("body")}</p>
        <Link href="/about" className="inline-flex items-center gap-2 font-semibold text-primary hover:underline">
          {t("link")} <ArrowRight className="size-4 rtl-flip" />
        </Link>
      </div>
    </section>
  );
}
