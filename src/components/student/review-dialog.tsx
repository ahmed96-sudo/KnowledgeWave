"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { studentApi } from "@/lib/api/student";
import { useAction } from "@/lib/api/student-hooks";
import { ReviewInputSchema, type ReviewEntry, type ReviewInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ReviewDialog({ open, onOpenChange, slug, title, existing }: { open: boolean; onOpenChange: (o: boolean) => void; slug: string; title: string; existing?: ReviewEntry }) {
  const t = useTranslations("review");
  const e = useTranslations("errors");
  const submit = useAction(studentApi.submitReview);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ReviewInput>({
    resolver: zodResolver(ReviewInputSchema),
    defaultValues: { rating: existing?.rating ?? 0, comment: existing?.comment ?? "" },
  });

  const onSubmit = async (v: ReviewInput) => {
    await submit.run(slug, v);
    toast.success(t("thanks"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{existing ? t("editTitle") : t("title")}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Controller control={control} name="rating" render={({ field }) => (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">{t("rating")}</legend>
              <div className="flex gap-1" role="radiogroup" aria-label={t("rating")}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={field.value === n} aria-label={t("stars", { count: n })} onClick={() => field.onChange(n)}
                    className="rounded-md p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <Star className={cn("size-8 transition", n <= field.value ? "fill-warning text-warning" : "text-border")} />
                  </button>
                ))}
              </div>
              {errors.rating && <p role="alert" className="text-xs text-destructive">{e(errors.rating.message ?? "ratingRequired")}</p>}
            </fieldset>
          )} />
          <div className="space-y-2">
            <Label htmlFor="comment">{t("comment")}</Label>
            <Textarea id="comment" rows={4} placeholder={t("placeholder")} aria-invalid={!!errors.comment} {...register("comment")} />
            {errors.comment && <p role="alert" className="text-xs text-destructive">{e(errors.comment.message ?? "commentLong")}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
            <Button type="submit" className="rounded-full" disabled={isSubmitting}>{t("submit")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
