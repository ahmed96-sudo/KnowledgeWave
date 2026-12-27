# 11 · Testing

Two layers that complement each other:

| Layer | Tool | Question it answers | Speed |
| --- | --- | --- | --- |
| Logic | Vitest (jsdom) | "Is this rule or function correct?" | ~1 second for everything |
| Behaviour | Playwright (real browser) + axe-core | "Does the whole app work for a user?" | a few minutes |

Commands:

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # eslint
npm test              # Vitest, 25 files / 203 tests
npm run e2e           # Playwright on the mock: builds the app, serves it on :3200, 97 tests (+10 http-only, skipped)
PW_API_MODE=http npm run e2e   # Playwright on the REAL backend: see "Running against the real backend" below
npm run e2e:ui        # Playwright's interactive UI
npm run e2e:report    # open the last HTML report
```

## Unit tests (Vitest)

Config: `vitest.config.mts` (jsdom, globals, `vitest.setup.ts`). Tests sit beside the code they test (`*.test.ts`).

| File | Covers |
| --- | --- |
| `lib/learning/learning.test.ts` | XP and level maths, streaks, badge unlocks, `completeLesson`/certificates, quiz grading and XP, coupons, card brand/Luhn/expiry, resume-lesson logic, the demo seed, the leaderboard, and mock-api checkout |
| `lib/data/data.test.ts` | Seed + overlay merge, soft delete, visibility, audit commit/revert/redo, conflict detection (including key-order independence) |
| `lib/api/roles.test.ts` | Role rules in the mock api: who may manage which course, admin-only functions, ban/delete/role-change flows, refunds, act-as auditing |
| `lib/api/api.test.ts` | Public api behaviour (listing, search, login/register errors) |
| `lib/builder/builder.test.ts` | Draft validation levels, `draftToCourse`, YouTube URL parsing, video file validation, and the deterministic analytics generators |
| `lib/catalog.test.ts`, `lib/search.test.ts` | Query/filter/sort/paginate/facets; Arabic normalisation and search ranking |
| `lib/auth/routes.test.ts` | `resolveAuthRedirect` for every role and path group |
| `lib/format.test.ts` | Currency/number/date/duration formatting in both locales |
| `lib/mock-data/mock-data.test.ts` | Seed integrity: everything validates against the Zod schemas, unique ids and slugs, consistent references, lessons are contiguous and add up to the course duration, instructor `courses` counts match the catalog |
| `stores/stores.test.ts` | Cart and prefs stores, and the session cookie the proxy reads |
| `messages/messages.test.ts` | en/ar have identical keys, no empty strings, same array lengths, same ICU placeholders (including inside plurals) |
| `lib/i18n-keys.test.ts` | Every translation key referenced in source exists |

## End-to-end tests (Playwright)

Config: `playwright.config.ts`. Runs against a **production build** (`next build && next start -p 3200`) so it tests what ships. Four parallel workers locally, one retry (a test that passes only on retry is reported as "flaky" so it still gets noticed), 15-second expectation timeout, traces and screenshots kept on failure.

Locally the suite can use an installed browser: `PW_CHANNEL=msedge npm run e2e` (or `chrome`). On a fresh machine: `npx playwright install chromium`.

### Helpers (`e2e/support.ts`)

- `signInAs(page, role)`: starts the page already signed in (sets the `kw_session` cookie and the persisted session) for the three demo accounts.
- `open(page, path)`: navigates and waits for `body[data-hydrated='true']` so clicks are never lost to a not-yet-interactive page.
- `loginViaUi(page, role)`: uses the real login form via the demo buttons.
- `switchTo(page, role)` / `signOutQuietly(page)`: change user while keeping the same browser storage (and so the same mock database), for flows that cross roles (a student buys, the admin refunds).
- `horizontalOverflow(page)`: the document-level overflow check.

Because the mock database is the browser's `localStorage`, each test gets a fresh browser context, which means a fresh seeded database: tests do not interfere with each other.

### Specs

| Spec | What it proves |
| --- | --- |
| `auth.spec.ts` | Guests are redirected and the destination is kept; students cannot open admin/instructor; login/logout; wrong password error; form validation; register then log in again later; duplicate email rejected |
| `catalog.spec.ts` | URL-driven filters and chips; combined filters and empty state; sort and pagination; free filter; live search suggestions; Arabic search with letter variants; Enter → filtered catalog + recent searches; ⌘K palette; EN/AR switch flips to RTL and keeps the route; dark theme persists; no console errors; course page content; friendly not-found and localized 404 |
| `commerce.spec.ts` | Buy with a coupon after a declined card, then the receipt; card validation and live formatting; free enroll without a card; guest cart then login; invalid coupon and emptying the cart |
| `learning.spec.ts` | Dashboard stats; course tabs; certificate; reviews; the player (resume, tracking, next/prev and shortcuts, notes, downloads, Q&A); **theater mode** (full-width, sidebar below, no reload, persisted, `T`); enroll gate; quiz locked/pass/fail/retry; wishlist; notifications; profile edits and demo reset; Arabic dashboard in RTL |
| `instructor.spec.ts` | Dashboard, course list/status, students table (real vs. demo rows), Q&A answer/resolve, analytics, access limits; **builder**: build with a YouTube lesson and an uploaded video (fixture `e2e/fixtures/sample.webm`), reorder, publish, a learner watches it; draft privacy, unpublish and delete; incomplete publish lists what to fix; unsupported files/links rejected; builder in Arabic |
| `admin.spec.ts` | Overview and access; every admin page renders; user search; **ban applies on next load**, blocks login and can be lifted; role change on next load; deleted users; cannot ban/delete self; **act as** (banner, audit, exit, `/admin` stays reachable); enroll/reset/refund learners; review hide/restore; unpublish/delete/restore courses; edit in builder without changing status; categories and coupons end-to-end; **audit**: conflict warning + forced revert, redo, details, Arabic |
| `responsive.spec.ts` | About 50 pages in English and Arabic at 390 px width have no horizontal overflow |
| `a11y.spec.ts` | axe-core (WCAG 2 A/AA, **including colour contrast**) on ~31 pages across roles and in dark mode must have no critical/serious violations; keyboard tests: skip link, command palette, dialog focus trap and Escape |

### Writing a new test: tips from this project

- Wait for something observable (a toast, a heading) before navigating away, so a pending mock-API write (250–500 ms) is not cut off.
- Prefer role/name locators. Beware strict-mode collisions with the footer ("Email address") and the Next route announcer (`role=alert`).
- dnd-kit's keyboard dragging needs small pauses between key presses.
- The player tests that load YouTube need internet access.

## Quality gates run before phase sign-off

`typecheck` → `lint` → `vitest` → `playwright` (full) → `next build`. All green at the end of phase 6.

## The e2e browser runs offline

Specs import `test` from `e2e/test.ts`, not from `@playwright/test`. That version gives every browser context an offline layer:
the YouTube IFrame API is replaced by a small local fake (the app only needs the player object, its events and an iframe), YouTube
thumbnails get a 1x1 picture, and any other request to a host that is not `localhost` is refused. Results therefore never depend on
YouTube, an image CDN or the network of the machine (or of CI) running the tests. `E2E_REAL_NETWORK=1` switches the layer off (to look at
the real YouTube player once in a while), and `E2E_LOG_BLOCKED=1` prints every request the layer blocked or stubbed.
The one thing a build still downloads is the fonts (`next/font` fetches them from Google during `next build`); CI retries that build.

## Unit tests added for the backend connection

| File | Covers |
| --- | --- |
| `lib/api/http/client.test.ts`, `idempotency.test.ts` | Request shapes (`/api`, cookies, CSRF header), `ApiError` mapping (code, details, request id), the global "session lost" handler, retries only with a key and always the same key, the key holder |
| `lib/api/http/catalog.test.ts`, `staff.test.ts` | Query strings, wishlist verbs, progress `day`, instructor/admin routes and verbs, chart dates, the 3-step video upload with a fake XHR |
| `lib/api/http/coverage.test.ts` | Every mock function has an http counterpart (so nothing silently falls back to the mock) |
| `components/auth/reset-form.test.tsx`, `components/player/quiz-page.test.tsx`, `stores/stores.test.ts` | Reset-password page, the "this course has no quiz" state, the cart coupon and its v0 migration |
| `lib/api/errors.test.ts`, `components/static/contact-form.test.tsx` | The "Reference: …" id on server errors; the contact form: sends through the api, hidden honeypot field (a filled trap sends nothing), 429 and 500 messages |
| `components/admin/audit.test.tsx`, `components/instructor/course-builder.test.tsx`, `components/empty-states.test.tsx` | Audit filters and paging; a new course as an admin (first real instructor, or "create an instructor first"); a fresh server with nothing in it |

## Running against the real backend

`PW_API_MODE=http npm run e2e` builds the app in http mode on **port 3000** (the backend's `CORS_ORIGIN`), runs **one test at a time** with no retries (the tests share one database), and:

- **Logs in once per role** in `e2e/global-setup.ts` and keeps the sessions in `e2e/.auth` (git-ignored), so repeated runs do not spend the backend's login limit (10 per 15 minutes per IP). Tests never log those sessions out.
- **Needs a freshly seeded database** (`npx prisma migrate reset --force && npm run seed` in the backend) and stops with that instruction if it finds a used one, because several specs assert the seeded data and some change the demo learner. `E2E_ALLOW_DIRTY=1` skips the check (fine for `http-flows.spec.ts` alone).
- **Skips** the specs that need the mock's per-browser database or change shared data (`needsMock(...)` in `e2e/support.ts`; the reason is the skip message in the report).
- Needs `npm run dev` stopped (same port) and the backend running.

`e2e/http-flows.spec.ts` runs only in this mode and brings its own data (a throwaway learner, category and course, soft-deleted afterwards): login/logout with its own session, checkout (decline, double click, key replay, coupon), quiz with a double click, a ban signing the user out, an instructor upload with a learner streaming it and a course without a quiz, and the admin flows (reset password email, refund, audit conflict/force/already-reverted, act as). `E2E_BIG_UPLOAD=1` adds a real 500 MB upload (needs about 1 GB of disk; the file is removed afterwards).

What still needs a person is in [`MANUAL_TEST_CHECKLIST.md`](MANUAL_TEST_CHECKLIST.md).
