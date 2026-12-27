"use client";

import { Eye, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useSession } from "@/stores/session";
import { Button } from "@/components/ui/button";

/** Floating reminder while an admin is acting as another user. Everything done meanwhile is audited. */
export function ActingBanner() {
  const t = useTranslations("admin.acting");
  const router = useRouter();
  const user = useSession((s) => s.user);
  const realUser = useSession((s) => s.realUser);
  const exit = useSession((s) => s.exitActAs);
  if (!realUser || !user) return null;
  return (
    <div role="status" data-testid="acting-banner" className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-warning/50 bg-card p-3 shadow-lg print:hidden sm:bottom-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-warning/20 text-warning-ink"><Eye className="size-4" /></span>
      <p className="min-w-0 flex-1 text-sm"><span className="font-semibold">{t("viewingAs", { name: user.name })}</span> <span className="text-muted-foreground">({t(`roles.${user.role}`)}). {t("audited")}</span></p>
      <Button size="sm" className="rounded-full" onClick={async () => { try { await api.exitActAs(); } catch { /* session already ended: leave anyway */ } exit(); router.push("/admin/users"); }}><LogOut /> {t("exit")}</Button>
    </div>
  );
}
