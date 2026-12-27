"use client";

import { Mail, MapPin, Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
import { Honeypot, honeypotFilled } from "@/components/shared/honeypot";
import { ContactSchema, type ContactInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const t = useTranslations("contact");
  const e = useTranslations("errors");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactInput>({ resolver: zodResolver(ContactSchema) });

  const onSubmit = async (values: ContactInput, event?: React.BaseSyntheticEvent) => {
    if (honeypotFilled(event)) { toast.success(t("sent")); reset(); return; } // a bot: look successful, send nothing
    try {
      await api.sendContact(values);
      toast.success(t("sent"));
      reset();
    } catch (err) {
      toast.error(errorText(e, err)); // includes "too many attempts" (429)
    }
  };

  type Field = "name" | "email" | "message";
  const field = (name: Field) => ({ ...register(name), "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${name}-err` : undefined });
  const err = (name: Field) => errors[name] && <p id={`${name}-err`} role="alert" className="text-xs text-destructive">{e(errors[name]?.message ?? "invalidEmail")}</p>;

  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_22rem]">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="relative space-y-5 rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <Honeypot />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="name">{t("name")}</Label><Input id="name" autoComplete="name" className="h-11" {...field("name")} />{err("name")}</div>
          <div className="space-y-2"><Label htmlFor="email">{t("email")}</Label><Input id="email" type="email" autoComplete="email" className="h-11" {...field("email")} />{err("email")}</div>
        </div>
        <div className="space-y-2"><Label htmlFor="message">{t("message")}</Label><Textarea id="message" rows={6} {...field("message")} />{err("message")}</div>
        <Button type="submit" size="lg" className="h-11 rounded-full px-8" disabled={isSubmitting}>{isSubmitting ? t("sending") : t("send")}</Button>
      </form>
      <aside className="space-y-4">
        {[{ icon: Mail, k: "email" }, { icon: Clock, k: "hours" }, { icon: MapPin, k: "location" }].map(({ icon: Icon, k }) => (
          <div key={k} className="flex gap-4 rounded-2xl border bg-card p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary"><Icon className="size-5" /></span>
            <div><p className="font-semibold">{t(`info.${k}.title`)}</p><p className="text-sm text-muted-foreground">{t(`info.${k}.body`)}</p></div>
          </div>
        ))}
      </aside>
    </div>
  );
}
