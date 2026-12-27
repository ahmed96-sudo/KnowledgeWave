"use client";

import { useMemo, useState } from "react";
import { Ban, Eye, KeyRound, MoreHorizontal, Pencil, RotateCcw, Search, Trash2, UserCog } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { adminApi, type UserRow } from "@/lib/api/admin";
import { useAdminCourses, useAdminUsers, useUserLearning } from "@/lib/api/admin-hooks";
import { api, isHttpMode } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
import { useCatalogAction } from "@/lib/api/instructor-hooks";
import { newKey } from "@/lib/api/use-idempotency-key";
import { useOnceAtATime } from "@/lib/hooks/use-once-at-a-time";
import { formatCurrency, formatDate, pick } from "@/lib/format";
import { normalize } from "@/lib/search";
import { useSession } from "@/stores/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const selectClass = "h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25";

function EditUser({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const t = useTranslations("admin.users");
  const update = useCatalogAction(adminApi.updateUser);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const valid = name.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(email);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t("editTitle")}</DialogTitle><DialogDescription>{t("editBody")}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label htmlFor="u-name">{t("name")}</Label><Input id="u-name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="u-email">{t("email")}</Label><Input id="u-email" type="email" className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" /></div>
          <div className="space-y-2"><Label htmlFor="u-role">{t("role")}</Label>
            <select id="u-role" value={role} onChange={(e) => setRole(e.target.value as UserRow["role"])} className={cn(selectClass, "h-11 w-full rounded-lg")}>{(["student", "instructor", "admin"] as const).map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</select></div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>{t("cancel")}</Button>
          <Button className="rounded-full" disabled={!valid} onClick={async () => { await update.run(user.id, { name: name.trim(), email: email.trim(), role }); toast.success(t("toast.updated")); onClose(); }}>{t("save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Learning({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const t = useTranslations("admin.users.learning");
  const locale = useLocale();
  const { data } = useUserLearning(user.id);
  const enroll = useCatalogAction(adminApi.enrollUser);
  const unenroll = useCatalogAction(adminApi.unenrollUser);
  const reset = useCatalogAction(adminApi.resetProgress);
  const refund = useCatalogAction(adminApi.refundOrder);
  // One refund at a time: a second click would be a new request (and answer `invalid`, already refunded).
  const once = useOnceAtATime();
  const refundOnce = once(async (userId: string, orderId: string) => {
    await refund.run(userId, orderId, { idempotencyKey: newKey() });
    toast.success(t("toast.refunded"));
  });
  const [add, setAdd] = useState("");
  const { data: allCoursesList } = useAdminCourses();
  const options = (allCoursesList ?? []).filter((c) => !c.deletedAt).filter((c) => !data?.enrollments.some((e) => e.slug === c.slug));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{t("title", { name: user.name })}</DialogTitle><DialogDescription>{t("body")}</DialogDescription></DialogHeader>
        {!data ? <Skeleton className="h-48 rounded-2xl" /> : (
          <Tabs defaultValue="courses">
            <TabsList className="h-10 rounded-full p-1"><TabsTrigger value="courses" className="rounded-full px-4">{t("courses")} ({data.enrollments.length})</TabsTrigger><TabsTrigger value="orders" className="rounded-full px-4">{t("orders")} ({data.orders.length})</TabsTrigger></TabsList>
            <TabsContent value="courses" className="space-y-3 pt-4">
              {data.enrollments.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{t("noCourses")}</p>}
              {data.enrollments.map((e) => (
                <div key={e.slug} className="space-y-2 rounded-2xl border p-3" data-testid="learning-course">
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{e.course ? pick(e.course.title, locale) : e.slug}</span>
                    <span className="flex gap-1"><Button size="sm" variant="outline" className="rounded-full" onClick={async () => { await reset.run(user.id, e.slug); toast.success(t("toast.reset")); }}><RotateCcw /> {t("resetProgress")}</Button>
                      <Button size="sm" variant="ghost" className="rounded-full text-destructive" onClick={async () => { await unenroll.run(user.id, e.slug); toast.success(t("toast.removed")); }}><Trash2 /> {t("unenroll")}</Button></span></div>
                  <div className="flex items-center gap-3"><Progress value={e.progress} className="flex-1" aria-label={`${e.progress}%`} /><span className="text-xs tabular-nums text-muted-foreground">{e.progress}%</span></div>
                </div>
              ))}
              {isHttpMode && data.enrollments.length > 0 && <p className="text-xs text-muted-foreground">{t("unenrollNote")}</p>}
              <div className="flex gap-2 pt-2">
                <select value={add} onChange={(e) => setAdd(e.target.value)} aria-label={t("enrollIn")} className={cn(selectClass, "h-10 min-w-0 flex-1 rounded-lg")}><option value="">{t("enrollIn")}</option>{options.map((c) => <option key={c.slug} value={c.slug}>{pick(c.title, locale)}</option>)}</select>
                <Button className="rounded-full" disabled={!add} onClick={async () => { await enroll.run(user.id, add); setAdd(""); toast.success(t("toast.enrolled")); }}>{t("enroll")}</Button>
              </div>
            </TabsContent>
            <TabsContent value="orders" className="space-y-3 pt-4">
              {data.orders.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{t("noOrders")}</p>}
              {data.orders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm">
                  <div><p className="font-semibold" dir="ltr">{o.id}</p><p className="text-xs text-muted-foreground">{formatDate(o.createdAt, locale)} · {formatCurrency(o.total, locale)}</p></div>
                  {o.status === "refunded" ? <Badge variant="secondary">{t("refunded")}</Badge> : <Button size="sm" variant="outline" className="rounded-full" onClick={() => refundOnce(user.id, o.id)}>{t("refund")}</Button>}
                </div>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminUsers() {
  const t = useTranslations("admin.users");
  const e = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const me = useSession((s) => (s.realUser ?? s.user)?.id);
  const actAs = useSession((s) => s.actAs);
  const { data } = useAdminUsers();
  const ban = useCatalogAction(adminApi.setBanned);
  const del = useCatalogAction(adminApi.setDeleted);
  const reset = useCatalogAction(adminApi.resetPassword);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [learning, setLearning] = useState<UserRow | null>(null);

  const shown = useMemo(() => (data ?? []).filter((u) => (!role || u.role === role) && (!q || normalize(`${u.name} ${u.email}`).includes(normalize(q)))), [data, q, role]);
  const status = (u: UserRow) => (u.deletedAt ? "deleted" : u.bannedAt ? "banned" : "active");

  const act = async (u: UserRow) => {
    let target;
    try { target = await api.actAs(u.id); } catch (err) { toast.error(errorText(e, err)); return; }
    actAs(target);
    router.push(u.role === "admin" ? "/admin" : u.role === "instructor" ? "/instructor" : "/dashboard");
  };

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-10 rounded-full ps-10" /></div>
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label={t("role")} className={selectClass}><option value="">{t("allRoles")}</option>{(["student", "instructor", "admin"] as const).map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</select>
      </div>
      {!data && <Skeleton className="h-64 rounded-3xl" />}
      {data && (
        <div className="relative overflow-x-auto rounded-3xl border bg-card shadow-card">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="border-b bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground"><tr>
              {(["user", "role", "status", "courses", "joined"] as const).map((k) => <th key={k} className="px-5 py-3 text-start font-semibold">{t(`cols.${k}`)}</th>)}<th className="px-5 py-3"><span className="sr-only">{t("actions")}</span></th></tr></thead>
            <tbody className="divide-y">
              {shown.map((u) => (
                <tr key={u.id} data-testid="user-row" data-email={u.email} className={cn(u.deletedAt && "bg-muted/40")}>
                  <td className="px-5 py-3"><span className="block font-semibold">{u.name}{u.id === me && <span className="ms-2 text-xs font-normal text-muted-foreground">({t("you")})</span>}</span><span className="text-xs text-muted-foreground" dir="ltr">{u.email}</span></td>
                  <td className="px-5 py-3"><Badge variant="secondary" className="rounded-md">{t(`roles.${u.role}`)}</Badge></td>
                  <td className="px-5 py-3"><Badge className={cn("rounded-md", status(u) === "active" ? "bg-success/15 text-success-ink" : status(u) === "banned" ? "bg-warning/15 text-warning-ink" : "bg-destructive/10 text-destructive-ink")}>{t(`status.${status(u)}`)}</Badge></td>
                  <td className="px-5 py-3 tabular-nums">{u.enrollments}</td>
                  <td className="px-5 py-3 text-muted-foreground">{formatDate(u.createdAt, locale)}</td>
                  <td className="px-5 py-3 text-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("actionsFor", { name: u.name })} />}><MoreHorizontal /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => setEditing(u)}><Pencil /> {t("edit")}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setLearning(u)}><UserCog /> {t("learningData")}</DropdownMenuItem>
                        {!u.deletedAt && <DropdownMenuItem onClick={() => act(u)} disabled={u.id === me}><Eye /> {t("actAs")}</DropdownMenuItem>}
                        <DropdownMenuItem onClick={async () => { await reset.run(u.id); toast.success(t(isHttpMode ? "toast.passwordResetEmailed" : "toast.passwordReset")); }}><KeyRound /> {t("resetPassword")}</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {!u.deletedAt && <DropdownMenuItem disabled={u.id === me} onClick={async () => { await ban.run(u.id, !u.bannedAt); toast.success(t(u.bannedAt ? "toast.unbanned" : "toast.banned")); }}><Ban /> {u.bannedAt ? t("unban") : t("ban")}</DropdownMenuItem>}
                        <DropdownMenuItem disabled={u.id === me} className={u.deletedAt ? "" : "text-destructive"} onClick={async () => { await del.run(u.id, !u.deletedAt); toast.success(t(u.deletedAt ? "toast.restored" : "toast.deleted")); }}>{u.deletedAt ? <RotateCcw /> : <Trash2 />} {u.deletedAt ? t("restore") : t("delete")}</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <EditUser key={editing.id} user={editing} onClose={() => setEditing(null)} />}
      {learning && <Learning key={learning.id} user={learning} onClose={() => setLearning(null)} />}
    </div>
  );
}
