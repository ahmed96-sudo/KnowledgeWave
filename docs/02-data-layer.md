# 02 · Data layer

This is the most important document for understanding (and later replacing) the mock backend. It covers the schemas, the seed data, the mock database, how edits are merged with seed data, the audit log, and the pure learning rules.

## 1. Schemas: the contract (`src/lib/schemas/`)

Everything is defined once as a Zod schema; TypeScript types are inferred (`z.infer`). The backend should treat these as its API contract.

| File | Defines |
| --- | --- |
| `common.ts` | `Localized` (`{en, ar}`), `VideoSource` (YouTube range or uploaded asset), `Role`, `Level`, `Locale` |
| `course.ts` | `Category`, `Instructor`, `Lesson`, `Section`, `QuizQuestion`, `Course`, `Review`, `Roadmap`, `Testimonial` |
| `user.ts` | `User`, `Account` (adds password/ban/delete fields), login/register/forgot/contact form schemas |
| `learning.ts` | `UserData` (everything one learner owns) and its parts: progress, notes, orders, XP events, quiz attempts, notifications, certificates, settings; plus `QaThread`, profile/password/review input schemas |
| `admin.ts` | `Coupon`, `AuditEntry` |
| `index.ts` | Re-exports all of the above |

Points worth noticing:

- **`VideoSource`** is a discriminated union. A `youtube` source has an 11-character `id` plus optional `start`/`end` seconds, which is how one long YouTube video becomes nine timed "Part n" lessons. An `upload` source holds an `assetId` pointing at a file.
- **`Course.status`** is `draft | published | archived`; **`deletedAt`** is a soft delete. Only published, non-deleted courses are public.
- **`Course.quiz`** is optional. When absent, the category quiz bank is used (`quizForCourse`).
- **`UserData`** is one big record per learner. In a relational database it splits into several tables (see `docs/BACKEND_SPEC.md`), but the frontend treats it as one object because that made the pure learning rules simple.
- Form schemas use **message keys** (`"passwordShort"`) instead of English text; the UI translates them from `messages/*.json` → `errors`.

## 2. Seed data (`src/lib/mock-data/`)

| File | Content |
| --- | --- |
| `categories.ts` | 8 categories (development, design, computer-science, data-science, business, marketing, personal-development, art-culture) |
| `courses.ts` | 26 bilingual courses, each one YouTube video cut into 3 sections of 3 timed lessons (ids like `javascript-complete-guide-s1-l1`) |
| `instructors.ts` | 12 instructor profiles |
| `reviews.ts` | Seed reviews per course |
| `roadmaps.ts` | 6 learning roadmaps (ordered course slugs) and 3 testimonials |
| `quizzes.ts` | One 4-question quiz per category (`quizBank`), `quizForCourse(course)` picks the course's own quiz first, then the category bank |
| `qa.ts` | One seeded Q&A thread with an instructor reply on the first lesson of every course |
| `users.ts` | Three demo accounts (password `demo1234`): student, instructor, admin |

The same data is exported as JSON in `docs/seed/` (`npx tsx scripts/export-seed.ts`) so a backend can load an identical catalog.

Seed data is **never copied into storage**. Only things users create or change are stored (an "overlay"). That keeps the stored blob small and means improving the seed data later needs no migration.

## 3. The mock database (`src/lib/db.ts`)

One JSON blob in `localStorage` under the key `kw-db-v1`, validated with a Zod `DbSchema` every time it is read (so corrupted or old data falls back to a fresh seed instead of crashing).

```
Db {
  version: 1
  users:         Record<userId, UserData>        learner records (created lazily)
  qa:            QaThread[]                      Q&A threads
  courses:       Record<slug, Course>            overlay: created/edited courses
  categories:    Record<slug, Category>          overlay
  instructors:   Record<id, Instructor>          overlay
  accounts:      Record<id, Account>             the account registry (login looks here)
  coupons:       Record<CODE, Coupon>
  hiddenReviews: Record<reviewId, true>          moderation flags
  audit:         AuditEntry[]                    newest first
}
```

Key functions:

- `readDb()` / `writeDb()` / `updateDb(fn)`: read, write, read-modify-write.
- `getUserData(userId)`: returns a learner's record, creating it on first access. The demo student (`u-student`) is created with a lived-in history by `lib/learning/seed.ts` (one finished course, two in progress, a 12-day streak, a quiz, a review, a note). Everyone else starts empty.
- `allUsersData()`: makes sure *every* account has a record, then returns all of them. Instructor and admin pages need this ("all learners").
- `readEntry(table, key)` / `writeEntry(table, key, value)`: generic table access that the audit log uses to snapshot and restore. Passing `undefined` deletes the entry.
- `listAccounts`, `getAccount`, `findAccountByEmail`: the account registry.
- `resetDb()`: wipes everything (the "Reset demo data" button).

Because of `skipHydration` and server rendering, `readDb()` returns a fresh seed when `localStorage` doesn't exist (on the server).

## 4. Seed + overlay merge (`src/lib/data/catalog.ts`)

Reads go through this file, never straight to the seed arrays:

- `allCourses()`: seed courses overlaid with stored edits, soft-deleted removed. `allCoursesWithDeleted()` keeps them (admin "Deleted" tab).
- `publicCourses()`: `allCourses()` filtered to `status === "published"`. This is what the catalog, search and home page use.
- `getCourseAny(slug)`: any non-deleted course in any status (the player, the builder and enrolled learners need drafts).
- `allCategories()`, `allInstructors()`, `findActiveCoupon(code)`.
- `reviewsFor(course)`: seed reviews plus reviews written by learners (read from every learner's `UserData.reviews`), minus anything an admin hid. `allReviews()` includes hidden ones for moderation.

The overlay rule is one function: start with a map of the seed items, then overwrite with stored items of the same id. A stored item carrying `deletedAt` is a soft delete; deleting never removes seed data, it overlays a marked copy.

## 5. Query and search logic

- `lib/catalog.ts`: `queryCourses(all, query)` does filtering (text, category, level, language, free/paid, minimum rating), sorting (popular, rating, newest, price), pagination, and **facet counts** (each facet's count ignores its own filter so users can see alternatives). `recommendCourses` ranks by viewed categories, rating, bestseller flag and popularity.
- `lib/search.ts`: `normalize()` lowercases, strips Arabic diacritics and unifies letter variants (أ إ آ → ا, ى → ي, ة → ه) so Arabic search is forgiving. `searchCorpus` scores courses, categories and instructors; prefix matches rank higher.

## 6. The audit log (`src/lib/data/audit.ts`)

Goal: an admin can see every admin change and undo it.

Every admin change is expressed as: **"set `table[key]` to a new value."** `commitChange(ctx, change)`:

1. reads the current value (`before`),
2. writes the new value,
3. if the actor is a real admin, appends an `AuditEntry` holding `before` and `after`.

Because the entry stores both snapshots, **any change is revertible**:

- `revertAudit(ctx, id, force)` restores `before`. First it compares the *current* value with the entry's `after`. If something else changed it since, it throws `ConflictError` unless `force` is true (the UI shows a "Revert anyway" dialog). The comparison uses canonical JSON (sorted keys, undefined dropped) so key order cannot cause false conflicts.
- A revert is itself logged as a new entry (`action: "revert"`, `revertOf: <id>`), and the original gets `revertedBy`. Reverting a revert therefore acts as **redo**.
- `ChangeContext` carries `actor` (the real admin) and optionally `actingAs` (the user the admin is impersonating), so the log can say "Admin, acting as Amira".

Tables the log can address: `courses`, `categories`, `instructors`, `accounts`, `coupons`, `hiddenReviews`, `users` (learner records).

## 7. Learning rules (`src/lib/learning/`)

Pure functions with no storage or React. These are the business rules a backend must reproduce.

| File | What it does |
| --- | --- |
| `actions.ts` | State transitions over one `UserData`: `enroll`, `completeLesson`, `savePosition`, `addNote`, `deleteNote`, `toggleWishlist`, `placeOrder`, `submitQuiz`, `submitReview`, `markRead`, `updateProfile`, and `settle`. None mutates its input. |
| `gamification.ts` | XP values (`lesson 20`, `courseComplete 150`, `quizPass 50`, `quizPerfectBonus 25`, `quizRetry 5`, `review 15`), level formula (level *n* starts at `50·n·(n−1)` XP), streaks, the 9 badge definitions and their unlock tests, `computeStats` |
| `progress.ts` | `courseProgress` (done / percent / which lesson to resume), `adjacentLessons`, `isEnrolled` |
| `quiz.ts` | `gradeQuiz`: unanswered counts as wrong; pass mark 70% |
| `coupons.ts` | `priceCart(prices, coupon)`: subtotal, discount rounded to cents, total |
| `card.ts` | Brand detection, Luhn check, number/expiry formatting, `CheckoutSchema`, the decline test number |
| `leaderboard.ts` | Mock peers plus the learner, ranked by weekly XP |
| `resources.ts` | Markdown generators for downloadable course sheets and notes |
| `dates.ts` | Local-day keys, week boundaries (week starts Monday) |
| `seed.ts` | Builds the demo student's history using the same actions the app uses |

`settle(before, after, now)` is the heart of gamification: after any action it computes stats, awards any newly unlocked badges (stored in `UserData.badges` with a timestamp and announced with a notification), detects level-ups, and returns `Effects` for the toasts.

## 8. Analytics (`src/lib/analytics.ts`)

Instructor and admin charts mix **real** activity in this browser (enrollment dates) with a **deterministic demo baseline**: a seeded random generator keyed by course slug and date, so numbers are stable between visits. Net revenue = price × (1 − 15% platform fee). The UI labels the demo portion. A real backend replaces this with aggregate queries.

## 9. Uploaded video storage (`src/lib/storage/`)

- `video-store.ts`: videos are Blobs in IndexedDB via `idb-keyval` (localStorage is far too small), key `kw-video:<assetId>`.
- `upload.ts`: `uploadVideo(file, onProgress)` reads the file in 4 MB slices (so the progress bar reflects real work), stores it, then `readVideoMeta` extracts the duration and a poster frame by loading the file into a hidden `<video>`. It handles WebM recordings that report an infinite duration by seeking far forward. Limit: **500 MB**, MP4 or WebM only (`validateVideoFile` in `lib/builder/draft.ts`).

Uploaded videos therefore exist only in the browser that uploaded them. This disappears once a real file store (S3/R2) exists.
