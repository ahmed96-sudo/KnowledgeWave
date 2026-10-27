import { Flame, Globe2, Languages, ShieldCheck, Star, Trophy, UserCheck, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { Progress } from "@/components/ui/progress";

export function Features() {
  const t = useTranslations("home.features");
  const items = [
    { icon: ShieldCheck, key: "secure" },
    { icon: UserCheck, key: "experts" },
    { icon: Languages, key: "bilingual" },
    { icon: Globe2, key: "anywhere" },
  ] as const;

  return (
    <section className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <div className="space-y-8">
        <div className="space-y-4 text-center lg:text-start">
          <h2 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
          <p className="text-pretty text-muted-foreground sm:text-lg">{t("description")}</p>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2">
          {items.map(({ icon: Icon, key }) => (
            <li key={key} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary"><Icon className="size-5" /></span>
              <div>
                <h3 className="font-bold">{t(`${key}.title`)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t(`${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Gamification teaser: a static preview of the learner profile. */}
      <div className="relative mx-auto w-full max-w-md">
        <div aria-hidden className="absolute inset-4 -z-10 rotate-3 rounded-[2rem] bg-brand-soft" />
        <div className="space-y-5 rounded-[2rem] border bg-card p-6 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t("game.level")}</p>
              <p className="text-2xl font-extrabold" dir="ltr">7</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1.5 text-sm font-bold text-warning-ink"><Flame className="size-4" /> {t("game.streak")}</span>
          </div>
          <Progress value={72} aria-label={t("game.xp")}>
            <div className="flex w-full justify-between text-xs text-muted-foreground"><span>{t("game.xp")}</span><span dir="ltr">720 / 1000 XP</span></div>
          </Progress>
          <div className="grid grid-cols-3 gap-3 pt-1">
            {[{ icon: Trophy, k: "badge1" }, { icon: Zap, k: "badge2" }, { icon: Star, k: "badge3" }].map(({ icon: Icon, k }) => (
              <div key={k} className="flex flex-col items-center gap-2 rounded-2xl bg-muted p-3 text-center">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Icon className="size-5" /></span>
                <span className="text-xs font-semibold">{t(`game.${k}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
