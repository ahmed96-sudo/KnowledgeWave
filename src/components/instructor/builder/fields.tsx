"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { L } from "@/lib/builder/draft";
import { emptyL } from "@/lib/builder/draft";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const selectClass = "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25";

/** One field in two languages. Either may be left blank; the other is mirrored on save. */
export function BiField({ id, label, value, onChange, multiline, rows = 4, placeholder }: { id: string; label: string; value: L; onChange: (v: L) => void; multiline?: boolean; rows?: number; placeholder?: string }) {
  const t = useTranslations("instructor.builder");
  const Field = multiline ? Textarea : Input;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-en`} className="text-xs text-muted-foreground">{t("english")}</Label>
          <Field id={`${id}-en`} value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} placeholder={placeholder} {...(multiline ? { rows } : { className: "h-11" })} dir="ltr" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-ar`} className="text-xs text-muted-foreground">{t("arabic")}</Label>
          <Field id={`${id}-ar`} value={value.ar} onChange={(e) => onChange({ ...value, ar: e.target.value })} {...(multiline ? { rows } : { className: "h-11" })} dir="rtl" lang="ar" />
        </div>
      </div>
    </fieldset>
  );
}

/** Editable list of bilingual strings (learning outcomes, requirements). */
export function BiList({ id, label, items, onChange, addLabel, max = 8 }: { id: string; label: string; items: L[]; onChange: (v: L[]) => void; addLabel: string; max?: number }) {
  const t = useTranslations("instructor.builder");
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">{label}</legend>
      {items.map((item, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <Input aria-label={`${label} ${i + 1} ${t("english")}`} value={item.en} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, en: e.target.value } : x)))} className="h-10" dir="ltr" />
            <Input aria-label={`${label} ${i + 1} ${t("arabic")}`} value={item.ar} onChange={(e) => onChange(items.map((x, k) => (k === i ? { ...x, ar: e.target.value } : x)))} className="h-10" dir="rtl" lang="ar" />
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={t("remove")}><Trash2 /></Button>
        </div>
      ))}
      {items.length < max && <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => onChange([...items, emptyL()])} id={`${id}-add`}><Plus /> {addLabel}</Button>}
    </fieldset>
  );
}
