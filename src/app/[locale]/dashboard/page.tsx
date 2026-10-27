"use client";

import { Hammer } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/stores/session";
import { buttonVariants } from "@/components/ui/button";

/** Placeholder: role dashboards are built in the next phases. */
export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const user = useSession((s) => s.user);
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="max-w-md space-y-5">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-brand-soft text-primary"><Hammer className="size-9" /></div>
        <h1 className="text-3xl font-extrabold">{user ? t("welcome", { name: user.name }) : t("welcomeGeneric")}</h1>
        {user && <p className="text-sm font-semibold text-primary">{t(`role.${user.role}`)}</p>}
        <p className="text-muted-foreground">{t("soon")}</p>
        <Link href="/courses" className={buttonVariants({ size: "lg", className: "h-11 rounded-full px-6" })}>{t("browse")}</Link>
      </div>
    </div>
  );
}
