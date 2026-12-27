# 03 · Authentication, roles and "act as"

## Roles

`student`, `instructor`, `admin` (`RoleSchema`). Registration offers student or instructor. Admins are created by seed data or by another admin.

| Role | Can open |
| --- | --- |
| guest | public pages, auth pages |
| student | student area (`/dashboard`, `/my-courses`, `/wishlist`, `/orders`, `/certificates`, `/profile`, `/notifications`), the player, checkout |
| instructor | the above + `/instructor/*` |
| admin | everything, including `/admin/*` |

`/dashboard` redirects an instructor to `/instructor` and an admin to `/admin`.

## The mock session

Two pieces work together:

1. **Zustand store** `src/stores/session.ts`, persisted to `localStorage` key `kw-session`. State: `user` (the effective user, who the app currently behaves as), `realUser` (the real admin while acting as someone else, otherwise `null`), plus `signIn`, `signOut`, `actAs`, `exitActAs`.
2. **Two small cookies** the proxy can read (server code cannot read localStorage):
   - `kw_session` = the role (`student` / `instructor` / `admin`)
   - `kw_actor` = `admin` while an admin is acting as another user

The readable role cookie is a **routing hint only**. With the real backend the session is an httpOnly cookie the proxy cannot read, so the backend sets the same `kw_session` / `kw_actor` hint cookies next to it, and `/auth/me` supplies the real role on every page load. The API checks every request itself; the proxy only saves a round trip.

## Route protection

`src/lib/auth/routes.ts` contains the pure rule `resolveAuthRedirect(pathname, role, actorIsAdmin)`; `src/proxy.ts` calls it for each request and redirects. It has unit tests (`routes.test.ts`).

- Auth pages (`/login`, `/register`, `/forgot-password`) redirect signed-in users to `/dashboard`.
- Protected pages redirect guests to `/login?next=<original path>`; after login the user lands back where they were going.
- `/admin` requires `role === "admin"` **or** `kw_actor === "admin"` (so an admin acting as a student can still reach the admin area).
- `/instructor` requires instructor or admin.
- Locale prefixes (`/en`, `/ar`) are stripped before checking and re-added when redirecting.

The component `RequireRole` (`components/shared/area-shell.tsx`) and `RequireUser` (`components/student/require-user.tsx`) are the second line of defence on the client: they wait for the persisted session and show a friendly state instead of a flash of forbidden content. **Both are UX only.** The Express API must enforce permissions on every request.

## Login, registration, passwords

- `api.login` looks up the account by email (case-insensitive, ignoring deleted accounts), compares the password, rejects banned accounts with `ApiError("banned")`.
- `api.register` rejects an existing email with `emailTaken`. Registering as an instructor also creates a public instructor profile (`uniqueSlug` of the name).
- `api.changePassword` verifies the current password.
- Mock mode only: passwords are stored in clear text in the browser's account registry (a demo). The real backend hashes them and sets an httpOnly session cookie; the client then keeps only a non-sensitive role hint cookie (`kw_session`, `kw_actor`) for the proxy's redirects. In http mode `GET /auth/me` rebuilds the session on every page load, and a banned, deleted or expired session is rejected on the next request (`lib/api/http/client.ts` → `onAuthLost`, `SessionGuard`).
- Password reset: `/reset-password?token=…` (link valid 10 minutes, single use). While acting as another user, changing the password changes the real admin's password (the form says so).
- `markSignOut()` (`lib/auth/signout-flag.ts`): set just before an intentional sign-out so a protected page doesn't bounce through `/login?next=…` while the app navigates home.

## Bans, deletions and role changes ("next page load")

`SessionGuard` (in `providers.tsx`) calls `api.checkSession` once per page load. The result:

- `gone` (account deleted) or `banned` → sign out, show a toast, go to login.
- `ok` → refresh the stored user, so an admin changing someone's role or name takes effect on their next load.

This is a deliberate product decision: moderation takes effect on the next page load, not in real time.

## Act as another user (admin only)

An admin can press "Act as this user" in the users table. `actAs(target)`:

- keeps the real admin in `realUser`, sets `user` to the target,
- sets `kw_session` to the target's role and `kw_actor=admin`.

While acting:

- the whole app behaves as the target (their courses, their learner data),
- `ActingBanner` (`components/admin/acting-banner.tsx`) shows a floating pill with an **Exit** button,
- `/admin` stays reachable (the proxy honours `kw_actor`),
- actions are written to the audit log as "admin, acting as X" (`changeContext()` in `lib/api/mock/context.ts`; the backend audits it itself), and are revertible.

`exitActAs` restores the admin.

## What the backend must replace

| Mock | Real backend |
| --- | --- |
| `kw_session` readable role cookie | httpOnly, Secure, SameSite session cookie holding only a session id |
| `useSession` as the source of truth | `GET /auth/me` on page load; the store only caches the result |
| Role checks inside `lib/api/*` | Middleware on every route |
| `kw_actor` cookie | Session field `actingAsUserId`, plus a non-sensitive `kw_actor` hint cookie for the proxy |
| Clear-text passwords | Hashed passwords, rate limiting, CSRF protection |

The full list, with endpoints and request/response shapes, is in `docs/API_CONTRACT.md`.
