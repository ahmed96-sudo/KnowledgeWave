# 01 · Architecture

This document explains how the app is put together: the folders, the route groups, how data flows from a button click down to "the database", and the one design decision everything else hangs on.

## The one idea: a swappable backend

KnowledgeWave is a **frontend-only** project for now. There is no server. Instead, every piece of data the UI needs comes from a small set of `async` functions in `src/lib/api/`:

```
Component  →  hook (TanStack Query)  →  api function (async)  →  mock "database" (localStorage / IndexedDB)   or   HTTP client → backend
                                          (chosen by NEXT_PUBLIC_API_MODE in the façade `lib/api/index.ts`)
```

Every api function:

- is `async` and returns plain typed data (never a React or browser object),
- throws an `ApiError` with a short code (`notFound`, `forbidden`, `banned`…) when something is wrong,
- (mock only) waits a fake 250–500 ms (`lib/api/mock/delay.ts`) so loading states are real.

The API layer has two implementations behind one façade (`lib/api/index.ts`, `student.ts`, `instructor.ts`, `admin.ts`): `lib/api/mock/` (browser storage) and `lib/api/http/` (the real Express backend through a Next rewrite of `/api/*`). Components, hooks, routes and most tests do not know which one is active. How the connection works: `docs/CONNECT_BACKEND.md` (read its status banner) and `docs/BACKEND_SPEC.md`.

## Stack at a glance

| Concern | Choice | Where |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript strict | `src/app` |
| Styling | Tailwind 4 + shadcn/ui (Base UI primitives) | `src/components/ui`, `src/app/globals.css` |
| Server state | TanStack Query | `src/lib/api/*-hooks.ts` |
| Client state | Zustand (session, cart, prefs, UI) | `src/stores` |
| Validation | Zod 4 + react-hook-form | `src/lib/schemas` |
| i18n | next-intl (English + Arabic, RTL) | `src/i18n`, `src/messages` |
| Charts | Recharts | dashboards |
| Drag and drop | dnd-kit | course builder |
| Tests | Vitest (logic), Playwright + axe (browser) | `src/**/*.test.ts`, `e2e/` |

Next.js 16 renamed `middleware.ts` to **`proxy.ts`**. That file (`src/proxy.ts`) is where locale routing and the role redirects run.

## Folder map

```
src/
  app/[locale]/…        Routes only. Pages are thin: they set the locale, set metadata, render one component.
  components/           All UI. Grouped by feature (home, course, player, student, instructor, admin…).
    ui/                 shadcn/ui primitives (button, dialog, tabs…). Generated, lightly customised.
    shared/             Small pieces used across areas (EmptyState, PageHeader, AreaShell…).
  lib/
    schemas/            Zod schemas = the data contract (types are inferred from them).
    mock-data/          Seed content: courses, instructors, categories, quizzes, reviews, roadmaps.
    data/               Merges seed data with user edits; the audit log.
    db.ts               The mock database (one JSON blob in localStorage).
    api/                The swappable layer: api, studentApi, instructorApi, adminApi + hooks.
    learning/           Pure rules: XP, levels, badges, streaks, quiz grading, coupons, card checks.
    builder/            Course-builder helpers: draft model, validation, YouTube URL parsing.
    storage/            Uploaded-video storage (IndexedDB).
    auth/               Route-access rules used by the proxy.
  stores/               Zustand stores.
  i18n/                 next-intl routing and request config.
  messages/             en.json and ar.json (about 1,050 strings each).
  proxy.ts              Locale routing + role redirects.
e2e/                    Playwright specs and helpers.
docs/                   You are here.
_legacy/                The previous version of the project (kept, not used).
```

## Route groups

`src/app/[locale]/` is wrapped in three layers of layout. Route groups (folders in parentheses) add a layout without adding a URL segment.

```
[locale]/layout.tsx          <html lang dir>, fonts, theme script, Providers, command palette, acting banner
├── (site)/layout.tsx        Header + footer + "skip to content" link
│   ├── page.tsx             /            home
│   ├── courses, instructors, roadmaps, pricing, about, faq, contact, cart, checkout
│   ├── login, register, forgot-password
│   ├── (student)/           Student shell (sidebar nav): dashboard, my-courses, wishlist, orders, certificates, profile, notifications
│   ├── (instructor)/instructor/…   Instructor shell
│   └── (admin)/admin/…             Admin shell
└── (app)/layout.tsx         Immersive shell with NO header or footer
    └── learn/[slug]/…       The video player and the quiz
```

Why `(app)` is separate: the player needs the full viewport (especially in theater mode), so it must not inherit the site header and footer.

Every `page.tsx` follows the same four-line pattern: `generateMetadata` → `setRequestLocale(locale)` → render a client component. Pages stay trivial so that all logic lives in `components/` where it can be tested and read in one place.

## The provider stack

`[locale]/layout.tsx` renders `<Providers>` (`components/providers/providers.tsx`), which wires:

1. **ThemeProvider** (own implementation, see `04-i18n-and-theming.md`).
2. **QueryClientProvider** with sensible defaults.
3. **TooltipProvider** and the **Toaster** (sonner).
4. **StoreHydration**: Zustand stores are created with `skipHydration: true` (so the server render and the first client render match), then rehydrated once in an effect. The same effect sets `document.body.dataset.hydrated = "true"`, which the Playwright helpers wait for so clicks are never lost.
5. **SessionGuard**: once per page load it calls `api.checkSession(userId)`. A banned or deleted account is signed out; a changed role or name is applied. This is what "bans take effect on the next page load" means.
6. **ResetCacheOnUserChange**: clears the TanStack Query cache whenever the signed-in user changes (drafts and enrollments are per-viewer).

## Data flow example: completing a lesson

1. The player (`components/player/player-page.tsx`) calls `useAction(studentApi.completeLesson)`.
2. `useAction` (in `lib/api/student-hooks.ts`) injects the current user id and runs `studentApi.completeLesson(userId, slug, lessonId)`.
3. `studentApi.commit(...)` loads the learner's record, applies the **pure** transition `A.completeLesson` from `lib/learning/actions.ts` (adds progress, XP, maybe a certificate), then runs `A.settle` which awards badges and level-ups and creates notifications, and finally saves the record.
4. The function returns `Effects` (`xpGained`, `levelUp`, `newBadges`, `certificateId`).
5. `useAction` invalidates the `userData` queries and `useEffectToasts` shows the XP, badge and certificate toasts.

The key design point is step 3: the **rules are pure functions** (`lib/learning/*`) separate from the **storage** (`lib/db.ts`). The backend can re-implement or port the pure functions and keep the exact same behaviour.

## Where "who is calling" comes from

The real backend knows the caller from the httpOnly session cookie (`kw_sid`); the http layer sends it with every request and ignores the `userId` arguments. The mock layer reads the caller from the Zustand session store through `lib/api/mock/context.ts` (`currentUsers()`, `changeContext()`). Role checks inside the mock api (`canManage`, `ctx()` in admin) mirror what Express must enforce on every request. The proxy redirects are only UX.

## Conventions worth knowing

- **Logical CSS only** (`ms-`, `pe-`, `start-`, `text-start`), so Arabic/RTL needs no separate stylesheet. Directional icons use the `rtl-flip` class.
- **Bilingual data**: user-facing content fields are `{ en, ar }` objects (`Localized`), picked with `pick(value, locale)` from `lib/format.ts`.
- **No `any`**; unknown data from storage is parsed with Zod before use.
- **Comments explain why**, not what. Where a decision was a deliberate shortcut it is marked with a `Note:` comment.
