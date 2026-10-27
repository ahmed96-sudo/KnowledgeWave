"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { useSession } from "@/stores/session";
import { useCart } from "@/stores/cart";
import { usePrefs } from "@/stores/prefs";

/** Persisted stores skip SSR hydration; rehydrate once on the client to avoid mismatches. */
function StoreHydration() {
  useEffect(() => {
    void useSession.persist.rehydrate();
    void useCart.persist.rehydrate();
    void usePrefs.persist.rehydrate();
  }, []);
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
          {children}
          <Toaster position={dir === "rtl" ? "bottom-left" : "bottom-right"} richColors closeButton />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
