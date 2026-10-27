"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useSession, useSessionReady } from "@/stores/session";
import { recentlySignedOut } from "@/lib/auth/signout-flag";
import { Skeleton } from "@/components/ui/skeleton";

/** Waits for the persisted session, then renders children only for a signed-in user (proxy handles the hard redirect). */
export function RequireUser({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const ready = useSessionReady();
  const user = useSession((s) => s.user);
  const router = useRouter();

  useEffect(() => {
    if (ready && !user && !recentlySignedOut()) router.replace(`/login?next=${encodeURIComponent(window.location.pathname.replace(/^\/(en|ar)/, ""))}`);
  }, [ready, user, router]);

  if (!ready || !user) return <>{fallback ?? <div className="container-page space-y-4 py-12"><Skeleton className="h-10 w-64" /><Skeleton className="h-48 w-full rounded-3xl" /></div>}</>;
  return <>{children}</>;
}
