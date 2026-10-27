import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";

export function Cta() {
  const t = useTranslations("home.cta");
  return (
    <section className="container-page">
      <div className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-16">
        <div aria-hidden className="absolute -end-20 -top-20 size-72 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="absolute -bottom-24 -start-16 size-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative mx-auto max-w-2xl space-y-5">
          <h2 className="text-balance text-3xl font-extrabold sm:text-4xl">{t("title")}</h2>
          <p className="text-pretty opacity-90 sm:text-lg">{t("body")}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/register" className={buttonVariants({ variant: "secondary", size: "lg", className: "h-12 rounded-full px-7 text-base" })}>{t("primary")}</Link>
            <Link href="/courses" className={buttonVariants({ variant: "ghost", size: "lg", className: "h-12 rounded-full px-7 text-base text-primary-foreground hover:bg-white/15 hover:text-primary-foreground" })}>{t("secondary")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
