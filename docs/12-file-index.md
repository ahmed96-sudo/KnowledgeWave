# 12 · File index

Every source file, grouped by folder, with what it is for and which feature it belongs to. Read the feature documents (`01`–`11`) for the flows; use this file to find "where does X live?".

About history: the repository's first commit holds the earlier, simpler version of the project. The rebuild replaced it (old code is kept in `_legacy/` and can be deleted). A few files existed before and were **modified** (marked *modified*); everything else is **new**. Paths are relative to the project root.

---

## Root and configuration

| File | Purpose |
| --- | --- |
| `package.json` | Scripts (`dev`, `build`, `typecheck`, `lint`, `test`, `e2e`…) and dependencies. *modified* |
| `next.config.ts` | next-intl plugin, React Compiler, remote image hosts (YouTube thumbnails, Unsplash). *modified* |
| `tsconfig.json` | TypeScript strict config; `@/*` alias to `src/*`. |
| `eslint.config.mjs` | ESLint with Next's rules. |
| `components.json` | shadcn/ui configuration (base-nova style). |
| `vitest.config.mts`, `vitest.setup.ts` | Unit-test runner (jsdom, globals). |
| `playwright.config.ts` | End-to-end runner: builds, serves on port 3200, workers, retries, `PW_CHANNEL`. |
| `.gitignore` | Ignores build output, node_modules, test reports. *modified* |
| `README.md` | Project overview for visitors and interviewers. |
| `public/images/` | `hero.png`, `about.jpg`, `logo-original.png` (the original logo, kept for reference). |
| `docs/` | This documentation. |
| `_legacy/` | The previous version of the project. Unused; safe to delete. |

---

## `src/app/` · routes and global styles

### Global

| File | Purpose |
| --- | --- |
| `app/globals.css` | Tailwind 4 import, design tokens (light/dark CSS variables, status "ink" colours), `@theme inline` mapping, `rtl-flip` and `container-page` utilities. *new (rewritten)* |
| `app/[locale]/layout.tsx` | Root layout per locale: `<html lang dir>`, fonts, theme script, `Providers`, command palette, acting banner, metadata. *modified* |

### `(site)` · pages with header and footer

| File | Route |
| --- | --- |
| `(site)/layout.tsx` | Header + footer + skip link wrapper |
| `(site)/page.tsx` | `/` home |
| `(site)/courses/page.tsx`, `courses/[slug]/page.tsx` | catalog, course detail |
| `(site)/instructors/page.tsx`, `instructors/[id]/page.tsx` | instructors list and profile |
| `(site)/roadmaps/page.tsx`, `roadmaps/[slug]/page.tsx` | roadmaps list and detail |
| `(site)/pricing`, `about`, `faq`, `contact` `/page.tsx` | static pages |
| `(site)/cart/page.tsx`, `checkout/page.tsx` | cart and checkout |
| `(site)/login`, `register`, `forgot-password` `/page.tsx` | auth pages |
| `(site)/loading.tsx`, `error.tsx`, `not-found.tsx`, `[...rest]/page.tsx` | loading skeleton, error boundary, localized 404, catch-all 404 |
| `(site)/(student)/layout.tsx` + `dashboard`, `my-courses`, `wishlist`, `orders`, `orders/[id]`, `certificates`, `certificates/[id]`, `notifications`, `profile` `/page.tsx` | student area |
| `(site)/(instructor)/layout.tsx` + `instructor/page.tsx`, `courses`, `courses/new`, `courses/[slug]/edit`, `students`, `questions`, `analytics` | instructor area |
| `(site)/(admin)/layout.tsx` + `admin/page.tsx`, `users`, `courses`, `courses/[slug]/edit`, `orders`, `reviews`, `categories`, `coupons`, `audit` | admin area |

### `(app)` · immersive pages

| File | Route |
| --- | --- |
| `(app)/layout.tsx` | Bare layout (no header/footer) |
| `(app)/learn/[slug]/page.tsx` | Player, resumes the right lesson |
| `(app)/learn/[slug]/[lessonId]/page.tsx` | Player on a specific lesson |
| `(app)/learn/[slug]/quiz/page.tsx` | Final quiz |

All page files follow the same pattern: metadata, `setRequestLocale`, render one component.

---

## `src/proxy.ts`, `src/i18n/`, `src/messages/`

| File | Purpose |
| --- | --- |
| `proxy.ts` | Next 16's replacement for middleware: next-intl locale routing, then role redirects via `resolveAuthRedirect`. *modified* |
| `i18n/routing.ts` | Locales, default locale, `isRtl`. |
| `i18n/request.ts` | Loads the messages for the request locale. |
| `i18n/navigation.ts` | Locale-aware `Link`, `useRouter`, `usePathname`, `redirect`. |
| `messages/en.json`, `messages/ar.json` | All UI strings (~1,050 each). *modified* |
| `messages/messages.test.ts` | Parity tests for the two files. |

---

## `src/stores/` · client state (Zustand)

| File | Purpose |
| --- | --- |
| `session.ts` | Signed-in user, real admin while acting-as, role cookies. Persisted (`kw-session`). *modified* |
| `cart.ts` | Cart slugs and applied coupon. Persisted (`kw-cart`). *modified* |
| `prefs.ts` | Recent searches, viewed categories. Persisted. |
| `ui.ts` | Command-palette open state. |
| `stores.test.ts` | Tests for the above. |

---

## `src/lib/` · logic, data and the api layer

### `lib/schemas/` (the data contract)

`common.ts`, `course.ts`, `user.ts`, `learning.ts`, `admin.ts`, `index.ts`: see `02-data-layer.md` §1. (`course.ts`, `user.ts`, `index.ts` *modified*.)

### `lib/mock-data/` (seed content)

`categories.ts`, `courses.ts` (*modified*), `instructors.ts` (*modified*), `reviews.ts`, `roadmaps.ts` (also testimonials), `quizzes.ts`, `qa.ts`, `users.ts` (*modified*), `index.ts` (barrel), `mock-data.test.ts` (*modified*): see `02-data-layer.md` §2.

### `lib/api/` (the swappable layer)

| File | Purpose |
| --- | --- |
| `index.ts`, `student.ts`, `instructor.ts`, `admin.ts` | The façades components import: `api`, `studentApi`, `instructorApi`, `adminApi`. They return the mock or the http implementation by `NEXT_PUBLIC_API_MODE` (`isHttpMode`). |
| `errors.ts` | `ApiError` (shared by both modes: `code`, `details`, `status`, request id), the error codes, and the message helpers (`errorKey`, `errorText`, `packError`/`unpackError`). |
| `types.ts` | `CallOpts` (the optional `idempotencyKey` last argument of mutating calls). |
| `use-idempotency-key.ts` | `newKey`, `createKeyHolder` and `useIdempotencyKey`: one key per user intention. |
| `server-catalog.ts` | Server-side reads for page metadata and static params (mock data or the backend). |
| `mock/` | The in-browser implementations (`index.ts`, `student.ts`, `instructor.ts`, `admin.ts`), `context.ts` (who is calling), `delay.ts`. |
| `http/client.ts` | The only code that talks to the backend: `/api` base, cookies, CSRF header, error mapping, retries with the same idempotency key, the "session lost" and "still processing" hooks. |
| `http/index.ts`, `catalog.ts`, `student.ts`, `instructor.ts`, `admin.ts`, `upload.ts` | The http implementations (auth, public catalog, learner, instructor, admin, the 3-step video upload). `fallback.ts` is a helper for migrating piece by piece. |
| `hooks.ts`, `student-hooks.ts`, `instructor-hooks.ts`, `admin-hooks.ts` | TanStack Query wrappers; `useAction` and `useCatalogAction` also show error toasts and refresh cached data; `useQuiz`. |
| `*.test.ts`, `http/*.test.ts` | Mock role rules and public api; http request shapes, retries, keys, upload, coverage guard. |

### `lib/data/`

| File | Purpose |
| --- | --- |
| `catalog.ts` | Merges seed data with stored edits: courses, categories, instructors, coupons, reviews. |
| `audit.ts` | `commitChange`, `revertAudit`, `ConflictError`: the admin change history. |
| `data.test.ts` | Tests for the overlay, visibility, accounts and audit. |

### `lib/db.ts`

The mock database (localStorage JSON), learner records, Q&A, generic table read/write, accounts. *new*

### `lib/learning/`

`actions.ts`, `gamification.ts`, `progress.ts`, `quiz.ts`, `coupons.ts`, `card.ts`, `leaderboard.ts`, `resources.ts`, `dates.ts`, `seed.ts`, `learning.test.ts`: the pure business rules (see `02-data-layer.md` §7).

### `lib/builder/`

`draft.ts` (draft model, validation, YouTube parsing, conversion to a stored course, placeholder thumbnail) and `builder.test.ts`.

### `lib/storage/`

`video-store.ts` (IndexedDB blobs) and `upload.ts` (chunked read, metadata and poster extraction).

### `lib/auth/`

`routes.ts` (role/route rules, cookie names, `stripLocale`; *modified*), `signout-flag.ts`, `routes.test.ts`.

### Other `lib/` files

| File | Purpose |
| --- | --- |
| `catalog.ts` | `queryCourses` (filters, sort, pagination, facets), `recommendCourses`, small course helpers. |
| `search.ts` | Arabic-aware normalisation and `searchCorpus`; `highlightParts` for result highlighting. |
| `analytics.ts` | Deterministic seeded analytics for dashboards (demo baseline + real enrollments). |
| `format.ts` | Locale-aware money, number, date and duration formatting; `pick(localized, locale)`. *modified* |
| `slug.ts` | `slugify`, `uniqueSlug` (with a fallback for Arabic-only titles). |
| `download.ts` | Triggers a browser download of generated text. |
| `utils.ts` | `cn()` (clsx + tailwind-merge). |
| `hooks/use-debounced-value.ts` | Debounce hook for search. |
| `catalog.test.ts`, `search.test.ts`, `format.test.ts`, `i18n-keys.test.ts` | Their tests. |

---

## `src/components/`

### `layout/` (site chrome): see `05-public-site.md`

`header.tsx`, `footer.tsx`, `logo.tsx`, `search-box.tsx`, `command-palette.tsx`, `mini-cart.tsx`, `notification-bell.tsx`, `user-menu.tsx`, `locale-switcher.tsx`, `theme-toggle.tsx`, `newsletter-form.tsx`.

### `providers/`

| File | Purpose |
| --- | --- |
| `providers.tsx` | Theme, Query client, tooltips, toaster, store hydration, session guard, cache reset. *modified* |
| `theme.tsx` | The small theme provider (`useTheme`). |
| `theme-script.tsx` | No-flash theme initialisation script. |

### `home/`

`hero.tsx`, `stats.tsx`, `categories.tsx`, `popular-courses.tsx`, `recommended.tsx`, `roadmaps-teaser.tsx`, `features.tsx` (*modified*), `testimonials.tsx`, `about.tsx`, `cta.tsx`.

### `course/`

`catalog.tsx`, `course-grid.tsx`, `course-card.tsx` (*modified*), `course-detail.tsx` (*modified*), `rating-stars.tsx`.

### `instructors/`, `roadmaps/`, `static/`, `auth/`

`instructors/instructors-list.tsx`, `instructor-profile.tsx`; `roadmaps/roadmaps-list.tsx`, `roadmap-detail.tsx`; `static/pricing.tsx`, `faq-list.tsx`, `contact-form.tsx`; `auth/auth-shell.tsx`, `login-form.tsx`, `register-form.tsx`, `forgot-form.tsx`, `password-input.tsx`.

### `checkout/`

`cart-page.tsx`, `checkout-page.tsx`, `order-summary.tsx`: see `08-commerce.md`.

### `student/`

`student-shell.tsx`, `require-user.tsx`, `student-dashboard.tsx`, `stat-card.tsx`, `continue-learning.tsx`, `weekly-goal.tsx`, `activity-chart.tsx`, `badges-grid.tsx`, `badge-icon.tsx`, `leaderboard-card.tsx`, `my-courses.tsx`, `review-dialog.tsx`, `wishlist-page.tsx`, `orders.tsx`, `certificates.tsx`, `notifications-page.tsx`, `profile-page.tsx`: see `06-student-area.md`.

### `player/`

`player-page.tsx`, `lesson-player.tsx`, `youtube-player.tsx`, `youtube-api.ts`, `uploaded-video.tsx`, `video-source-view.tsx` (*modified*), `curriculum-sidebar.tsx`, `notes-panel.tsx`, `qa-panel.tsx`, `resources-panel.tsx`, `quiz-page.tsx`, `types.ts`: see `07-player-and-quiz.md`.

### `instructor/`

`instructor-shell.tsx`, `dashboard.tsx`, `courses-list.tsx`, `course-builder.tsx`, `students.tsx`, `questions.tsx`, `analytics.tsx`, and `builder/` (`steps.tsx`, `fields.tsx`, `sortable.tsx`, `lesson-dialog.tsx`, `video-field.tsx`): see `09-instructor-area.md`.

### `admin/`

`admin-shell.tsx`, `overview.tsx`, `users.tsx`, `courses.tsx`, `orders-reviews.tsx`, `categories-coupons.tsx`, `audit.tsx`, `acting-banner.tsx`: see `10-admin-area.md`.

### `shared/`

`area-shell.tsx` (sidebar shell + `RequireRole`), `page-header.tsx`, `section-heading.tsx`, `empty-state.tsx`, `avatar-stack.tsx`, `instructor-avatar.tsx`, `category-icon.tsx`, `wishlist-button.tsx`.

### `ui/` (shadcn/ui primitives)

`accordion`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `checkbox`, `collapsible`, `command`, `dialog`, `dropdown-menu`, `input-group`, `input`, `label`, `popover`, `progress`, `radio-group`, `scroll-area`, `select`, `separator`, `sheet`, `skeleton`, `slider`, `sonner`, `switch`, `tabs` (*modified*: inactive tab text now uses `text-muted-foreground` for contrast), `textarea`, `tooltip`. These are generated components built on Base UI (not Radix); they are styled with the design tokens and rarely edited.

---

## `e2e/`

| File | Purpose |
| --- | --- |
| `support.ts` | Helpers: `signInAs`, `open`, `loginViaUi`, `switchTo`, `signOutQuietly`, `horizontalOverflow`. |
| `auth.spec.ts`, `catalog.spec.ts`, `commerce.spec.ts`, `learning.spec.ts`, `instructor.spec.ts`, `admin.spec.ts` | Feature flows. |
| `responsive.spec.ts` | Phone-width overflow checks. |
| `a11y.spec.ts` | axe accessibility and keyboard tests. |
| `fixtures/sample.webm` | A 27 KB recorded video used to test uploads. |

See `11-testing.md`.
