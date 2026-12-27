"use client";

import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { api, isHttpMode } from "@/lib/api";
import { packError, unpackError } from "@/lib/api/errors";
import { LoginSchema, type LoginInput } from "@/lib/schemas";
import { demoUsers, DEMO_PASSWORD } from "@/lib/mock-data";
import { useSession } from "@/stores/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";

/** Only allow same-site relative redirects. */
const safeNext = () => {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
};

export function LoginForm() {
  const t = useTranslations("auth");
  const e = useTranslations("errors");
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const { register, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) });

  const onSubmit = async (values: LoginInput) => {
    try {
      const user = await api.login(values);
      signIn(user);
      toast.success(t("welcomeBack", { name: user.name }));
      router.push(safeNext());
    } catch (err) {
      setError("root", { message: packError(err) });
    }
  };

  // Demo accounts exist only after `npm run seed` (dev) or in mock mode. An explicit NEXT_PUBLIC_DEMO_ACCOUNTS wins; default: mock only.
  const showDemo = process.env.NEXT_PUBLIC_DEMO_ACCOUNTS ? process.env.NEXT_PUBLIC_DEMO_ACCOUNTS === "true" : !isHttpMode;
  const fill = (email: string) => { setValue("email", email, { shouldValidate: true }); setValue("password", DEMO_PASSWORD, { shouldValidate: true }); };

  return (
    <div className="space-y-6">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {errors.root && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive-ink">{unpackError(e, errors.root.message ?? "generic")}</p>}
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register("email")} />
          {errors.email && <p role="alert" className="text-xs text-destructive">{e(errors.email.message ?? "invalidEmail")}</p>}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between"><Label htmlFor="password">{t("password")}</Label><Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">{t("forgot")}</Link></div>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
          {errors.password && <p role="alert" className="text-xs text-destructive">{e(errors.password.message ?? "passwordShort")}</p>}
        </div>
        <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={isSubmitting}>{isSubmitting ? t("signingIn") : t("login")}</Button>
      </form>

      {showDemo && <div className="rounded-2xl border border-dashed bg-card p-4">
        <p className="mb-3 text-sm font-semibold">{t("demoTitle")}</p>
        <div className="flex flex-wrap gap-2">
          {demoUsers.map((u) => (
            <Button key={u.id} type="button" variant="outline" size="sm" className="rounded-full" onClick={() => fill(u.email)}>{t(`demoRoles.${u.role}`)}</Button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t("demoHint", { password: DEMO_PASSWORD })}</p>
      </div>}

      <p className="text-center text-sm text-muted-foreground">{t("noAccount")} <Link href="/register" className="font-semibold text-primary hover:underline">{t("register")}</Link></p>
    </div>
  );
}
