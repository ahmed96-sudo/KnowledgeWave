"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { instructorApi } from "@/lib/api/instructor";
import { useCatalogAction, useInstructorQuestions } from "@/lib/api/instructor-hooks";
import { formatDate, pick } from "@/lib/format";
import { useSession } from "@/stores/session";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

type Filter = "open" | "answered" | "all";

export function InstructorQuestions() {
  const t = useTranslations("instructor.questions");
  const locale = useLocale();
  const user = useSession((s) => s.user);
  const realUser = useSession((s) => s.realUser);
  const { data } = useInstructorQuestions();
  const answer = useCatalogAction(instructorApi.answer);
  const resolve = useCatalogAction(instructorApi.setResolved);
  const [filter, setFilter] = useState<Filter>("open");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const isOpen = (q: NonNullable<typeof data>[number]) => !q.resolved && q.replies.every((r) => r.role === "student");
  const shown = (data ?? []).filter((q) => (filter === "all" ? true : filter === "open" ? isOpen(q) : !isOpen(q)));

  const send = async (id: string) => {
    const text = drafts[id]?.trim();
    if (!text || !user) return;
    await answer.run(id, user.name.split(" ")[0], (realUser ?? user).role === "admin" ? "admin" : "instructor", text);
    setDrafts((d) => ({ ...d, [id]: "" }));
    toast.success(t("sent"));
  };

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList className="h-10 rounded-full p-1">{(["open", "answered", "all"] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-full px-4">{t(`tabs.${k}`)}</TabsTrigger>)}</TabsList>
      </Tabs>
      {!data && <Skeleton className="h-40 rounded-3xl" />}
      {data && shown.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      <ul className="space-y-4">
        {shown.map((q) => (
          <li key={q.id} className="space-y-4 rounded-3xl border bg-card p-5 shadow-card" data-testid="question">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="text-xs font-semibold text-primary">{pick(q.courseTitle, locale)}{q.lessonTitle ? ` · ${pick(q.lessonTitle, locale)}` : ""}</p>
                <p className="mt-1 font-semibold">{q.author} <span className="text-xs font-normal text-muted-foreground">· {formatDate(q.at, locale)}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{q.text}</p></div>
              <Button variant={q.resolved ? "secondary" : "outline"} size="sm" className="rounded-full" onClick={() => resolve.run(q.id, !q.resolved)}><CheckCircle2 className={cn(q.resolved && "text-success-ink")} /> {q.resolved ? t("resolved") : t("markResolved")}</Button>
            </div>
            {q.replies.map((r) => <p key={r.id} className={cn("ms-6 rounded-2xl p-3 text-sm", r.role === "student" ? "bg-muted/50" : "bg-brand-soft")}><span className="font-semibold">{r.role === "student" ? r.author : t("you")}: </span>{r.text}</p>)}
            <div className="flex gap-2"><Textarea rows={2} value={drafts[q.id] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))} placeholder={t("replyPlaceholder")} aria-label={t("replyPlaceholder")} />
              <Button className="self-end rounded-full" disabled={!drafts[q.id]?.trim()} onClick={() => send(q.id)}><Send /> {t("reply")}</Button></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
