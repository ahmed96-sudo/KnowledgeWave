# 06 · Student area

Everything a signed-in learner sees outside the player: dashboard, my courses, wishlist, orders, certificates, notifications, profile and settings. Routes are in `src/app/[locale]/(site)/(student)/`; components in `src/components/student/`.

## Shell and access

- `student-shell.tsx` wraps all of these pages: a sidebar (desktop) or horizontally scrolling tab bar (mobile) with the unread-notification count, inside `RequireUser`.
- `require-user.tsx` waits for the persisted session to load, then renders its children only for a signed-in user (the proxy already redirects guests; this avoids a flash).
- Data comes from one hook, **`useUserData()`** (`lib/api/student-hooks.ts`): it fetches the learner's whole `UserData` and also derives `stats` (level, XP, streak…) with `computeStats`. Nearly every page here is a different view of that one record.

## Dashboard (`student-dashboard.tsx`)

Instructors and admins who land here are redirected to their own area. For students it shows:

- **Stat cards** (`stat-card.tsx`): level and XP progress bar, current streak, lessons done, minutes learned.
- **Continue learning** (`continue-learning.tsx`): the course you were last in, with a resume button (`courseProgress().resumeLessonId`).
- **Weekly goal ring** (`weekly-goal.tsx`): lessons completed this week against `settings.weeklyGoal`.
- **Activity chart** (`activity-chart.tsx`): Recharts bar chart of learning minutes over the last 7 days, with an accessible text summary for screen readers.
- **Badges** (`badges-grid.tsx`, `badge-icon.tsx`): the 9 badges, locked and unlocked.
- **Leaderboard** (`leaderboard-card.tsx`): weekly XP ranking. The "peers" are mock; the learner is merged in.
- **Recommended courses**: based on the categories of the courses you are enrolled in.

## Gamification

Defined in `lib/learning/gamification.ts` and applied by `settle()` after every action:

- XP: lesson 20, finishing a course 150, passing a quiz 50 (+25 for 100%), a retry 5, first review 15.
- Level *n* starts at `50·n·(n−1)` XP (0, 100, 300, 600, 1000…).
- Streak: consecutive active days (30+ seconds of watch time or any XP). Yesterday still counts, so a streak survives until midnight of the next day.
- Badges: first lesson, graduate, 3-day and 7-day streaks, quiz ace, reviewer, curious mind (3 enrollments), marathoner (10 lessons), level 5.
- Toasts for XP, level-ups, badges and certificates are produced by `useEffectToasts()` from the `Effects` object an action returns.

## My courses (`my-courses.tsx`)

Tabs: all, in progress, completed. Each row shows a progress bar and a Continue button; completed courses show a "Completed" badge and the Review button, which opens `review-dialog.tsx` (star rating + comment, validated with `ReviewInputSchema`; the first review awards XP; editing a review updates it).

## Wishlist (`wishlist-page.tsx`)

Courses saved with the heart (`toggleWishlist`). Enrolling removes the course from the wishlist automatically (done in `A.enroll`).

## Orders and receipts (`orders.tsx`)

`OrdersList` lists past orders (id like `KW-XXXXXX`, total, status paid or refunded). `OrderReceipt` (`/orders/[id]`) is a printable receipt with items, coupon discount, card brand and last four digits. Print styles hide the chrome (`print:hidden`).

## Certificates (`certificates.tsx`)

A certificate is created when the last lesson of a course is completed (`A.completeLesson`). `CertificatesList` shows them; `CertificateView` (`/certificates/[id]`) is a printable certificate with the course title, learner name, issue date and certificate id, in the active language and direction.

## Notifications (`notifications-page.tsx`, `layout/notification-bell.tsx`)

Notifications are created by actions (enrolled, order confirmed, certificate ready, badge unlocked, level reached). The header bell shows the unread count; the page lists them with kind-specific icons and "mark all as read".

## Profile and settings (`profile-page.tsx`)

Tabs:

- **Profile**: name (stored on the account, because the session and reviews read it from there) and bio (max 240 characters), and the weekly goal (1–30).
- **Password**: current / new (min 8) / confirm, validated with `PasswordChangeSchema`; the wrong current password shows an error.
- **Preferences**: email notifications, product updates, autoplay next lesson, and theme.
- **Demo data**: "Reset demo data" wipes the mock database (`studentApi.resetDemo`). This disappears when a backend exists.

## API surface used (`studentApi`: `lib/api/mock/student.ts` and `lib/api/http/student.ts`)

`getData`, `enroll`, `completeLesson`, `savePosition`, `addNote`, `deleteNote`, `toggleWishlist`, `markNotificationsRead`, `submitReview`, `updateProfile`, `updateSettings`, `submitQuiz`, `checkout`, `getLeaderboard`, `getQa`, `askQuestion`, `replyToQuestion`, `resetDemo`. They all go through one internal helper, `commit(userId, transition, opts)`, which loads the record, applies a pure transition, settles badges/levels, and saves. When an admin is acting as the learner and `opts.audit` is set, the change is written through the audit log instead (so it can be reverted).
