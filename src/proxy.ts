import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { ACTOR_COOKIE, SESSION_COOKIE, resolveAuthRedirect, type Role } from "@/lib/auth/routes";

const intl = createMiddleware(routing);
const ROLES: Role[] = ["student", "instructor", "admin"];

export default function proxy(request: NextRequest) {
  const response = intl(request);

  const cookie = request.cookies.get(SESSION_COOKIE)?.value as Role | undefined;
  const role = cookie && ROLES.includes(cookie) ? cookie : null;
  const actorIsAdmin = request.cookies.get(ACTOR_COOKIE)?.value === "admin";
  const target = resolveAuthRedirect(request.nextUrl.pathname, role, actorIsAdmin);

  if (target) {
    // Keep the user's current locale when redirecting.
    const locale = request.nextUrl.pathname.split("/")[1];
    const prefix = (routing.locales as readonly string[]).includes(locale) ? locale : routing.defaultLocale;
    return NextResponse.redirect(new URL(`/${prefix}${target}`, request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
