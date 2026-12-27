"use client";

import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flame, Trophy, Award } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { createElement } from "react";
import { toast } from "sonner";
import { studentApi } from "./student";
import { errorText } from "./errors";
import { useSession } from "@/stores/session";
import { BADGES, computeStats } from "@/lib/learning/gamification";
import type { Effects } from "@/lib/learning/actions";
import { pick } from "@/lib/format";
import { useRouter } from "@/i18n/navigation";

export const userDataKey = (userId: string | undefined) => ["userData", userId] as const;

/** The signed-in learner's whole record (progress, orders, notes…). Disabled until a session exists. */
export function useUserData() {
  const user = useSession((s) => s.user);
  const query = useQuery({ queryKey: userDataKey(user?.id), queryFn: () => studentApi.getData(user!.id), enabled: !!user });
  const stats = useMemo(() => (query.data ? computeStats(query.data) : undefined), [query.data]);
  return { ...query, stats, user };
}

/**
 * The quiz questions (no answers). The server only serves them once every lesson is done, so pass `enabled` = "course complete".
 * `questions` is empty when the course has no quiz.
 */
export function useQuiz(slug: string, enabled = true) {
  const user = useSession((s) => s.user);
  return useQuery({ queryKey: ["quiz", user?.id, slug], queryFn: () => studentApi.getQuiz(slug), enabled: enabled && !!user });
}

/** Toasts for XP, level-ups, badges and certificates returned by the API. */
export function useEffectToasts() {
  const t = useTranslations("gamification");
  const locale = useLocale();
  const router = useRouter();
  return useCallback((fx?: Partial<Effects> & { certificateId?: string }) => {
    if (!fx) return;
    if (fx.xpGained && fx.xpGained > 0) toast.success(t("xp", { amount: fx.xpGained }), { icon: createElement(Trophy, { className: "size-4" }) });
    if (fx.levelUp) toast(t("levelUp", { level: fx.levelUp }), { icon: createElement(Flame, { className: "size-4 text-warning" }), duration: 6000 });
    for (const id of fx.newBadges ?? []) {
      const b = BADGES.find((x) => x.id === id);
      if (b) toast(t("badgeUnlocked", { name: pick(b.name, locale) }), { description: pick(b.description, locale), icon: createElement(Award, { className: "size-4 text-primary" }), duration: 6000 });
    }
    if (fx.certificateId) {
      const id = fx.certificateId;
      toast.success(t("certificateEarned"), { duration: 8000, action: { label: t("viewCertificate"), onClick: () => router.push(`/certificates/${id}`) } });
    }
  }, [t, locale, router]);
}

type Fx = Partial<Effects> & { certificateId?: string };
const effectsOf = (res: unknown): Fx | undefined => {
  if (!res || typeof res !== "object") return undefined;
  const r = res as { effects?: Fx } & Fx;
  return r.effects ?? (typeof r.xpGained === "number" ? r : undefined);
};

/**
 * Wraps a studentApi function: injects the user id, refreshes cached data after success and shows
 * effect toasts. `silent` skips both (used for the player's frequent progress saves).
 */
export function useAction<A extends unknown[], R>(fn: (userId: string, ...args: A) => Promise<R>, opts: { silent?: boolean; handled?: boolean } = {}) {
  const qc = useQueryClient();
  const user = useSession((s) => s.user);
  const showEffects = useEffectToasts();
  const e = useTranslations("errors");
  const m = useMutation({
    mutationFn: (args: A) => {
      if (!user) throw new Error("Not signed in");
      return fn(user.id, ...args);
    },
    // Failures toast unless the caller shows its own message (`handled`) or it is a background save (`silent`).
    onError: (err) => { if (!opts.silent && !opts.handled) toast.error(errorText(e, err)); },
    onSuccess: (res) => {
      if (opts.silent) return;
      void qc.invalidateQueries({ queryKey: ["userData"] });
      showEffects(effectsOf(res));
    },
  });
  return { run: (...args: A) => m.mutateAsync(args), isPending: m.isPending, error: m.error };
}
