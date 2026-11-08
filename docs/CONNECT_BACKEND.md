# Connecting the frontend to the real backend

**Audience:** a Claude session (or engineer) continuing the KnowledgeWave **frontend** after the Express backend exists.
**Read first:** `docs/BACKEND_SPEC.md` (the API contract the backend implements) and `docs/01-architecture.md`, `docs/02-data-layer.md`, `docs/03-auth-and-roles.md`. Also read `AGENTS.md`: this is Next.js 16, which differs from older versions (`proxy.ts` replaced `middleware.ts`).
**Goal:** replace the in-browser mock with HTTP calls to the backend **without changing the UI**. The app was designed for this: every component talks only to `src/lib/api/*`, and those functions are `async` and return plain typed data.

---

## 1. Strategy: keep both, switch by environment variable

Do **not** delete the mock. Keep it so that (a) the portfolio demo can still be deployed without a backend, (b) the existing unit tests keep working, (c) you can compare behaviour.

```
src/lib/api/
  index.ts          ← public façade: `api` (unchanged exports and signatures)
  student.ts        ← `studentApi`
  instructor.ts     ← `instructorApi`
  admin.ts          ← `adminApi`
  mock/             ← NEW: move the current implementations here (git mv), unchanged
  http/             ← NEW: fetch-based implementations with the same exported shapes
  http/client.ts    ← NEW: the fetch wrapper (§2)
```

Each façade file becomes a few lines:

```ts
import { mockApi } from "./mock";
import { httpApi } from "./http";
export const api = process.env.NEXT_PUBLIC_API_MODE === "http" ? httpApi : mockApi;
```

Rules while doing this:

1. **Keep every exported name and function signature.** Hooks (`student-hooks.ts`, `instructor-hooks.ts`, `admin-hooks.ts`, `hooks.ts`) and components import them. Parameters that the server now derives from the session (such as the `userId` first argument of `studentApi.*`) stay in the signature and are simply ignored by the http implementation. That avoids touching `useAction`.
2. `ApiError` stays the same class with the same `code` strings (the backend returns them, see BACKEND_SPEC §2.3). Components such as `login-form.tsx`, `register-form.tsx`, `checkout-page.tsx`, `audit.tsx` and `profile-page.tsx` branch on `err.code`.
3. Switch with `NEXT_PUBLIC_API_MODE=http` (default `mock`). Add it to `.env.example`.

## 2. The HTTP client and same-origin cookies

**Use a Next rewrite so the browser only ever talks to the Next origin.** Cookies then become first-party and no CORS is needed:

```ts
// next.config.ts
async rewrites() {
  return process.env.NEXT_PUBLIC_API_MODE === "http"
    ? [{ source: "/api/v1/:path*", destination: `${process.env.API_ORIGIN}/api/v1/:path*` }]
    : [];
}
```

(`API_ORIGIN` = e.g. `http://localhost:4000`. The proxy matcher in `src/proxy.ts` already excludes `/api`.)

`http/client.ts`:

```ts
export async function http<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    method,
    credentials: "same-origin",
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" ? { "X-Requested-With": "fetch" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error?.code ?? "invalid");   // keep the same ApiError class
  return json as T;
}
```

Notes: build query strings for `GET /courses` (arrays → comma lists); validate responses with the existing Zod schemas in development (`CourseSchema.parse`) to catch contract drift early; TanStack Query already handles caching and retries; consider `retry: false` for 4xx.

---

## 3. Authentication, session and the proxy (the most important change)

### Today (mock)

- `src/stores/session.ts` stores `user`/`realUser` in `localStorage` and writes two readable cookies: `kw_session=<role>` and `kw_actor=admin`.
- `src/proxy.ts` reads `kw_session` to decide redirects (`resolveAuthRedirect`).
- `SessionGuard` (in `components/providers/providers.tsx`) calls `api.checkSession(userId)` once per page load.

### After

| Concern | Change |
| --- | --- |
| Source of truth | The **httpOnly session cookie** set by the backend. `useSession` becomes a cache of `GET /auth/me`. |
| Login/register | `api.login`/`api.register` call `POST /auth/login|register`; the backend sets the session cookie. The existing `signIn(user)` call in the forms still stores the returned `User` in the store. |
| Readable role cookies | The backend sets `kw_session=<role>` and `kw_actor` (non-sensitive hints) in the same responses (BACKEND_SPEC §2.1), **or** the store keeps writing them in `signIn/actAs/exitActAs/signOut` exactly as today. The simplest path: **leave `session.ts` writing them**, since the proxy only needs them for redirects. Remove them only if you change the proxy. |
| Proxy | Two options. **A (minimal):** leave `proxy.ts` and `routes.ts` untouched; the hint cookies keep working; the API is the real gate. **B (stricter):** the proxy only checks that the session cookie exists, and role gating moves to the client guards (`RequireRole`, `RequireUser`) + the API. Option A is recommended; the API already returns `403` for anything forbidden. |
| `SessionGuard` | `api.checkSession(id)` → `GET /auth/me`. Map: 200 → `{ status: "ok", user }`; `403 banned` → `{ status: "banned" }`; `401 gone` / `401 unauthenticated` → `{ status: "gone" }`. Keep returning the same union type so `providers.tsx` is unchanged. The guard calls it with the real admin's id and, while acting, a second time with the target's id; in http mode answer the second call from the same `/auth/me` response (the backend clears `actingAsUserId` and returns `realUser: null` if the target was deleted or banned, in which case the guard's `exitActAs()` path runs). If `/auth/me` returns `realUser`, rebuild `{ user, realUser }` in the store from it. |
| Logout | `POST /auth/logout`, then the store's `signOut()` (clears hint cookies and `markSignOut()` as today). |
| Act as | `actAs(target)` in the store must first call `POST /admin/act-as { userId }`; `exitActAs()` calls `POST /admin/act-as/exit`. The store function becomes async (or the call is made in `users.tsx` / `acting-banner.tsx` before calling the store). On a full page load `GET /auth/me` returns `realUser`, so rebuild `{ user, realUser }` from it. |
| Persistence | `persist` to `localStorage` can stay (it avoids a flash), but `/auth/me` must overwrite it at the start of each page load (SessionGuard already does this on every load). |
| Passwords | `changePassword(userId, current, next)` → `POST /auth/change-password` (ignore `userId`). |

Files: `src/lib/api/index.ts` (login, register, forgotPassword, checkSession, changePassword), `src/stores/session.ts`, `src/components/providers/providers.tsx` (verify only), `src/components/admin/users.tsx` + `acting-banner.tsx` (act-as calls), `src/proxy.ts` / `src/lib/auth/routes.ts` (leave for option A).

---

## 4. File-by-file change list

### Replace the *body* (keep signatures)

| File | Functions | Backend endpoints |
| --- | --- | --- |
| `src/lib/api/index.ts` (`api`) | `listCourses, getCourse, getCoursesBySlugs, getRecommended, getRelated, getCategories, getInstructors, getInstructor, getReviews, getRoadmaps, getRoadmap, getTestimonials, search, login, register, forgotPassword, checkSession, changePassword` | BACKEND_SPEC §5 and Appendix C |
| `src/lib/api/student.ts` (`studentApi`) | all | §6 |
| `src/lib/api/instructor.ts` (`instructorApi`) | all | §7 |
| `src/lib/api/admin.ts` (`adminApi`) | all | §8 |

### Edit

| File | What to change |
| --- | --- |
| `src/lib/api/hooks.ts` + `components/course/course-detail.tsx` | `useReviews(course?.id)` → pass the **slug** (backend route is `/courses/:slug/reviews`). Update `api.getReviews(slug)` accordingly. |
| `src/lib/api/context.ts` | `currentUsers()`/`changeContext()` are used only inside the mock to emulate permissions. Leave them in `mock/`; the http implementations don't need them. |
| `src/components/providers/providers.tsx` | Verify `SessionGuard` works with the new `checkSession` (no change expected). |
| `src/stores/session.ts` | Async `actAs`/`exitActAs` (see §3). |
| `next.config.ts` | Add the rewrite (§2); add the backend host to `images.remotePatterns` if thumbnails are served from it. |
| `src/app/[locale]/(site)/courses/[slug]/page.tsx`, `instructors/[id]/page.tsx`, `roadmaps/[slug]/page.tsx`, `(app)/learn/[slug]/[lessonId]/page.tsx` | They call `generateStaticParams()` using `@/lib/mock-data`. In http mode either fetch the slugs from the API at build time, or delete `generateStaticParams` so these routes render on demand. Course pages are client-rendered via `useCourse` anyway. |
| `src/messages/*.json` | Add messages for any new error code the UI will show (`gone`, `unauthenticated`, `validation`) if needed. Keep en/ar parity (tests enforce it). |

---

## 5. Direct couplings that bypass `lib/api` (fix these, or the http mode silently reads mock data)

Found with a search for imports of `@/lib/db`, `@/lib/data/*`, `@/lib/mock-data`, `@/lib/storage`:

| Component | Import | Problem | Fix |
| --- | --- | --- | --- |
| `components/home/stats.tsx` | `courses, instructors` from mock-data | Shows the course and instructor counts from seed data (the "200K+ learners" and "4.8" are hard-coded marketing numbers) | Make it a client component and take the counts from `useCourses({ pageSize: 1 }).data?.total` and `useInstructors().data?.length`. No new endpoint is needed. |
| `components/auth/login-form.tsx` | `demoUsers, DEMO_PASSWORD` | One-click demo buttons | Keep for dev/demo deployments (guard with `NEXT_PUBLIC_DEMO_ACCOUNTS`); the backend seeds the same three accounts (BACKEND_SPEC §4). Remove in production. |
| `components/admin/users.tsx`, `components/admin/orders-reviews.tsx` | `allCourses()` from `data/catalog` | Course dropdowns read the mock | Use `useAdminCourses()`. |
| `components/checkout/order-summary.tsx` | `findActiveCoupon` | Coupon validated against local data, **synchronously** inside `useCartPricing` | Coupon becomes async: change the cart store to hold `{ code, percent }` (`stores/cart.ts`), have `CouponBox` call `POST /coupons/validate` and store the result, and let `useCartPricing` read `percent` from the store. The server recomputes everything at checkout, so this is display-only. Update `cart-page.tsx`, `checkout-page.tsx` and `stores.test.ts` accordingly. |
| `components/player/quiz-page.tsx` | `quizForCourse` | Loads the questions **with the answers** in the browser and shows the answer review from them | Add `useQuiz(slug)` → `GET /courses/:slug/quiz` (questions without answers). After `studentApi.submitQuiz`, read `result.correct[]` from the response to render the review (it replaces `q.answer`). Keep the timer logic. |
| `components/instructor/builder/video-field.tsx` | `uploadVideo` from `storage/upload` | Stores the file in IndexedDB | Implement the 3-step upload (BACKEND_SPEC §9) behind the same `uploadVideo(file, onProgress)` signature (use `XMLHttpRequest` for upload progress). `readVideoMeta` can stay: it reads duration and a poster frame in the browser. |
| `components/player/video-source-view.tsx`, `components/player/uploaded-video.tsx` | `getVideoBlob` | Plays from IndexedDB through an object URL | For `upload` sources use `src="/api/v1/assets/{assetId}/stream"` (the backend supports Range requests). Delete the blob logic in http mode. |
| `components/student/profile-page.tsx` | `studentApi.resetDemo` | "Reset demo data" button | Hide it in http mode (or wire it to a development-only `POST /dev/reset`). |
| `components/layout/*`, `components/home/*` | none | OK | |

After the change, `grep -rnE "@/lib/(db|data/|mock-data|storage)" src/components src/app src/stores` should return only the allowed items above (`login-form` demo accounts, `readVideoMeta`).

---

## 6. Behaviour differences to handle

1. **Dates in JSON.** The mock's `DayPoint` has `date: Date`; JSON gives a string. Charts (`instructor/dashboard.tsx`, `instructor/analytics.tsx`, `admin/overview.tsx`, `student/activity-chart.tsx`) call `Intl.DateTimeFormat(...).format(p.date)`. Convert in the http layer (`new Date(p.date)`), or format from `p.day`.
2. **Demo numbers.** The mock blends deterministic demo numbers into charts and the students table (labels: `instructor.analytics.demoNote`, rows with `real: false`). The backend returns real numbers only, so remove those notes in http mode (or hide when no row has `real === false`).
3. **Latency.** The mock waits 250–500 ms. Real latency differs; loading skeletons already exist everywhere. `studentApi.savePosition` fires every ~10 s: keep it `silent` and don't toast failures.
4. **Progress saves need the day key.** `PUT /me/progress` takes `day` = the learner's local `YYYY-MM-DD`. Compute it in the http `savePosition` with `dayKey(new Date())` from `lib/learning/dates.ts`.
5. **Enrollment of paid courses.** `studentApi.enroll` is used for free courses and the free-cart checkout. The backend rejects paid courses for normal users; the UI never sends them.
6. **Reviews.** `ReviewEntry` in `UserData.reviews` is keyed by course slug; keep it. The review author name shown publicly is the user's current name (server-side).
7. **Leaderboard.** `studentApi.getLeaderboard(userId, name)` → `GET /me/leaderboard`; the response is already ranked and includes the caller (`me: true`).
8. **Effects/toasts.** Keep returning `Effects` from the same functions; `useAction` reads `res.effects ?? res`. For `completeLesson` the http layer returns `{ ...effects, certificateId, courseCompleted }`; for `checkout` `{ order, effects }`; for `submitQuiz` `{ effects, attempt, result }`. These shapes are what the UI consumes today.
9. **Query invalidation.** `useAction` invalidates `["userData"]`; `useCatalogAction` invalidates everything. Keep. If lists get large later, narrow it.
10. **Soft delete and visibility.** The API returns `404` for items the viewer may not see. The UI already handles `notFound` with friendly states. No change.
11. **Audit entries.** `before`/`after` are `unknown` JSON; the audit page just pretty-prints them. No change.
12. **Ban/delete wording.** `providers.tsx` shows the toasts `errors.banned` / `errors.accountGone` from the `checkSession` status (`banned` / `gone`); the backend codes `banned` and `gone` map to those.
13. **Rate limits and CSRF.** Surface `429` as a toast ("Too many attempts"); add the message key to both locale files.

---

### 6a. Idempotency keys (frontend half; do not skip)

The backend implements `Idempotency-Key` handling (`BACKEND_SPEC.md` §2.6). The frontend currently sends **no keys**, and the mock does not need them, so this is new work for the connection session. Until it is done, a retry, a double submit across two tabs or a timeout-and-retry can create duplicate orders, quiz attempts or courses, and can double-count watch time.

What to build:

1. **`http/client.ts`**: accept `{ idempotencyKey?: string }` in the request options and send it as the `Idempotency-Key` header. Retry a failed mutation (network error or `5xx`) only when a key was given, and always reuse the same key for the retry. Treat `409 requestInProgress` as "wait ~1 s and retry with the same key"; surface `422 idempotencyKeyReuse` as a developer error.
2. **A small hook**, e.g. `lib/api/use-idempotency-key.ts`: `useIdempotencyKey()` returns `{ key, reset }`. It creates `crypto.randomUUID()` lazily once per user *intention* and keeps it in a ref; call `reset()` after the action succeeds or when its inputs change (different cart, different quiz run). Never generate the key inside the click handler on every click.
3. **Wire it into these call sites** (all reached through `useAction` / `useCatalogAction`; thread the key down through the api function's options so signatures stay compatible):

| Call site | When the key is created / reset |
| --- | --- |
| `components/checkout/checkout-page.tsx` → `studentApi.checkout` (**required**) | Created when the form is first submitted; reset on success, or when the cart contents or coupon change. Keep it across a declined card **only if** the same cart is retried, since the backend returns the stored decline for the same key (so after a decline, reset the key so the user can try a different card) |
| `components/player/quiz-page.tsx` → `studentApi.submitQuiz` | Created in `start()`; reset on the next `start()`. Both the manual submit and the timer's auto-submit must use the same key, which also prevents the double-fire between them |
| `components/player/player-page.tsx` → `studentApi.savePosition` | One key per flush (each flush is its own intention) |
| `components/instructor/course-builder.tsx` → `instructorApi.saveCourse` for **new** courses | Created when the builder opens; reset after a successful create |
| `components/player/notes-panel.tsx`, `qa-panel.tsx` | One key per draft; reset after the item is posted |
| Admin refunds | Optional |

4. **Also guard the unguarded triggers:** the `M` shortcut and the end-of-video auto-complete in `player-page.tsx` do not check `complete.isPending`; the quiz timer path in `quiz-page.tsx` has no in-flight flag. Add the in-flight check as well as the key.
5. **Tests:** unit-test the hook (stable until reset), and an http-layer test that a retried mutation re-sends the identical key. In Playwright (http mode), double-click Pay and assert exactly one order exists.

## 7. Tests when connected

### Unit tests (Vitest)

`roles.test.ts`, `data.test.ts`, `learning.test.ts`, `api.test.ts` exercise the mock directly through `@/lib/db`. After moving the mock into `lib/api/mock/`, update their import paths and keep them running: they now guard the mock mode and the pure rules. Add `lib/api/http` tests with `fetch` mocked (MSW is a good fit) to check request shapes and `ApiError` mapping.

### End-to-end tests (Playwright)

The suite currently relies on the mock database living in each test's browser context:

- `signInAs(page, role)` sets `kw_session` and `localStorage` directly → in http mode, log in through the API (`page.request.post('/api/v1/auth/login', …)`, which stores the session cookie in the context), then `addInitScript` the same `kw-session` store state.
- Isolation: each test previously got a fresh seeded DB. In http mode, reset the database before each test (a development-only `POST /dev/reset` or a seed script), or create unique users/courses per test and run with `workers: 1`.
- `switchTo(page, role)` = log in as another user via the API.
- Add a second Playwright project or env flag so the **same specs run against both modes**: `PW_API_MODE=http npm run e2e` (start the backend and set `API_ORIGIN`, `NEXT_PUBLIC_API_MODE=http` for the `webServer` command).
- Tests that depend on demo-only things (the demo login buttons, "Reset demo data", the `real:false` rows) should be skipped in http mode.
- The upload fixture `e2e/fixtures/sample.webm` (27 KB) works for the upload flow.

Acceptance: the whole suite (95 tests) passes in both modes.

---

## 8. Work plan (suggested order, each step shippable)

1. [ ] Move the current `api/index.ts`, `student.ts`, `instructor.ts`, `admin.ts` into `api/mock/` and add the façade with `NEXT_PUBLIC_API_MODE`. All tests still green in mock mode.
2. [ ] Add `http/client.ts`, the rewrite, `.env.example` (`NEXT_PUBLIC_API_MODE`, `API_ORIGIN`).
3. [ ] **Auth**: `login`, `register`, `logout`, `checkSession`, `forgotPassword`, `changePassword`; store changes; verify the proxy redirects and the SessionGuard (ban → next load).
4. [ ] **Catalog (read-only)**: `listCourses` … `search`; fix `useReviews(slug)`, `home/stats.tsx`, `generateStaticParams`.
5. [ ] **Learner**: `getData`, `enroll`, `completeLesson`, `savePosition`, notes, wishlist, notifications, review, profile, settings; leaderboard; Q&A.
6. [ ] **Quiz**: `useQuiz`, `quiz-page.tsx` review from `result.correct`.
7. [ ] **Commerce**: coupon store + validate, checkout, orders.
7b. [ ] **Idempotency keys (§6a)**: client option, `useIdempotencyKey`, checkout/quiz/progress/course-create/notes wiring, in-flight guards, tests.
8. [ ] **Instructor**: courses, builder save (send the `Draft`), status/delete, dashboard, students, questions, analytics (date conversion, remove demo notes).
9. [ ] **Uploads/playback**: 3-step upload, stream URLs.
10. [ ] **Admin**: all pages; replace `allCourses()` usages; act-as calls; audit revert with `conflict`.
11. [ ] Remove or hide demo-only UI in production builds; update the README (architecture section) and `docs/`.
12. [ ] Run the full verification below.

## 9. Verification checklist

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run e2e` in **mock** mode and in **http** mode.
- `grep -rnE "@/lib/(db|data/|mock-data|storage)" src/components src/app src/stores` shows only the allowed leftovers.
- Manual: ban a user in the admin area → their next page load signs them out; promote a student to instructor → area appears on next load; act as a student → banner, `/admin` still reachable, exit works; buy a course with `4242 4242 4242 4242`, decline with `4000 0000 0000 0002`; complete all lessons → certificate + quiz unlocks; upload a 50 MB MP4 and a >500 MB file (rejected); revert and redo an admin change; conflict dialog appears when data changed since.
- Idempotency (§6a): double-clicking Pay, or replaying the checkout request with the same key, produces exactly one order; a retried progress save does not double-count watch time; the quiz timer firing together with a manual submit creates one attempt.
- Arabic (`/ar`) renders RTL everywhere with real data.
- Lighthouse on `/en` and `/en/courses` stays ≥ 90 on desktop.

## 10. Do NOT change

- Component structure, routes, and the `{en, ar}` content model.
- `src/lib/learning/*` pure functions used by the UI for display: `computeStats`, `BADGES`, `courseProgress`, `levelFromXp`, `formatCardNumber`, card validation. The server owns the *awarding* rules; the UI keeps using these to *show* progress. (The mutating functions in `learning/actions.ts` and `seed.ts` become mock-only.)
- The i18n key parity tests and the accessibility (axe, including contrast) test.
- The `ApiError` codes.
