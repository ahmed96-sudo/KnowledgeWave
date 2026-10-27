# KnowledgeWave

A bilingual (English / Arabic) e-learning platform: a public course catalog, a full learning experience with a video player, quizzes, XP and certificates, and complete instructor and admin consoles. Built as a portfolio project to show production-style front-end engineering.

> **Status:** the front end is complete and runs on its own against a realistic in-browser mock backend. The Node.js / Express API with session-cookie auth is the next milestone; the data layer was designed so it can be swapped in without touching the UI (see [Backend integration](#backend-integration)).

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

- **Swappable backend by design.** Every component talks to async functions in `src/lib/api`; the mock behind them (seed data + a localStorage overlay) validates its storage with Zod and mirrors the rules a server must enforce.
- **Typed contract.** One set of Zod schemas defines every entity; TypeScript types are inferred from them, and forms reuse the same schemas.
- **Pure business rules.** XP, levels, streaks, badges, quiz grading, coupon pricing and state transitions are pure functions with unit tests, separate from storage and UI.
- **Reversible admin actions.** The audit log stores before/after snapshots, compares them canonically to detect conflicts, and treats a revert as just another change, so redo comes for free.
- **Internationalisation done properly.** next-intl with ICU plurals (including Arabic's six plural forms), logical CSS properties instead of per-direction styles, Arabic-aware search normalisation, parity tests that fail if the two languages drift.
- **Accessibility.** Automated axe-core audits (WCAG 2 A/AA, including colour contrast, in light and dark) on about 30 pages, keyboard-operable drag and drop, focus-trapped dialogs, a skip link, labelled controls.
- **Tested at two levels.** 138 unit tests (Vitest) and 95 end-to-end tests (Playwright) over every role, run against a production build.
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

All data lives in your browser (localStorage for records, IndexedDB for uploaded videos), so it persists between visits on the same browser. Profile → "Reset demo data" starts over.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (builds the app and serves it on port 3200) |
| `npm run e2e:ui` | Playwright's interactive runner |
| `npx tsx scripts/export-seed.ts` | Export the seed catalog to `docs/seed/*.json` |

First time running Playwright on a machine: `npx playwright install chromium` (or use an installed browser with `PW_CHANNEL=chrome npm run e2e`). A few player tests load YouTube and need internet access.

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

Everything is explained in [`docs/`](docs/README.md): architecture, the data layer, auth and roles, each feature area, testing, a file-by-file index, plus two handover documents for the backend work.

## Backend integration

The Express API is the next step. Two documents prepare it:

- [`docs/BACKEND_SPEC.md`](docs/BACKEND_SPEC.md): the complete contract (data model, every endpoint with request and response types, business rules, auth and audit semantics, build order).
- [`docs/CONNECT_BACKEND.md`](docs/CONNECT_BACKEND.md): what to change in this front end to connect it (dual mock/HTTP mode, auth and proxy changes, the few components that bypass the API layer, test strategy).

## Known limitations (until the backend exists)

- Data and uploaded videos are local to one browser.
- Instructor and admin charts blend real activity with generated demo numbers (labelled in the UI).
- Payments, e-mails (password reset, contact, newsletter) are simulated.
- Course videos are YouTube embeds credited to their channels; they are used for demonstration only.

## License

Portfolio project.
