# KnowledgeWave documentation

How to read this: if you are reviewing the code to understand it, read **01 → 12 in order**. Each document explains one slice of the app in prose (what it does, why it is built that way, which files are involved) and does not go line by line. Use **12-file-index** whenever you want to find where something lives.

| # | Document | What it explains |
| --- | --- | --- |
| 01 | [Architecture](01-architecture.md) | The swappable mock/http backend layer, folders, route groups, providers, a worked data-flow example |
| 02 | [Data layer](02-data-layer.md) | Schemas, seed data, the mock database, the seed + overlay merge, the audit log, the learning rules |
| 03 | [Auth and roles](03-auth-and-roles.md) | Roles, the session (mock and real), route protection, bans, "act as", password reset |
| 04 | [i18n and theming](04-i18n-and-theming.md) | English/Arabic, RTL, number formats, design tokens, dark mode, contrast tokens |
| 05 | [Public site](05-public-site.md) | Header/footer/search/palette, home, catalog, course page, static and auth pages |
| 06 | [Student area](06-student-area.md) | Dashboard, gamification, my courses, orders, certificates, notifications, profile |
| 07 | [Player and quiz](07-player-and-quiz.md) | The YouTube/uploaded player, theater mode, progress tracking, notes, Q&A, quizzes |
| 08 | [Commerce](08-commerce.md) | Cart, coupons, checkout, test cards, refunds |
| 09 | [Instructor area](09-instructor-area.md) | Dashboard, the four-step course builder, uploads, students, Q&A, analytics |
| 10 | [Admin area](10-admin-area.md) | Users, content management, the audit log with revert/redo, act-as |
| 11 | [Testing](11-testing.md) | Vitest and Playwright: what each file proves, how to run, how to write more |
| 12 | [File index](12-file-index.md) | Every source file with its purpose and feature |

## Handover documents (the backend work: both parts are done)

| Document | For whom |
| --- | --- |
| [BACKEND_SPEC.md](BACKEND_SPEC.md) | Engineers **building the Node/Express backend**. Self-contained: stack, data model, every endpoint with request/response types, business rules, auth, audit, uploads, build order, and the Zod schemas in an appendix. |
| [CONNECT_BACKEND.md](CONNECT_BACKEND.md) | Engineers **connecting this front end to that backend** afterwards: which files to change and why, behaviour differences, test strategy, a checklist. |
| [FRONTEND_SESSION_PROMPT.md](FRONTEND_SESSION_PROMPT.md) | The phase-by-phase prompt that was used to connect the front end (kept as a record of what was done and why). |
| [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) | What to click through by hand against the real backend (email, expiry, layout with real data, Arabic). |
| [seed/](seed/) | The seed catalog as JSON (`npx tsx scripts/export-seed.ts` regenerates it). |

## Quick facts

- 26 courses, 12 instructors, 8 categories, 6 roadmaps; English and Arabic.
- Roles: student, instructor, admin. Demo password for the three seeded accounts: `demo1234`.
- Test commands: `npm run typecheck`, `npm run lint`, `npm test` (203 tests), `npm run e2e` (97 mock tests; `PW_API_MODE=http npm run e2e` runs the real-backend version).
