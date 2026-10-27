import { Compass } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="space-y-5">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-brand-soft text-primary"><Compass className="size-9" /></div>
        <p className="text-7xl font-extrabold text-primary" dir="ltr">404</p>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="mx-auto max-w-md text-muted-foreground">{t("body")}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className={buttonVariants({ size: "lg", className: "h-11 rounded-full px-6" })}>{t("home")}</Link>
          <Link href="/courses" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 rounded-full px-6" })}>{t("browse")}</Link>
        </div>
      </div>
    </div>
  );
}
