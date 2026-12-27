"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { studentApi } from "@/lib/api/student";
import { useAction, useUserData } from "@/lib/api/student-hooks";
import { cn } from "@/lib/utils";

/** Heart toggle. Guests are asked to log in; signed-in users save to their wishlist. */
export function WishlistButton({ slug, className }: { slug: string; className?: string }) {
  const t = useTranslations("wishlist");
  const router = useRouter();
  const { data, user } = useUserData();
  const toggle = useAction(studentApi.toggleWishlist, { silent: false });
  const saved = !!data?.wishlist.includes(slug);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast(t("loginToSave"), { action: { label: t("login"), onClick: () => router.push("/login") } });
      return;
    }
    await toggle.run(slug, saved);
    toast(saved ? t("removed") : t("saved"));
  };

  return (
    <button type="button" onClick={onClick} aria-pressed={saved} aria-label={saved ? t("remove") : t("add")}
      className={cn("relative z-10 grid size-9 place-items-center rounded-full bg-card/90 text-muted-foreground shadow-sm backdrop-blur transition hover:scale-110 hover:text-destructive", saved && "text-destructive", className)}>
      <Heart className={cn("size-[1.1rem]", saved && "fill-current")} />
    </button>
  );
}
