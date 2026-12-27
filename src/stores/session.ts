import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/lib/schemas";
import { ACTOR_COOKIE, SESSION_COOKIE } from "@/lib/auth/routes";

type SessionState = {
  /** The effective user: whoever the app currently behaves as. */
  user: User | null;
  /** The real signed-in admin while "acting as" another user, otherwise null. */
  realUser: User | null;
  signIn: (user: User) => void;
  signOut: () => void;
  /** Replace both users from `GET /auth/me` (http mode): the server is the source of truth. */
  sync: (user: User, realUser: User | null) => void;
  actAs: (target: User) => void;
  exitActAs: () => void;
};

/**
 * Client copy of the session. Writes the small hint cookies the proxy reads for redirects (the backend sets them too).
 * In http mode the real session is the httpOnly cookie and `GET /auth/me` overwrites this on every page load.
 */
const writeCookie = (name: string, value: string | null) => {
  if (typeof document === "undefined") return;
  document.cookie = value
    ? `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
    : `${name}=; path=/; max-age=0; SameSite=Lax`;
};

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      user: null,
      realUser: null,
      signIn: (user) => {
        // Refreshing the same account (e.g. after a profile edit) must not drop an active act-as.
        const real = get().realUser;
        writeCookie(SESSION_COOKIE, user.role);
        writeCookie(ACTOR_COOKIE, real ? "admin" : null);
        set({ user });
      },
      signOut: () => {
        writeCookie(SESSION_COOKIE, null);
        writeCookie(ACTOR_COOKIE, null);
        set({ user: null, realUser: null });
      },
      sync: (user, realUser) => {
        writeCookie(SESSION_COOKIE, user.role);
        writeCookie(ACTOR_COOKIE, realUser ? "admin" : null);
        set({ user, realUser });
      },
      actAs: (target) => {
        const real = get().realUser ?? get().user;
        if (!real || real.role !== "admin") return;
        writeCookie(SESSION_COOKIE, target.role);
        writeCookie(ACTOR_COOKIE, "admin");
        set({ realUser: real, user: target });
      },
      exitActAs: () => {
        const real = get().realUser;
        if (!real) return;
        writeCookie(SESSION_COOKIE, real.role);
        writeCookie(ACTOR_COOKIE, null);
        set({ user: real, realUser: null });
      },
    }),
    { name: "kw-session", skipHydration: true },
  ),
);

/** True once the persisted session has been read from localStorage (it rehydrates after first render). */
export const useSessionReady = () =>
  useSyncExternalStore(
    (cb) => useSession.persist.onFinishHydration(cb),
    () => useSession.persist.hasHydrated(),
    () => false,
  );
