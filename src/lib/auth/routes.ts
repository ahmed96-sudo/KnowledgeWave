import { routing } from "@/i18n/routing";

export type Role = "student" | "instructor" | "admin";

export const SESSION_COOKIE = "kw_session";
/** Set to "admin" while an admin is acting as another user, so /admin stays reachable. */
export const ACTOR_COOKIE = "kw_actor";

/** Remove the leading `/en` or `/ar` from a pathname. */
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");
  if ((routing.locales as readonly string[]).includes(first)) {
    return "/" + rest.join("/");
  }
  return pathname;
}

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];
const STUDENT_PREFIXES = ["/dashboard", "/my-courses", "/learn", "/checkout", "/orders", "/certificates", "/wishlist", "/profile", "/notifications"];

const startsWithAny = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(p + "/"));

/**
 * Pure routing rule used by the proxy. Returns a locale-less path to redirect to, or null.
 * UX only: the Express API must enforce access on every request.
 * Note: the role cookie is only a hint. The real session is an httpOnly cookie that can't be read here,
 * so the backend sets the same hint cookies and /auth/me supplies the real role.
 */
export function resolveAuthRedirect(pathname: string, role: Role | null, actorIsAdmin = false): string | null {
  const path = stripLocale(pathname);

  if (startsWithAny(path, AUTH_PAGES)) return role ? "/dashboard" : null;

  const needsLogin =
    startsWithAny(path, STUDENT_PREFIXES) ||
    startsWithAny(path, ["/instructor"]) ||
    startsWithAny(path, ["/admin"]);
  if (needsLogin && !role) return `/login?next=${encodeURIComponent(path)}`;

  if (startsWithAny(path, ["/admin"]) && role !== "admin" && !actorIsAdmin) return "/";
  if (startsWithAny(path, ["/instructor"]) && role !== "instructor" && role !== "admin" && !actorIsAdmin) return "/";

  return null;
}
