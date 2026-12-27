"use client";

import { useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { studentApi } from "@/lib/api/student";
import { useIdempotencyKey } from "@/lib/api/use-idempotency-key";
import { useSession } from "@/stores/session";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function QaPanel({ slug, lessonId }: { slug: string; lessonId: string }) {
  const t = useTranslations("player.qa");
  const locale = useLocale();
  const qc = useQueryClient();
  const user = useSession((s) => s.user);
  const key = ["qa", slug, lessonId];
  const { data } = useQuery({ queryKey: key, queryFn: () => studentApi.getQa(slug, lessonId) });
  const [question, setQuestion] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const name = user?.name.split(" ")[0] ?? "";
  const askKey = useIdempotencyKey();
  const replyKey = useIdempotencyKey();
  const posting = useRef(false); // one post at a time: a double click must not create two threads

  const ask = async () => {
    if (!question.trim() || posting.current) return;
    posting.current = true;
    try {
      await studentApi.askQuestion(slug, lessonId, name, question.trim(), { idempotencyKey: askKey.key() });
      setQuestion("");
      toast.success(t("posted"));
      void refresh();
    } finally {
      askKey.reset();
      posting.current = false;
    }
  };
  const send = async (id: string) => {
    if (!reply.trim() || !user || posting.current) return;
    posting.current = true;
    try {
      await studentApi.replyToQuestion(id, name, user.role, reply.trim(), { idempotencyKey: replyKey.key() });
      setReply(""); setReplyTo(null);
      void refresh();
    } finally {
      replyKey.reset();
      posting.current = false;
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Textarea value={question} onChange={(e) => { setQuestion(e.target.value); askKey.reset(); }} rows={3} placeholder={t("placeholder")} aria-label={t("label")} />
        <Button className="rounded-full" onClick={ask} disabled={!question.trim()}><Send /> {t("ask")}</Button>
      </div>
      {!data && <Skeleton className="h-24 rounded-2xl" />}
      {data?.length === 0 && <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p>}
      <ul className="space-y-4">
        {data?.map((th) => (
          <li key={th.id} className="space-y-3 rounded-2xl border bg-card p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">{th.author[0]}</span>
              <div className="min-w-0 flex-1"><p className="text-sm"><span className="font-semibold">{th.author}</span> <span className="text-xs text-muted-foreground">· {formatDate(th.at, locale)}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{th.text}</p></div>
            </div>
            {th.replies.map((r) => (
              <div key={r.id} className={cn("ms-12 flex gap-3 rounded-xl p-3 text-sm", r.role !== "student" ? "bg-brand-soft" : "bg-muted/50")}>
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0"><p><span className="font-semibold">{r.role === "instructor" ? t("instructor") : r.author}</span> <span className="text-xs text-muted-foreground">· {formatDate(r.at, locale)}</span></p><p className="mt-1 whitespace-pre-wrap break-words">{r.text}</p></div>
              </div>
            ))}
            {replyTo === th.id ? (
              <form className="ms-12 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(th.id); }}>
                <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t("replyPlaceholder")} aria-label={t("replyPlaceholder")} autoFocus className="h-10" />
                <Button type="submit" size="sm" className="h-10 rounded-full" disabled={!reply.trim()}>{t("send")}</Button>
              </form>
            ) : <Button variant="ghost" size="sm" className="ms-12 rounded-full text-primary" onClick={() => { setReplyTo(th.id); setReply(""); }}>{t("reply")}</Button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
