"use client";

import { useState } from "react";
import { MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { packError, unpackError } from "@/lib/api/errors";
import { ForgotSchema, type ForgotInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotForm() {
  const t = useTranslations("auth");
  const e = useTranslations("errors");
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ForgotInput>({ resolver: zodResolver(ForgotSchema) });

  if (sent) {
    return (
      <div className="space-y-5 rounded-3xl border bg-card p-8 text-center shadow-card" role="status">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-success/15 text-success-ink"><MailCheck className="size-7" /></div>
        <p className="font-semibold">{t("resetSent")}</p>
        <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline">{t("backToLogin")}</Link>
      </div>
    );
  }
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => {
      try { await api.forgotPassword(v.email); setSent(true); } catch (err) { setError("root", { message: packError(err) }); }
    })} className="space-y-5">
      {errors.root && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive-ink">{unpackError(e, errors.root.message ?? "generic")}</p>}
      <div className="space-y-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register("email")} />
        {errors.email && <p role="alert" className="text-xs text-destructive">{e(errors.email.message ?? "invalidEmail")}</p>}
      </div>
      <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={isSubmitting}>{isSubmitting ? t("sending") : t("sendReset")}</Button>
      <p className="text-center text-sm"><Link href="/login" className="font-semibold text-primary hover:underline">{t("backToLogin")}</Link></p>
    </form>
  );
}
