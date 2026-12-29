# KnowledgeWave

[![CI](https://github.com/ahmed96-sudo/KnowledgeWave/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmed96-sudo/KnowledgeWave/actions/workflows/ci.yml)

A bilingual (English / Arabic) e-learning platform: a public course catalog, a full learning experience with a video player, quizzes, XP and certificates, and complete instructor and admin consoles. Built as a portfolio project to show production-style front-end engineering.

> **Two modes, one env variable.** `mock` (default): a realistic in-browser backend, no server needed, ideal for demos. `http`: the real Express + PostgreSQL API in [KnowledgeWaveBackend](https://github.com/ahmed96-sudo/KnowledgeWaveBackend) (cookie sessions, server-graded quizzes, idempotent checkout, video uploads, audited admin). See [Running it](#running-it-mock-or-real-backend).

## What it does

**For visitors**
- Home page, searchable and filterable course catalog (URL-driven filters, facet counts, sorting, pagination), live search suggestions and a `⌘K` command palette.
- Course pages with preview video, curriculum, reviews and related courses; instructors, learning roadmaps, pricing, FAQ, contact.
- English and Arabic with full right-to-left layout; light, dark and system themes.

**For students**
- Dashboard with XP and levels, daily streaks, a weekly goal ring, activity chart, nine badges and a leaderboard.
- Course player on the YouTube IFrame API with progress tracking and resume, timestamped notes, Q&A, downloadable study sheets, keyboard shortcuts and a real **theater mode** (full-width video that keeps playing as you toggle it).
- Timed quizzes (70% pass mark), printable certificates, reviews, wishlist, notifications.
- Cart, coupons and a card checkout (Luhn validation, brand detection, declined-card path) with printable receipts. No real payment gateway.

**For instructors**
- Dashboard with earnings, top courses and reviews; course list with draft / published / archived states.
- A four-step **course builder**: bilingual fields, drag-and-drop (and keyboard) reordering of sections and lessons, YouTube links or MP4/WebM upload (500 MB limit, progress, automatic duration and poster frame), a custom quiz builder, publish-time validation.
- Students, Q&A inbox, per-course analytics.

**For admins**
- Users (edit, change role, ban, reset password, soft delete), learner data (enroll, remove, reset progress), orders and refunds, review moderation, courses, categories, coupons.
- An **audit log** of every change with before/after details, one-click **revert** with conflict detection, and **redo**.
- **Act as another user** with a persistent banner, fully audited.

## Engineering highlights

- **Swappable backend by design.** Every component talks to async functions in `src/lib/api`. A façade picks the in-browser mock (seed data + a localStorage overlay) or the HTTP client with `NEXT_PUBLIC_API_MODE`; both return the same shapes and use the same error codes.
- **Safe retries.** Mutations carry an `Idempotency-Key` (one per user intention), so a double click, a retry after a network error or a second tab cannot create two orders, quiz attempts or courses.
- **Typed contract.** One set of Zod schemas defines every entity; TypeScript types are inferred from them, and forms reuse the same schemas.
- **Pure business rules.** XP, levels, streaks, badges, quiz grading, coupon pricing and state transitions are pure functions with unit tests, separate from storage and UI.
- **Reversible admin actions.** The audit log stores before/after snapshots, compares them canonically to detect conflicts, and treats a revert as just another change, so redo comes for free.
- **Internationalisation done properly.** next-intl with ICU plurals (including Arabic's six plural forms), logical CSS properties instead of per-direction styles, Arabic-aware search normalisation, parity tests that fail if the two languages drift.
- **Accessibility.** Automated axe-core audits (WCAG 2 A/AA, including colour contrast, in light and dark) on about 30 pages, keyboard-operable drag and drop, focus-trapped dialogs, a skip link, labelled controls.
- **Tested at three levels.** 203 unit tests (Vitest); 97 end-to-end tests (Playwright) against the mock; and the same suite plus real-backend flows against the API (78 passing, the rest skipped with a stated reason), all run against a production build.
- **Performance.** Lighthouse (desktop, production build): Performance 95–99, Accessibility 98–100, Best Practices 100, SEO 100. Hero image priority-loaded, YouTube embeds loaded on demand, remote images through `next/image`, layout shift held at ~0. On a simulated slow-4G mobile profile the home page scores around 80, limited by the hero image and shared JavaScript.
- **Real-world details.** Hydration-safe persisted stores, a no-flash theme script, session guard that applies bans and role changes on the next page load, soft deletes that keep access for enrolled learners, print styles for receipts and certificates.

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, React Compiler), React 19, TypeScript (strict) |
| UI | Tailwind CSS 4, shadcn/ui on Base UI, lucide icons, Recharts, dnd-kit, sonner, cmdk |
| Data & state | TanStack Query, Zustand, Zod 4, react-hook-form |
| i18n | next-intl 4 (English, Arabic, RTL) |
| Testing | Vitest, Testing Library, Playwright, axe-core |

## Getting started

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev          # http://localhost:3000  (redirects to /en)
```

Demo accounts (password `demo1234`), also available as one-click buttons on the login page:

| Role | Email |
| --- | --- |
| Student | `student@knowledgewave.dev` |
| Instructor | `instructor@knowledgewave.dev` |
| Admin | `admin@knowledgewave.dev` |

Try these too: coupons `WAVE10` and `STUDENT20`; test card `4242 4242 4242 4242` succeeds (any future expiry, any CVC) and `4000 0000 0000 0002` is declined.

In mock mode all data lives in your browser (localStorage for records, IndexedDB for uploaded videos), so it persists between visits on the same browser. Profile → "Reset demo data" starts over.

### Running it: mock or real backend

Copy `.env.example` to `.env`. `NEXT_PUBLIC_API_MODE` is read when the app starts or builds, so restart `npm run dev` after changing it.

| Mode | `.env` | Needs |
| --- | --- | --- |
| `mock` (default) | `NEXT_PUBLIC_API_MODE=mock` | nothing |
| `http` | `NEXT_PUBLIC_API_MODE=http`, `API_ORIGIN=http://localhost:4000`, `NEXT_PUBLIC_UPLOAD_ORIGIN=http://localhost:4000` | the [backend](https://github.com/ahmed96-sudo/KnowledgeWaveBackend) cloned next to this repo (`../KnowledgeWaveBackend`), running and seeded (`docker compose up -d`, `npm run seed`, `npm run dev`) |

In http mode run the app on **port 3000** (the backend's `CORS_ORIGIN`). The browser only talks to the Next origin: `/api/*` is rewritten to `API_ORIGIN`, except video uploads, which go straight to `NEXT_PUBLIC_UPLOAD_ORIGIN` because Next's rewrite refuses request bodies over 10 MB. Set `NEXT_PUBLIC_DEMO_ACCOUNTS=true` to keep the one-click demo logins (they only exist after the backend's `npm run seed`).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests against the mock (builds the app, port 3200) |
| `PW_API_MODE=http npm run e2e` | The same suite against the real backend (port 3000, one test at a time; needs a freshly seeded backend DB and `npm run dev` stopped; see [`docs/11-testing.md`](docs/11-testing.md)) |
| `npm run e2e:ui` | Playwright's interactive runner |
| `npx tsx scripts/export-seed.ts` | Export the seed catalog to `docs/seed/*.json` |

First time running Playwright on a machine: `npx playwright install chromium` (or use an installed browser with `PW_CHANNEL=chrome npm run e2e`). The end-to-end tests run with the browser offline (YouTube and every other outside request are replaced by local stubs, see `e2e/test.ts`), so they do not depend on the internet or on YouTube.

## Project structure

```
src/
  app/[locale]/       Routes: (site) pages, (app) immersive player, role areas
  components/         UI by feature: home, course, player, student, instructor, admin, …
  lib/
    schemas/          Zod schemas (the data contract)
    api/              The swappable API layer + TanStack Query hooks
    learning/         Pure rules: XP, badges, quizzes, coupons, cards
    data/             Seed + overlay merge, audit log
    mock-data/        Bilingual seed content
  stores/             Zustand stores (session, cart, prefs)
  messages/           en.json, ar.json
e2e/                  Playwright specs
docs/                 Detailed documentation
```

## Documentation

Everything is explained in [`docs/`](docs/README.md): architecture, the data layer, auth and roles, each feature area, testing, a file-by-file index, plus the API contract and a manual test checklist.

## Backend integration

The front end talks to a separate Express + PostgreSQL API, [KnowledgeWaveBackend](https://github.com/ahmed96-sudo/KnowledgeWaveBackend). The documents behind it:

- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md): the HTTP contract (data model, every endpoint, business rules, auth and audit semantics). The API base path is `/api`.
- [`docs/MANUAL_TEST_CHECKLIST.md`](docs/MANUAL_TEST_CHECKLIST.md): what to click through by hand against the real backend (email, expiry, layout with real data, Arabic).
- [`docs/01-architecture.md`](docs/01-architecture.md) and [`docs/11-testing.md`](docs/11-testing.md): how the mock and http layers fit together and how both are tested.

## Known limitations

- Mock mode: data and uploaded videos are local to one browser, and the instructor and admin charts blend real activity with generated demo numbers (labelled in the UI). In http mode the numbers are real.
- Payments are simulated in both modes (the backend has a single gateway boundary to replace); the backend sends real e-mails (password reset, admin reset) through its SMTP server (Mailpit in development). Contact and newsletter e-mails are still simulated in mock mode.
- Course videos are YouTube embeds credited to their channels; they are used for demonstration only.

## License

Portfolio project.
