"use client";

import { useMemo, useState } from "react";
import { History, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, isHttpMode } from "@/lib/api";
import { errorKey } from "@/lib/api/errors";
import { useAdminAudit } from "@/lib/api/admin-hooks";
import { useCatalogAction } from "@/lib/api/instructor-hooks";
import type { AuditEntry } from "@/lib/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

const tone: Record<AuditEntry["action"], string> = {
  create: "bg-success/15 text-success-ink", update: "bg-primary/10 text-primary", delete: "bg-destructive/10 text-destructive-ink", restore: "bg-success/15 text-success-ink",
  revert: "bg-warning/15 text-warning-ink", refund: "bg-warning/15 text-warning-ink", ban: "bg-destructive/10 text-destructive-ink", unban: "bg-success/15 text-success-ink",
};

const pretty = (v: unknown) => (v === null || v === undefined ? "—" : JSON.stringify(v, null, 2));

export function AdminAudit() {
  const t = useTranslations("admin.audit");
  const te = useTranslations("errors");
  const locale = useLocale();
  const { data } = useAdminAudit();
  const revert = useCatalogAction(adminApi.revert, { handled: true });
  const [entity, setEntity] = useState("");
  const [details, setDetails] = useState<AuditEntry | null>(null);
  const [conflict, setConflict] = useState<{ entry: AuditEntry; message?: string } | null>(null);
  const qc = useQueryClient();
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  const entities = useMemo(() => [...new Set((data ?? []).map((e) => e.entity))], [data]);
  const shown = (data ?? []).filter((e) => !entity || e.entity === entity);

  const doRevert = async (e: AuditEntry, force = false) => {
    try { await revert.run(e.id, force); toast.success(t("toast.reverted")); setConflict(null); }
    catch (err) {
      if (err instanceof ApiError && err.code === "conflict") setConflict({ entry: e, message: err.info.message }); // the server says WHY (changed since, or something still depends on it)
      else if (err instanceof ApiError && err.code === "invalid") { toast.error(t("alreadyReverted")); void qc.invalidateQueries(); }
      else toast.error(te(errorKey(err)));
    }
  };

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <select value={entity} onChange={(e) => setEntity(e.target.value)} aria-label={t("filter")} className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25"><option value="">{t("allEntities")}</option>{entities.map((e) => <option key={e} value={e}>{e}</option>)}</select>
      {!data && <Skeleton className="h-48 rounded-3xl" />}
      {data && shown.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      <ul className="space-y-3">
        {shown.map((e) => (
          <li key={e.id} data-testid="audit-row" data-action={e.action} className={cn("flex flex-wrap items-center gap-3 rounded-3xl border bg-card p-4 shadow-card", e.revertedBy && "bg-muted/40")}>
            <Badge className={cn("rounded-md capitalize", tone[e.action])}>{e.action}</Badge>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{e.summary}</p>
              <p className="text-xs text-muted-foreground">{fmt.format(new Date(e.at))} · {e.actorName}{e.actingAs ? ` ${t("actingAs", { name: e.actingAs.name })}` : ""} · {e.entity}</p>
            </div>
            {e.revertedBy && <Badge variant="secondary" className="rounded-md">{t("reverted")}</Badge>}
            <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setDetails(e)}><History /> {t("details")}</Button>
            {!e.revertedBy && <Button size="sm" variant="outline" className="rounded-full" disabled={revert.isPending} onClick={() => doRevert(e)}><Undo2 /> {e.action === "revert" ? t("redo") : t("revert")}</Button>}
          </li>
        ))}
      </ul>

      <Dialog open={!!details} onOpenChange={(o) => !o && setDetails(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{details?.summary}</DialogTitle><DialogDescription dir="ltr">{details?.table} / {details?.key}</DialogDescription></DialogHeader>
          <div className="grid gap-3 md:grid-cols-2" dir="ltr">
            {(["before", "after"] as const).map((k) => <div key={k}><p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t(k)}</p><pre className="max-h-80 overflow-auto rounded-2xl bg-muted p-3 text-xs">{pretty(details?.[k])}</pre></div>)}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!conflict} onOpenChange={(o) => !o && setConflict(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("conflictTitle")}</DialogTitle><DialogDescription>{t("conflictBody")}{isHttpMode && conflict?.message ? ` ${conflict.message}` : ""}</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" className="rounded-full" onClick={() => setConflict(null)}>{t("cancel")}</Button><Button variant="destructive" className="rounded-full" onClick={() => conflict && doRevert(conflict.entry, true)}>{t("revertAnyway")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
