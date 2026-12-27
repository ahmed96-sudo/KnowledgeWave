"use client";

import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { GraduationCap, Presentation } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { packError, unpackError } from "@/lib/api/errors";
import { RegisterSchema, type RegisterInput } from "@/lib/schemas";
import { useSession } from "@/stores/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const t = useTranslations("auth");
  const e = useTranslations("errors");
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<RegisterInput>({ resolver: zodResolver(RegisterSchema), defaultValues: { role: "student" } });

  const onSubmit = async (values: RegisterInput) => {
    try {
      const user = await api.register(values);
      signIn(user);
      toast.success(t("accountCreated"));
      router.push("/dashboard");
    } catch (err) {
      setError("root", { message: packError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {errors.root && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive-ink">{unpackError(e, errors.root.message ?? "generic")}</p>}
        <Controller control={control} name="role" render={({ field }) => (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{t("iAm")}</legend>
            <div className="grid grid-cols-2 gap-3">
              {([["student", GraduationCap], ["instructor", Presentation]] as const).map(([r, Icon]) => (
                <label key={r} className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border bg-card p-4 text-center text-sm font-semibold transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40", field.value === r && "border-primary bg-brand-soft text-primary")}>
                  <input type="radio" className="sr-only" name={field.name} value={r} checked={field.value === r} onChange={() => field.onChange(r)} />
                  <Icon className="size-6" /> {t(`roles.${r}`)}
                </label>
              ))}
            </div>
          </fieldset>
        )} />
        <div className="space-y-2">
          <Label htmlFor="name">{t("name")}</Label>
          <Input id="name" autoComplete="name" className="h-11" aria-invalid={!!errors.name} {...register("name")} />
          {errors.name && <p role="alert" className="text-xs text-destructive">{e(errors.name.message ?? "nameShort")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register("email")} />
          {errors.email && <p role="alert" className="text-xs text-destructive">{e(errors.email.message ?? "invalidEmail")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t("password")}</Label>
          <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
          {errors.password && <p role="alert" className="text-xs text-destructive">{e(errors.password.message ?? "passwordShort8")}</p>}
        </div>
        <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={isSubmitting}>{isSubmitting ? t("creating") : t("createAccount")}</Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">{t("haveAccount")} <Link href="/login" className="font-semibold text-primary hover:underline">{t("login")}</Link></p>
    </div>
  );
}
