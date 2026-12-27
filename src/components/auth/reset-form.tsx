"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { packError, unpackError } from "@/lib/api/errors";
import { ResetPasswordSchema, type ResetPasswordInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";

/** The link in the reset email: `/reset-password?token=…` (valid 10 minutes, single use). */
export function ResetForm() {
  const t = useTranslations("auth");
  const e = useTranslations("errors");
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ResetPasswordInput>({ resolver: zodResolver(ResetPasswordSchema) });

  if (done) {
    return (
      <div className="space-y-5 rounded-3xl border bg-card p-8 text-center shadow-card" role="status">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-success/15 text-success-ink"><CheckCircle2 className="size-7" /></div>
        <p className="font-semibold">{t("resetDone")}</p>
        <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline">{t("login")}</Link>
      </div>
    );
  }
  const expired = (
    <div role="alert" className="space-y-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive-ink">
      <p>{e("resetLinkExpired")}</p>
      <Link href="/forgot-password" className="font-semibold underline">{t("pages.forgot.title")}</Link>
    </div>
  );
  if (!token) return expired;

  const onSubmit = async (v: ResetPasswordInput) => {
    try {
      await api.resetPassword(token, v.next);
      setDone(true);
    } catch (err) {
      setError("root", { message: err instanceof ApiError && err.code === "invalid" ? "resetLinkExpired" : packError(err) });
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {errors.root && (errors.root.message === "resetLinkExpired" ? expired : <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive-ink">{unpackError(e, errors.root.message ?? "generic")}</p>)}
      <div className="space-y-2">
        <Label htmlFor="next">{t("newPassword")}</Label>
        <PasswordInput id="next" autoComplete="new-password" aria-invalid={!!errors.next} {...register("next")} />
        {errors.next && <p role="alert" className="text-xs text-destructive">{e(errors.next.message ?? "passwordShort8")}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">{t("confirmPassword")}</Label>
        <PasswordInput id="confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
        {errors.confirm && <p role="alert" className="text-xs text-destructive">{e(errors.confirm.message ?? "passwordMismatch")}</p>}
      </div>
      <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={isSubmitting}>{isSubmitting ? t("sending") : t("resetSubmit")}</Button>
    </form>
  );
}
