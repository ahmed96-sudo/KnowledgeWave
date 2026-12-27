# 10 · Admin area

Routes: `src/app/[locale]/(site)/(admin)/admin/…`. Components: `src/components/admin/`. API: `adminApi` (façade `src/lib/api/admin.ts`; implementations in `lib/api/mock/admin.ts` and `lib/api/http/admin.ts`) and `admin-hooks.ts`.

Access: role `admin`, or any user while the `kw_actor=admin` cookie is set (an admin acting as someone else). Every function in `adminApi` begins with `ctx()`, which throws `ApiError("forbidden")` unless the **real** signed-in user is an admin. (A backend must repeat this check on every admin endpoint.)

`admin-shell.tsx` provides the sidebar: Overview, Users, Courses, Orders, Reviews, Categories, Coupons, Audit log.

## Pages

| URL | Component | Capabilities |
| --- | --- | --- |
| `/admin` | `overview.tsx` | Platform totals (users by role, courses by status, enrollments, 30-day revenue, orders), a 30-day chart, recent audit entries |
| `/admin/users` | `users.tsx` | Search + role filter; edit name/email/role; ban/unban; reset password; soft delete / restore; "Act as"; Learning data dialog |
| `/admin/courses` | `courses.tsx` | All courses incl. drafts; feature/unfeature; open in the builder; **Deleted** tab with restore |
| `/admin/courses/[slug]/edit` | `course-builder.tsx` | The same builder instructors use, with an owner-instructor field |
| `/admin/orders` | `orders-reviews.tsx` (`AdminOrders`) | All orders from all learners; refund |
| `/admin/reviews` | `orders-reviews.tsx` (`AdminReviews`) | Every review including hidden ones; hide/restore |
| `/admin/categories` | `categories-coupons.tsx` (`AdminCategories`) | Create/edit/delete/restore categories (bilingual name and description, icon) |
| `/admin/coupons` | `categories-coupons.tsx` (`AdminCoupons`) | Create/edit percent/activate/delete/restore coupons |
| `/admin/audit` | `audit.tsx` | The change history with revert/redo |

## Users

- **Edit**: name, email, role. Changing a role takes effect on that user's next page load (`SessionGuard`). Promoting someone to instructor creates their public instructor profile. An admin cannot demote themselves (`forbidden`).
- **Ban / unban**: sets `bannedAt`. A banned user cannot log in (`ApiError("banned")`) and an active session is ended on the next page load. An admin cannot ban or delete themselves.
- **Reset password**: sets the account password back to the demo password (a real backend would send a reset email or generate a one-time password).
- **Delete / restore**: soft (`deletedAt`). Deleted accounts cannot log in and disappear from "students" lists, but are restorable.
- **Learning data dialog**: for one learner: list their courses with progress, enroll them in a course, remove an enrollment, reset progress (clears lesson progress, certificate, quiz attempts and notes for that course), and list/refund their orders.
- **Act as**: see `03-auth-and-roles.md`. `actAs(toUser(account))`, then a redirect to that user's home area.

## Orders and reviews

- Refund: `status → "refunded"`, enrollment removed unless another paid order covers the course (fails with `invalid` if already refunded).
- Hiding a review writes `hiddenReviews[reviewId] = true`; the review disappears from the course page and rating lists, and restoring brings it back. Review ids look like `user:<userId>:<courseSlug>` for learner-written reviews.

## The audit log (`audit.tsx`)

Each row: action badge (create / update / delete / restore / revert / refund / ban / unban), summary, time, actor (plus "acting as X" when applicable), entity. Buttons:

- **Details**: a dialog with the before and after JSON, side by side.
- **Revert**: restores the entry's `before`. If the same record changed since, the call fails with `conflict` and a dialog asks whether to **Revert anyway** (force).
- **Redo**: on a revert entry, the button reads "Redo" and reverts the revert.
- Filter by entity type. Reverted entries are dimmed and labelled.

Everything that changes data in this area goes through `commitChange`, so everything is in the log and everything can be undone. The mechanism is explained in `02-data-layer.md` §6.

## Acting banner (`acting-banner.tsx`)

A floating pill (bottom of the screen, `role="status"`) visible whenever `realUser` is set. It shows who you are acting as and an Exit button. It is mounted in the locale layout so it appears on every page, including the immersive player.

## Hooks pattern

- Reads: `useAdminUsers()`, `useAdminCourses()`, `useAdminOrders()`, … each keyed by the real admin's id.
- Writes: `useCatalogAction(adminApi.someFunction)` runs the call and invalidates **all** queries, so every list and counter refreshes at once.

## Data that stays demo

Overview revenue and enrollment charts blend real enrollments in this browser with the deterministic demo baseline (`lib/analytics.ts`). A backend replaces them with aggregate queries.
