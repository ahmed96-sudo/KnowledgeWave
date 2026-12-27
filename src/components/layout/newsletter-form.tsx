"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
import { Honeypot, honeypotFilled } from "@/components/shared/honeypot";
import { ForgotSchema, type ForgotInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";

/** Reuses the email-only schema. Mock mode sends nothing; http mode calls POST /newsletter. */
export function NewsletterForm() {
  const t = useTranslations("footer");
  const e = useTranslations("errors");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ForgotInput>({ resolver: zodResolver(ForgotSchema) });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (values, event) => {
        if (honeypotFilled(event)) { toast.success(t("subscribed")); reset(); return; } // a bot: look successful, send nothing
        try { await api.subscribe(values.email); toast.success(t("subscribed")); reset(); } catch (err) { toast.error(errorText(e, err)); }
      })}
      className="relative space-y-2"
    >
      <Honeypot />
      <div className="flex items-center gap-1 rounded-full border bg-background p-1 ps-4 focus-within:ring-3 focus-within:ring-ring/30">
        <input {...register("email")} type="email" autoComplete="email" placeholder={t("emailPlaceholder")} aria-label={t("emailPlaceholder")} aria-invalid={!!errors.email}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        <Button type="submit" size="icon" className="rounded-full" aria-label={t("subscribe")} disabled={isSubmitting}><ArrowRight className="rtl-flip" /></Button>
      </div>
      {errors.email && <p role="alert" className="ps-4 text-xs text-destructive">{e(errors.email.message ?? "invalidEmail")}</p>}
    </form>
  );
}
