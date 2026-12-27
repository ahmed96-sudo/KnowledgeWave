"use client";

import { useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "./theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api, isHttpMode } from "@/lib/api";
import { onAuthLost, onStillProcessing } from "@/lib/api/http/client";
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

/** While the server is still running a request we already sent (same key), show "Still processing…" instead of an error. */
function StillProcessingNotice() {
  const t = useTranslations("errors");
  useEffect(() => {
    let active = 0;
    onStillProcessing((on) => {
      active += on ? 1 : -1;
      if (active > 0) toast.loading(t("requestInProgress"), { id: "still-processing" });
      else toast.dismiss("still-processing");
    });
    return () => onStillProcessing(null);
  }, [t]);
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
/** The session check and the global "auth lost" handler can both fire for one event; one shared id keeps it to a single toast. */
const AUTH_TOAST = "auth-lost";

function SessionGuard() {
  const ready = useSessionReady();
  const t = useTranslations("errors");
  // Any API call rejected because the account was banned/deleted or the session expired signs the user out right away.
  useEffect(() => {
    onAuthLost((code) => {
      if (!useSession.getState().user) return;
      useSession.getState().signOut();
      toast.error(code === "banned" ? t("banned") : code === "gone" ? t("accountGone") : t("sessionExpired"), { id: AUTH_TOAST });
    });
    return () => onAuthLost(null);
  }, [t]);
  useEffect(() => {
    if (!ready) return;
    void (async () => {
      const { user, realUser, signIn, signOut, sync, exitActAs } = useSession.getState();
      const real = realUser ?? user;
      // http mode: a fresh browser has no stored user but may still have a valid session cookie (hint cookie present).
      if (!real && !(isHttpMode && document.cookie.includes("kw_session="))) return;
      let res;
      try { res = await api.checkSession(real?.id ?? ""); } catch { return; } // offline/5xx: keep what we have
      if (res.status !== "ok") {
        if (real) { signOut(); toast.error(res.status === "banned" ? t("banned") : res.status === "expired" ? t("sessionExpired") : t("accountGone"), { id: AUTH_TOAST }); }
        else signOut(); // stale hint cookie
        return;
      }
      if ("realUser" in res) { // http: one call answers for both identities
        if (realUser && !res.realUser) toast.error(t("accountGone")); // the acted-as user was banned/deleted meanwhile
        sync(res.user, res.realUser ?? null);
        return;
      }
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
          <StillProcessingNotice />
          <ResetCacheOnUserChange />
          {children}
          <Toaster position={dir === "rtl" ? "bottom-left" : "bottom-right"} richColors closeButton />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
