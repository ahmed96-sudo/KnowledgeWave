# Manual test checklist (http mode, against the real backend)

The automated suites cover the logic (unit tests, mock e2e, http e2e). This list is for what a person has to look at: email,
time-based behaviour, layout with real data, and Arabic. Tick it before a release or a demo.

**Setup**

1. Backend: `docker compose up -d`, `npx prisma migrate reset --force && npm run seed`, `npm run dev` (in `../KnowledgeWaveBackend`).
2. Frontend `.env`: `NEXT_PUBLIC_API_MODE=http`, `API_ORIGIN=http://localhost:4000`, `NEXT_PUBLIC_UPLOAD_ORIGIN=http://localhost:4000`
   (large uploads go straight to the API, the Next rewrite refuses bodies over 10 MB). Then `npm run dev` on **port 3000**
   (the backend's `CORS_ORIGIN`).
3. Accounts (password `demo1234`): `student@`, `instructor@`, `admin@knowledgewave.dev`. Mail UI: http://localhost:8025.
   Cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined.
4. The login limit is 10 per 15 minutes per IP. If you see "Too many attempts", wait (the response says how long).

## Accounts and sessions

- [ ] Log in as each role; the header, menu and landing area match the role.
- [ ] Log out; the protected pages redirect to login and keep `?next=`.
- [ ] Wrong password shows "Incorrect email or password".
- [ ] **Ban**: as admin ban a student who is signed in in another browser. Their next click/reload signs them out with
      "session expired" and they cannot log in again (the login says the account is suspended).
- [ ] **Delete** a user the same way: their next request signs them out.
- [ ] **Role change**: promote a student to instructor; after a reload the instructor area is available.
- [ ] **Forgot password**: request a reset; the email arrives in Mailpit; the link opens `/reset-password?token=…`.
      - [ ] Setting a new password works once; the old link then says "expired or already used".
      - [ ] A link older than **10 minutes** says the same.
      - [ ] The new password logs in; every old session of that user is signed out.
- [ ] **Change password** (Profile → Security): wrong current password is refused; success keeps you signed in.
- [ ] **Act as**: admin → Users → "Act as this user". Banner is visible, `/admin` still opens, a reload keeps the banner,
      Profile → Security shows the "this changes YOUR admin password" notice, Exit restores the admin. Everything done while acting
      is in the audit log with "(as …)".

## Learning

- [ ] Home page counts (courses, instructors) match the catalog; an empty catalog shows dashes, not zeros or crashes.
- [ ] Catalog filters, sort, paging and search (also in Arabic, e.g. letter variants) work with the 26 seeded courses.
- [ ] Course page: reviews, related courses, curriculum, free preview.
- [ ] Enrol in a free course; complete lessons with the button, the `M` key and by letting a video end; XP/badge toasts appear once each.
- [ ] Notes, wishlist heart (twice), notifications "mark all read", profile edit (name updates in the header), weekly goal.
- [ ] Leaderboard shows others as "First L." and your own row highlighted.
- [ ] **Quiz**: locked until every lesson is done; passing shows the review with the right answers; retry works;
      the timer ending submits once.
- [ ] **Course without a quiz** (create one in a category that has no question bank): the quiz link is absent when the course is
      complete, the quiz URL says "This course has no quiz", the certificate still arrives when the last lesson is done.
- [ ] Certificate page prints.

## Commerce

- [ ] Add paid courses to the cart; coupons `WAVE10` / `STUDENT20` apply; an unknown code says it isn't valid.
- [ ] Contact form and footer newsletter: submitting sends the message (check Mailpit: the contact mail goes to `CONTACT_TO`); the hidden field is not reachable with the keyboard.
- [ ] Pay with the success card: receipt page, courses appear in "My courses", notification arrives.
- [ ] Declined card shows the message and creates no order; then paying with a good card on the **same cart** works.
- [ ] Double-click **Pay**: exactly one order.
- [ ] Reload during "Processing…" and pay again: still one order for that purchase.

## Instructor

- [ ] Dashboard, students, questions, analytics show real (small) numbers with no "demo" labels; empty states are friendly on a new instructor.
- [ ] Create a course with a YouTube lesson and an **uploaded video** (50 MB MP4): progress bar moves, the video plays for a learner
      with seeking, and a learner who isn't enrolled cannot stream it.
- [ ] Start a large upload and press **Cancel upload**: it stops, no error, the field is back to empty; the note says unfinished uploads are discarded after a day.
- [ ] Upload a `.txt` renamed to `.mp4`, an empty file, and a file over **500 MB**: each is refused with its own message.
- [ ] A 500 MB upload completes (`E2E_BIG_UPLOAD=1 PW_API_MODE=http npx playwright test e2e/http-flows.spec.ts` automates it).
- [ ] Publish, unpublish, delete; a draft is invisible to the public; double-click Publish creates one course.
- [ ] Reply to a question; mark it resolved.
- [ ] Admin → new course: the instructor dropdown starts on a real instructor; with no instructors at all it says "Create an instructor first".
- [ ] Slow request: while a retried checkout is still being processed by the server, a "Still processing…" toast shows instead of an error.

## Admin

- [ ] Overview says "Gross sales"; the instructor dashboard says "Earnings … after the 15% platform fee".
- [ ] Users: search, role filter, edit (a taken email shows an error), ban/unban, delete/restore, **reset password** (toast says it was
      emailed; the email is in Mailpit and contains a working one-time password).
- [ ] Learning data dialog: enrol (course list loads), unenrol (progress is kept, re-enrol restores it), reset progress, refund
      (double click = one refund; access removed).
- [ ] Reviews: hide/restore (the course rating does not change; the page says so).
- [ ] Categories and coupons: create, edit, delete, restore; creating a duplicate shows the inline error.
- [ ] **Audit**: filter by type, data type and person; with more than 20 entries the pager appears and a filter returns to page 1.
- [ ] **Audit**: revert a change; revert it again (= redo); revert an older change after a newer one → conflict dialog with the server's
      reason → "Revert anyway"; a stale list entry says "already reverted".

## Look and feel with real data

- [ ] `/ar`: every page above is right-to-left, numbers are localised, long Arabic course titles wrap without overflowing.
- [ ] Dark theme on a few pages (dashboard, admin audit, player).
- [ ] 390 px phone width: no horizontal scroll on learner, instructor and admin pages.
- [ ] **Fresh server** (`npm run seed:base` only, no demo data): home, catalog, roadmaps, instructors, testimonials, orders and
      dashboards show empty states instead of errors.
- [ ] Failed requests: stop the backend and click around: toasts say something went wrong. A server error (500) also says "Reference: …"; that id is in the backend log line of the request (`X-Request-Id`).
- [ ] Rate limit: submit the contact form 6 times in an hour (limit 5): the 6th says "Too many attempts". Same for 11 wrong logins.

## Automated runs

| What | Command |
| --- | --- |
| Types, lint, unit tests | `npm run typecheck && npm run lint && npm test` |
| e2e on the mock (default, no backend) | `npm run e2e` |
| e2e on the real backend | stop `npm run dev`, reset + seed the backend DB, then `PW_API_MODE=http npm run e2e` |

http runs log in once per role (sessions are kept in `e2e/.auth`), run one test at a time, build in http mode on port 3000,
and skip the specs that need the mock's per-browser database (each skip says why). `e2e/http-flows.spec.ts` creates its own
learner and course and deletes what it can afterwards (soft deletes: the users/courses stay visible to the admin).
