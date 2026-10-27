import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/lib/schemas";
import { SESSION_COOKIE } from "@/lib/auth/routes";

type SessionState = {
  user: User | null;
  signIn: (user: User) => void;
  signOut: () => void;
};

/**
 * Mock session. Sets a small cookie the proxy reads for redirects.
 * Express replaces this with an httpOnly session cookie plus a `/me` call.
 */
const writeCookie = (value: string | null) => {
  if (typeof document === "undefined") return;
  document.cookie = value
    ? `${SESSION_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
    : `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
};

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      signIn: (user) => {
        writeCookie(user.role);
        set({ user });
      },
      signOut: () => {
        writeCookie(null);
        set({ user: null });
      },
    }),
    { name: "kw-session", skipHydration: true },
  ),
);
