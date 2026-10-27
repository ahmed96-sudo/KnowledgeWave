import Image from "next/image";
import { ArrowRight, BarChart3, GraduationCap, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { AvatarStack } from "@/components/shared/avatar-stack";

function HappyCard({ className }: { className?: string }) {
  const t = useTranslations("home.hero");
  return (
    <div className={`items-center gap-3 rounded-2xl border bg-card/95 p-3 shadow-card backdrop-blur ${className ?? ""}`}>
      <div>
        <p className="text-xs font-bold">{t("happyStudents")}</p>
        <p className="text-[11px] text-muted-foreground">{t("onlineUsers")}</p>
      </div>
      <AvatarStack names={["Sofia L", "Ali R", "Noor H"]} size="sm" extra="+" />
    </div>
  );
}

export function Hero() {
  const t = useTranslations("home.hero");
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-40 start-1/2 size-[42rem] -translate-x-1/2 rounded-full bg-brand-soft/70 blur-3xl rtl:translate-x-1/2" />
      <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-6 lg:py-24">
        <div className="space-y-7 text-center lg:text-start">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-sm font-semibold text-primary shadow-xs">
            <GraduationCap className="size-4" /> {t("eyebrow")}
          </span>
          <h1 className="text-balance text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            {t.rich("title", {
              mark: (chunks) => (
                <span className="relative inline-block text-primary">
                  {chunks}
                  <svg aria-hidden viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-2 h-3 w-full text-primary/40">
                    <path d="M3 14C40 4 120 2 197 12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                </span>
              ),
            })}
          </h1>
          <p className="mx-auto max-w-xl text-pretty text-base text-muted-foreground sm:text-lg lg:mx-0">{t("subtitle")}</p>
          <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href="/register" className={buttonVariants({ size: "lg", className: "h-12 rounded-full px-7 text-base" })}>
              {t("cta")} <ArrowRight className="rtl-flip" />
            </Link>
            <Link href="/courses" className={buttonVariants({ variant: "outline", size: "lg", className: "h-12 rounded-full px-7 text-base" })}>{t("discover")}</Link>
          </div>
          <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground lg:justify-start">
            <AvatarStack names={["Amira S", "Jonas W", "Huda S", "Karim M"]} />
            <p><span className="font-bold text-foreground">4.8/5</span> {t("rating")}</p>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div aria-hidden className="absolute inset-x-6 bottom-0 top-10 rounded-[3rem] bg-brand-soft" />
          <Image src="/images/hero.png" alt={t("imageAlt")} width={1080} height={904} priority sizes="(min-width: 1024px) 560px, 90vw" className="relative drop-shadow-xl" />

          {/* Floating cards only on sm+; on phones they would cover the photo, so the stat sits below it instead. */}
          <HappyCard className="absolute start-0 top-6 hidden sm:flex sm:-start-4" />
          <div className="absolute -end-4 top-2 hidden size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg sm:grid" aria-hidden><MessageCircle className="size-5" /></div>
          <div className="absolute -start-6 bottom-16 hidden size-14 place-items-center rounded-2xl bg-secondary text-primary shadow-card sm:grid" aria-hidden><BarChart3 className="size-6" /></div>
          <HappyCard className="relative mx-auto -mt-6 w-fit sm:hidden" />
        </div>
      </div>
    </section>
  );
}
