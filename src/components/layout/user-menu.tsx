"use client";

import { GraduationCap, LayoutDashboard, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useSession } from "@/stores/session";
import { markSignOut } from "@/lib/auth/signout-flag";
import { Button, buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function UserMenu({ stacked = false }: { stacked?: boolean }) {
  const t = useTranslations("nav");
  const { user, signOut } = useSession();
  const router = useRouter();

  if (!user) {
    return (
      <div className={cn("flex items-center gap-2", stacked && "flex-col items-stretch")}>
        <Link href="/login" className={buttonVariants({ variant: "ghost", className: "h-10 px-4" })}>{t("login")}</Link>
        <Link href="/register" className={buttonVariants({ className: "h-10 rounded-full px-5" })}>{t("getStarted")}</Link>
      </div>
    );
  }

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-10 gap-2 rounded-full px-1.5" />}>
        {/* The initials are decorative; the accessible name is the real text below (an aria-label that omits visible text fails WCAG 2.5.3). */}
        <Avatar className="size-8" aria-hidden><AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials}</AvatarFallback></Avatar>
        <span className="sr-only">{user.name}, {t("account")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col">
            <span className="font-semibold text-foreground">{user.name}</span>
            <span className="text-xs font-normal text-muted-foreground">{t(`roles.${user.role}`)}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/dashboard")}><LayoutDashboard /> {t("dashboard")}</DropdownMenuItem>
        {/* Instructors and admins land in their own area from "Dashboard"; this is how they reach what they are learning. */}
        {user.role !== "student" && <DropdownMenuItem onClick={() => router.push("/my-courses")}><GraduationCap /> {t("learning")}</DropdownMenuItem>}
        <DropdownMenuItem onClick={() => { void api.logout().catch(() => {}); markSignOut(); router.push("/"); signOut(); toast.success(t("signedOut")); }}><LogOut /> {t("logout")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
