import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";

export function Footer() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const cols = [
    { title: t("learn"), links: [["/courses", nav("courses")], ["/roadmaps", nav("roadmaps")], ["/instructors", nav("instructors")], ["/pricing", nav("pricing")]] },
    { title: t("company"), links: [["/about", nav("about")], ["/contact", nav("contact")], ["/faq", nav("faq")]] },
  ] as const;

  return (
    <footer className="mt-24 border-t bg-card">
      <div className="container-page grid gap-12 py-14 md:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{t("tagline")}</p>
          <a href="mailto:hello@knowledgewave.dev" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <Mail className="size-4" /> hello@knowledgewave.dev
          </a>
        </div>
        {cols.map((col) => (
          <nav key={col.title} aria-label={col.title} className="space-y-3">
            <h3 className="text-sm font-bold">{col.title}</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {col.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="hover:text-foreground">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="space-y-3">
          <h3 className="text-sm font-bold">{t("stayInformed")}</h3>
          <p className="text-sm text-muted-foreground">{t("newsletterText")}</p>
          <NewsletterForm />
        </div>
      </div>
      <div className="border-t">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} KnowledgeWave. {t("rights")}</p>
          <p>{t("demoNote")}</p>
        </div>
      </div>
    </footer>
  );
}
