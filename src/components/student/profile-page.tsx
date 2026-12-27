"use client";

import { useState } from "react";
import { useTheme } from "@/components/providers/theme";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCcw } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { studentApi } from "@/lib/api/student";
import { useAction, useUserData } from "@/lib/api/student-hooks";
import { api, ApiError, isHttpMode } from "@/lib/api";
import { errorKey } from "@/lib/api/errors";
import { PasswordChangeSchema, ProfileSchema, type PasswordChangeInput, type ProfileInput } from "@/lib/schemas";
import { useSession } from "@/stores/session";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PasswordInput } from "@/components/auth/password-input";

const Err = ({ id, msg }: { id: string; msg?: string }) => (msg ? <p id={id} role="alert" className="text-xs text-destructive">{msg}</p> : null);

function ProfileTab() {
  const t = useTranslations("profile");
  const e = useTranslations("errors");
  const { data, user } = useUserData();
  const signIn = useSession((s) => s.signIn);
  const save = useAction(studentApi.updateProfile);
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileInput>({
    resolver: zodResolver(ProfileSchema),
    values: { name: user?.name ?? "", bio: data?.bio ?? "", weeklyGoal: data?.settings.weeklyGoal ?? 5 },
  });
  if (!user || !data) return <Skeleton className="h-72 rounded-3xl" />;

  return (
    <form noValidate onSubmit={handleSubmit(async (v) => { await save.run(v); signIn({ ...user, name: v.name }); toast.success(t("saved")); })} className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar className="size-16"><AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">{user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</AvatarFallback></Avatar>
        <div><p className="font-bold">{user.name}</p><p className="text-sm text-muted-foreground">{user.email}</p></div>
      </div>
      <div className="space-y-2"><Label htmlFor="name">{t("name")}</Label><Input id="name" className="h-11" aria-invalid={!!errors.name} {...register("name")} /><Err id="name-err" msg={errors.name && e(errors.name.message ?? "nameShort")} /></div>
      <div className="space-y-2"><Label htmlFor="email">{t("email")}</Label><Input id="email" className="h-11" value={user.email} readOnly disabled /></div>
      <div className="space-y-2"><Label htmlFor="bio">{t("bio")}</Label><Textarea id="bio" rows={3} aria-invalid={!!errors.bio} {...register("bio")} /><Err id="bio-err" msg={errors.bio && e(errors.bio.message ?? "bioLong")} /></div>
      <div className="space-y-2">
        <Label htmlFor="goal">{t("weeklyGoal")}</Label>
        <Input id="goal" type="number" min={1} max={30} className="h-11 max-w-32" {...register("weeklyGoal", { valueAsNumber: true })} />
        <p className="text-xs text-muted-foreground">{t("weeklyGoalHint")}</p>
      </div>
      <Button type="submit" className="h-11 rounded-full px-8" disabled={isSubmitting || !isDirty}>{t("save")}</Button>
    </form>
  );
}

function PreferencesTab() {
  const t = useTranslations("profile");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { data } = useUserData();
  const update = useAction(studentApi.updateSettings);
  if (!data) return <Skeleton className="h-72 rounded-3xl" />;
  const s = data.settings;

  const rows = [
    { key: "autoplayNext", value: s.autoplayNext },
    { key: "emailNotifications", value: s.emailNotifications },
    { key: "productUpdates", value: s.productUpdates },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="lang">{t("language")}</Label>
          <select id="lang" value={locale} onChange={(e) => router.replace(pathname, { locale: e.target.value as "en" | "ar" })} className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25">
            <option value="en">English</option><option value="ar">العربية</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="theme">{t("theme")}</Label>
          <select id="theme" value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark" | "system")} className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25">
            <option value="light">{t("themes.light")}</option><option value="dark">{t("themes.dark")}</option><option value="system">{t("themes.system")}</option>
          </select>
        </div>
      </div>
      <ul className="divide-y rounded-2xl border bg-card">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4 p-4">
            <div><Label htmlFor={r.key} className="font-semibold">{t(`switches.${r.key}.title`)}</Label><p className="text-sm text-muted-foreground">{t(`switches.${r.key}.body`)}</p></div>
            <Switch id={r.key} checked={r.value} onCheckedChange={(v) => update.run({ [r.key]: v })} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SecurityTab() {
  const t = useTranslations("profile");
  const e = useTranslations("errors");
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<PasswordChangeInput>({ resolver: zodResolver(PasswordChangeSchema) });
  const user = useSession((s) => s.user);
  const acting = useSession((s) => !!s.realUser);

  const onSubmit = async (v: PasswordChangeInput) => {
    if (!user) return;
    try {
      await api.changePassword(user.id, v.current, v.next);
    } catch (err) {
      if (err instanceof ApiError && err.code === "invalidCredentials") { setError("current", { message: "wrongPassword" }); return; }
      if (err instanceof ApiError) { toast.error(e(errorKey(err))); return; }
      throw err;
    }
    toast.success(t("passwordChanged"));
    reset();
  };
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-5">
      {acting && <p role="status" className="rounded-xl border border-warning/50 bg-warning/10 p-3 text-sm">{t("actingPasswordNotice")}</p>}
      <div className="space-y-2"><Label htmlFor="current">{t("currentPassword")}</Label><PasswordInput id="current" autoComplete="current-password" aria-invalid={!!errors.current} {...register("current")} /><Err id="cur-err" msg={errors.current && e(errors.current.message ?? "required")} /></div>
      <div className="space-y-2"><Label htmlFor="next">{t("newPassword")}</Label><PasswordInput id="next" autoComplete="new-password" aria-invalid={!!errors.next} {...register("next")} /><Err id="next-err" msg={errors.next && e(errors.next.message ?? "passwordShort8")} /></div>
      <div className="space-y-2"><Label htmlFor="confirm">{t("confirmPassword")}</Label><PasswordInput id="confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} /><Err id="conf-err" msg={errors.confirm && e(errors.confirm.message ?? "passwordMismatch")} /></div>
      <Button type="submit" className="h-11 rounded-full px-8" disabled={isSubmitting}>{t("changePassword")}</Button>
    </form>
  );
}

function DataTab() {
  const t = useTranslations("profile");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const reset = async () => {
    await studentApi.resetDemo();
    qc.clear();
    toast.success(t("resetDone"));
    setOpen(false);
    window.location.reload();
  };
  return (
    <div className="max-w-xl space-y-4 rounded-3xl border bg-card p-6">
      <h2 className="font-bold">{t("resetTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("resetBody")}</p>
      <Button variant="destructive" className="rounded-full" onClick={() => setOpen(true)}><RefreshCcw /> {t("resetButton")}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("resetConfirmTitle")}</DialogTitle><DialogDescription>{t("resetConfirmBody")}</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" className="rounded-full" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button variant="destructive" className="rounded-full" onClick={reset}>{t("resetButton")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ProfilePage() {
  const t = useTranslations("profile");
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <Tabs defaultValue="profile">
        <TabsList className="h-auto flex-wrap rounded-2xl p-1">
          {(isHttpMode ? (["profile", "preferences", "security"] as const) : (["profile", "preferences", "security", "data"] as const)).map((k) => <TabsTrigger key={k} value={k} className="rounded-xl px-4 py-1.5">{t(`tabs.${k}`)}</TabsTrigger>)}
        </TabsList>
        <div className="pt-6">
          <TabsContent value="profile"><ProfileTab /></TabsContent>
          <TabsContent value="preferences"><PreferencesTab /></TabsContent>
          <TabsContent value="security"><SecurityTab /></TabsContent>
          {!isHttpMode && <TabsContent value="data"><DataTab /></TabsContent>}
        </div>
      </Tabs>
    </div>
  );
}
