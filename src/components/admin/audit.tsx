"use client";

import { useMemo, useState } from "react";
import { History, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, isHttpMode } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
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

const PAGE_SIZE = 20;

const pretty = (v: unknown) => (v === null || v === undefined ? "—" : JSON.stringify(v, null, 2));

export function AdminAudit() {
  const t = useTranslations("admin.audit");
  const te = useTranslations("errors");
  const locale = useLocale();
  const { data } = useAdminAudit();
  const revert = useCatalogAction(adminApi.revert, { handled: true });
  const [filters, setFilters] = useState({ entity: "", table: "", actor: "", page: 0 });
  const { entity, table, actor, page } = filters;
  // Changing a filter goes back to the first page.
  const pick = (patch: Partial<typeof filters>) => setFilters((f) => ({ ...f, page: 0, ...patch }));
  const [details, setDetails] = useState<AuditEntry | null>(null);
  const [conflict, setConflict] = useState<{ entry: AuditEntry; message?: string } | null>(null);
  const qc = useQueryClient();
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { dateStyle: "medium", timeStyle: "short" });
  const entities = useMemo(() => [...new Set((data ?? []).map((e) => e.entity))], [data]);
  const tables = useMemo(() => [...new Set((data ?? []).map((e) => e.table))].sort(), [data]);
  const actors = useMemo(() => [...new Set((data ?? []).map((e) => e.actorName))].sort(), [data]);
  // The API returns the whole log today; filtering and paging happen here (server paging can replace it when the log grows).
  const matching = (data ?? []).filter((e) => (!entity || e.entity === entity) && (!table || e.table === table) && (!actor || e.actorName === actor));
  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const shown = matching.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  const doRevert = async (e: AuditEntry, force = false) => {
    try { await revert.run(e.id, force); toast.success(t("toast.reverted")); setConflict(null); }
    catch (err) {
      if (err instanceof ApiError && err.code === "conflict") setConflict({ entry: e, message: err.info.message }); // the server says WHY (changed since, or something still depends on it)
      else if (err instanceof ApiError && err.code === "invalid") { toast.error(t("alreadyReverted")); void qc.invalidateQueries(); }
      else toast.error(errorText(te, err));
    }
  };

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <div className="flex flex-wrap gap-3">
        <select value={entity} onChange={(e) => pick({ entity: e.target.value })} aria-label={t("filter")} className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25"><option value="">{t("allEntities")}</option>{entities.map((e) => <option key={e} value={e}>{e}</option>)}</select>
        <select value={table} onChange={(e) => pick({ table: e.target.value })} aria-label={t("filterTable")} className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25"><option value="">{t("allTables")}</option>{tables.map((x) => <option key={x} value={x}>{x}</option>)}</select>
        <select value={actor} onChange={(e) => pick({ actor: e.target.value })} aria-label={t("filterActor")} className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25"><option value="">{t("allActors")}</option>{actors.map((x) => <option key={x} value={x}>{x}</option>)}</select>
      </div>
      {!data && <Skeleton className="h-48 rounded-3xl" />}
      {data && matching.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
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
      {matching.length > PAGE_SIZE && (
        <nav aria-label={t("pagination")} className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" className="rounded-full" disabled={current === 0} onClick={() => setFilters((f) => ({ ...f, page: current - 1 }))}>{t("previousPage")}</Button>
          <span className="text-sm text-muted-foreground" aria-live="polite">{t("pageOf", { page: current + 1, pages: pageCount })}</span>
          <Button variant="outline" size="sm" className="rounded-full" disabled={current >= pageCount - 1} onClick={() => setFilters((f) => ({ ...f, page: current + 1 }))}>{t("nextPage")}</Button>
        </nav>
      )}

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
