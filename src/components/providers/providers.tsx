"use client";

import { useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "./theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useSession, useSessionReady } from "@/stores/session";
import { useCart } from "@/stores/cart";
import { usePrefs } from "@/stores/prefs";

/** Persisted stores skip SSR hydration; rehydrate once on the client to avoid mismatches. */
function StoreHydration() {
  useEffect(() => {
    void useSession.persist.rehydrate();
    document.body.dataset.hydrated = "true"; // lets end-to-end tests wait until React is interactive
    void useCart.persist.rehydrate();
    void usePrefs.persist.rehydrate();
  }, []);
  return null;
}

/** Cached data can differ per viewer (drafts, enrollments), so drop it when the signed-in user changes. */
function ResetCacheOnUserChange() {
  const qc = useQueryClient();
  const id = useSession((s) => s.user?.id);
  const prev = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (prev.current !== undefined && prev.current !== id) qc.clear();
    prev.current = id ?? "";
  }, [id, qc]);
  return null;
}

/**
 * Runs once per page load after the session is restored: a banned or deleted account is signed out,
 * and role/name changes made by an admin are picked up. This is how "bans apply on the next page load" works.
 */
function SessionGuard() {
  const ready = useSessionReady();
  const t = useTranslations("errors");
  useEffect(() => {
    if (!ready) return;
    void (async () => {
      const { user, realUser, signIn, signOut, exitActAs } = useSession.getState();
      const real = realUser ?? user;
      if (!real) return;
      const res = await api.checkSession(real.id);
      if (res.status !== "ok") { signOut(); toast.error(res.status === "banned" ? t("banned") : t("accountGone")); return; }
      if (realUser && user) {
        const target = await api.checkSession(user.id);
        if (target.status === "gone") { exitActAs(); toast.error(t("accountGone")); }
        return;
      }
      if (JSON.stringify(res.user) !== JSON.stringify(user)) signIn(res.user);
    })();
  }, [ready, t]);
  return null;
}

export function Providers({ children, dir }: { children: React.ReactNode; dir: "ltr" | "rtl" }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 } } }),
  );
  return (
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <StoreHydration />
          <SessionGuard />
          <ResetCacheOnUserChange />
          {children}
          <Toaster position={dir === "rtl" ? "bottom-left" : "bottom-right"} richColors closeButton />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
