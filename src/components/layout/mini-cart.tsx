"use client";

import { ShoppingCart, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatPrice, pick } from "@/lib/format";
import { useCart } from "@/stores/cart";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useRouter } from "@/i18n/navigation";

export function MiniCart() {
  const t = useTranslations("cart");
  const locale = useLocale();
  const router = useRouter();
  const { slugs, remove } = useCart();
  const { data, isLoading } = useQuery({ queryKey: ["cart", slugs], queryFn: () => api.getCoursesBySlugs(slugs), enabled: slugs.length > 0 });
  const total = (data ?? []).reduce((sum, c) => sum + c.price, 0);

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label={t("open", { count: slugs.length })} />}>
        <ShoppingCart className="size-[1.15rem]" />
        {slugs.length > 0 && (
          <span className="absolute -end-0.5 -top-0.5 grid size-4.5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{slugs.length}</span>
        )}
      </SheetTrigger>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>
        <div className="flex-1 space-y-3 overflow-y-auto px-4">
          {slugs.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>}
          {isLoading && slugs.map((s) => <Skeleton key={s} className="h-16 w-full" />)}
          {data?.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-xl border bg-card p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumbnail} alt="" className="h-14 w-24 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <Link href={`/courses/${c.slug}`} className="line-clamp-2 text-sm font-medium hover:text-primary">{pick(c.title, locale)}</Link>
                <p className="text-sm font-semibold text-primary">{formatPrice(c.price, locale) ?? t("free")}</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => remove(c.slug)} aria-label={t("remove")}><Trash2 /></Button>
            </div>
          ))}
        </div>
        {slugs.length > 0 && (
          <div className="space-y-3 border-t p-4">
            <div className="flex items-center justify-between font-semibold">
              <span>{t("total")}</span>
              <span>{formatPrice(total, locale) ?? t("free")}</span>
            </div>
            <SheetClose render={<Button className="h-11 w-full" onClick={() => router.push("/checkout")} />}>{t("checkout")}</SheetClose>
            <SheetClose render={<Button variant="outline" className="h-11 w-full" onClick={() => router.push("/cart")} />}>{t("viewCart")}</SheetClose>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
