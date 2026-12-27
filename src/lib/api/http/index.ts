import type { ContactInput, LoginInput, RegisterInput, User } from "@/lib/schemas";
import { ApiError } from "../errors";
import { http } from "./client";
import { httpCatalog } from "./catalog";

/** Auth (Phase 1) and the public catalog (Phase 2). */
export const httpApi = {
  ...httpCatalog,
  login: (input: LoginInput) => http<User>("POST", "/auth/login", input),
  register: (input: RegisterInput) => http<User>("POST", "/auth/register", input),
  logout: () => http("POST", "/auth/logout"),
  /** Guests have no account to scope an idempotency key to; the API rate limits and drops duplicate messages instead. */
  sendContact: (input: ContactInput) => http("POST", "/contact", input),
  subscribe: (email: string) => http("POST", "/newsletter", { email }),
  validateCoupon: (code: string) => http<{ code: string; percent: number }>("POST", "/coupons/validate", { code }),
  forgotPassword: (email: string) => http("POST", "/auth/forgot-password", { email }),
  resetPassword: (token: string, next: string) => http("POST", "/auth/reset-password", { token, next }),
  /** The first argument (a user id) is ignored: the session cookie says who is calling. */
  changePassword: (userId: string, current: string, next: string) => { void userId; return http("POST", "/auth/change-password", { current, next }); },
  /** Maps `GET /auth/me` onto the union the SessionGuard already understands. `realUser` is set while an admin is acting. */
  async checkSession(userId: string): Promise<{ status: "ok"; user: User; realUser: User | null } | { status: "gone" | "banned" | "expired" }> {
    void userId;
    try {
      const res = await http<{ status: "ok"; user: User; realUser: User | null }>("GET", "/auth/me");
      return { status: "ok", user: res.user, realUser: res.realUser };
    } catch (err) {
      if (err instanceof ApiError && (err.code === "banned" || err.code === "gone")) return { status: err.code };
      // no valid session (expired, or ended by a ban/password change): not the same as a deleted account
      if (err instanceof ApiError && err.code === "unauthenticated") return { status: "expired" };
      throw err;
    }
  },
  actAs: (userId: string) => http<User>("POST", "/admin/act-as", { userId }),
  exitActAs: () => http<User>("POST", "/admin/act-as/exit").then(() => undefined),
};
