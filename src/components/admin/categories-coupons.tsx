"use client";

import { useState } from "react";
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useAdminCategories, useAdminCoupons } from "@/lib/api/admin-hooks";
import { useCatalogAction } from "@/lib/api/instructor-hooks";
import { ApiError } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
import { slugify } from "@/lib/slug";
import { pick } from "@/lib/format";
import type { Category, Coupon } from "@/lib/schemas";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { CategoryIcon } from "@/components/shared/category-icon";
import { BiField } from "@/components/instructor/builder/fields";
import { cn } from "@/lib/utils";

const ICONS = ["code", "palette", "cpu", "database", "briefcase", "megaphone", "lightbulb", "camera"];

function CategoryDialog({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const t = useTranslations("admin.categories");
  const save = useCatalogAction(adminApi.saveCategory, { handled: true });
  const eT = useTranslations("errors");
  const [name, setName] = useState(category?.name ?? { en: "", ar: "" });
  const [description, setDescription] = useState(category?.description ?? { en: "", ar: "" });
  const [icon, setIcon] = useState(category?.icon ?? "code");
  const [error, setError] = useState(false);
  const valid = (name.en.trim() || name.ar.trim()).length > 0;
  const mirror = (l: { en: string; ar: string }) => ({ en: l.en.trim() || l.ar.trim(), ar: l.ar.trim() || l.en.trim() });

  const submit = async () => {
    const n = mirror(name);
    const slug = category?.slug ?? (slugify(n.en) || `category-${Date.now().toString(36)}`);
    try {
      await save.run({ slug, name: n, description: mirror(description).en ? mirror(description) : n, icon }, !category);
      toast.success(t(category ? "toast.updated" : "toast.created"));
      onClose();
    } catch (e) { if (e instanceof ApiError && e.code === "invalid") setError(true); else toast.error(errorText(eT, e)); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{category ? t("editTitle") : t("newTitle")}</DialogTitle><DialogDescription>{t("body")}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <BiField id="cat-name" label={t("name")} value={name} onChange={setName} />
          <BiField id="cat-desc" label={t("description")} value={description} onChange={setDescription} />
          <div className="space-y-2"><Label htmlFor="cat-icon">{t("icon")}</Label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("icon")}>{ICONS.map((i) => <button key={i} type="button" role="radio" aria-checked={icon === i} aria-label={i} onClick={() => setIcon(i)} className={cn("grid size-11 place-items-center rounded-xl border", icon === i ? "border-primary bg-brand-soft text-primary" : "hover:bg-muted")}><CategoryIcon name={i} className="size-5" /></button>)}</div></div>
          {error && <p role="alert" className="text-sm text-destructive">{t("exists")}</p>}
        </div>
        <DialogFooter><Button variant="outline" className="rounded-full" onClick={onClose}>{t("cancel")}</Button><Button className="rounded-full" disabled={!valid} onClick={submit}>{t("save")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCategories() {
  const t = useTranslations("admin.categories");
  const locale = useLocale();
  const { data } = useAdminCategories();
  const del = useCatalogAction(adminApi.setCategoryDeleted);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <Button className="rounded-full" onClick={() => setEditing("new")}><Plus /> {t("add")}</Button></header>
      {!data && <Skeleton className="h-48 rounded-3xl" />}
      {data?.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {data?.map((c) => (
          <li key={c.slug} className={cn("flex items-center gap-4 rounded-3xl border bg-card p-4 shadow-card", c.deletedAt && "bg-muted/40")} data-testid="category-row">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-primary"><CategoryIcon name={c.icon} className="size-6" /></span>
            <div className="min-w-0 flex-1"><p className="font-bold">{pick(c.name, locale)} {c.deletedAt && <Badge variant="secondary" className="ms-1 rounded-md">{t("deleted")}</Badge>}</p><p className="truncate text-xs text-muted-foreground" dir="ltr">{c.slug}</p></div>
            <Button variant="ghost" size="icon" aria-label={t("edit", { name: pick(c.name, locale) })} onClick={() => setEditing(c)} disabled={!!c.deletedAt}><Pencil /></Button>
            <Button variant="ghost" size="icon" aria-label={t(c.deletedAt ? "restore" : "delete", { name: pick(c.name, locale) })} onClick={async () => { await del.run(c.slug, !c.deletedAt); toast.success(t(c.deletedAt ? "toast.restored" : "toast.deleted")); }}>{c.deletedAt ? <RotateCcw /> : <Trash2 />}</Button>
          </li>
        ))}
      </ul>
      {editing && <CategoryDialog key={editing === "new" ? "new" : editing.slug} category={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CouponDialog({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const t = useTranslations("admin.coupons");
  const save = useCatalogAction(adminApi.saveCoupon, { handled: true });
  const eT = useTranslations("errors");
  const [code, setCode] = useState(coupon?.code ?? "");
  const [percent, setPercent] = useState(coupon?.percent ?? 10);
  const [active, setActive] = useState(coupon?.active ?? true);
  const [error, setError] = useState(false);
  const valid = /^[A-Za-z0-9]{3,20}$/.test(code.trim()) && percent >= 1 && percent <= 100;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{coupon ? t("editTitle") : t("newTitle")}</DialogTitle><DialogDescription>{t("body")}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label htmlFor="c-code">{t("code")}</Label><Input id="c-code" className="h-11 uppercase" value={code} onChange={(e) => { setCode(e.target.value); setError(false); }} disabled={!!coupon} dir="ltr" /></div>
          <div className="space-y-2"><Label htmlFor="c-pct">{t("percent")}</Label><Input id="c-pct" type="number" min={1} max={100} className="h-11 max-w-32" value={percent} onChange={(e) => setPercent(Number(e.target.value))} /></div>
          <div className="flex items-center justify-between rounded-2xl border p-4"><Label htmlFor="c-active" className="font-semibold">{t("active")}</Label><Switch id="c-active" checked={active} onCheckedChange={setActive} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{t("exists")}</p>}
        </div>
        <DialogFooter><Button variant="outline" className="rounded-full" onClick={onClose}>{t("cancel")}</Button>
          <Button className="rounded-full" disabled={!valid} onClick={async () => { try { await save.run({ code: code.trim().toUpperCase(), percent, active }, !coupon); toast.success(t(coupon ? "toast.updated" : "toast.created")); onClose(); } catch (e) { if (e instanceof ApiError && e.code === "invalid") setError(true); else toast.error(errorText(eT, e)); } }}>{t("save")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCoupons() {
  const t = useTranslations("admin.coupons");
  const { data } = useAdminCoupons();
  const del = useCatalogAction(adminApi.setCouponDeleted);
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <Button className="rounded-full" onClick={() => setEditing("new")}><Plus /> {t("add")}</Button></header>
      {!data && <Skeleton className="h-40 rounded-3xl" />}
      {data?.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {data?.map((c) => (
          <li key={c.code} className={cn("flex items-center gap-4 rounded-3xl border bg-card p-4 shadow-card", c.deletedAt && "bg-muted/40")} data-testid="coupon-row">
            <div className="min-w-0 flex-1"><p className="font-mono text-lg font-bold" dir="ltr">{c.code}</p><p className="text-sm text-muted-foreground">{t("off", { percent: c.percent })}</p></div>
            {c.deletedAt ? <Badge variant="secondary" className="rounded-md">{t("deleted")}</Badge> : <Badge className={cn("rounded-md", c.active ? "bg-success/15 text-success-ink" : "bg-muted text-muted-foreground")}>{t(c.active ? "activeLabel" : "inactive")}</Badge>}
            <Button variant="ghost" size="icon" aria-label={t("edit", { code: c.code })} onClick={() => setEditing(c)} disabled={!!c.deletedAt}><Pencil /></Button>
            <Button variant="ghost" size="icon" aria-label={t(c.deletedAt ? "restore" : "delete", { code: c.code })} onClick={async () => { await del.run(c.code, !c.deletedAt); toast.success(t(c.deletedAt ? "toast.restored" : "toast.deleted")); }}>{c.deletedAt ? <RotateCcw /> : <Trash2 />}</Button>
          </li>
        ))}
      </ul>
      {editing && <CouponDialog key={editing === "new" ? "new" : editing.code} coupon={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
