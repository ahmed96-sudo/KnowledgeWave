# 07 · Course player and quizzes

Routes: `src/app/[locale]/(app)/learn/[slug]/…` (the immersive layout with no site header). Components: `src/components/player/`.

| URL | Component | Purpose |
| --- | --- | --- |
| `/learn/[slug]` | `PlayerPage` | Opens the lesson the learner should resume (`courseProgress().resumeLessonId`) |
| `/learn/[slug]/[lessonId]` | `PlayerPage` | Watch one lesson |
| `/learn/[slug]/quiz` | `QuizPage` | Final quiz |

## How a course plays

Seeded courses are **one long YouTube video cut into nine timed lessons** ("Part 1" … "Part 9", in 3 sections of 3): each lesson is a `VideoSource` of type `youtube` with `start` and `end` seconds. Instructor-built courses can mix YouTube lessons and uploaded files.

`LessonPlayer` (`lesson-player.tsx`) picks the implementation by `source.type` and is **keyed by lesson id**, so each lesson gets a fresh player:

- `youtube-player.tsx` uses the YouTube IFrame API (`youtube-api.ts` loads the script once). It reports position every second through `onTick` (relative to the lesson's `start`), fires `onEnded` at the end (and also if the time passes `end - 0.5` in case the ENDED event is missed), and exposes `getTime`/`seekTo` through `controlsRef` (used by the notes panel). If the API is blocked (ad blockers) after 8 seconds, it falls back to a plain embed and shows a notice that progress must be marked manually.
- `uploaded-video.tsx` plays an instructor-uploaded file from IndexedDB through an object URL, with the same contract.
- `video-source-view.tsx` renders any `VideoSource` for the public preview. YouTube loads only after a click (faster page, fewer third-party requests).

## `PlayerPage`: what it does

- **Gate**: if the learner isn't enrolled, an `EnrollGate` offers Buy (adds to the cart and goes to checkout) or free Enroll. Draft/unpublished courses stay playable for already-enrolled learners.
- **Header**: back link, course title, "Lesson n of N", percentage, theater toggle, shortcut help, language and theme controls.
- **Theater mode** (real): the layout is a three-area CSS grid. Normal mode: video and info on the left, curriculum sidebar on the right. Theater: the video spans the full viewport width on a black band and the info and sidebar sit below. Only classes change, so **the video keeps playing when you toggle** (a test verifies this). The choice persists in `localStorage` (`kw-theater`), the **T** key toggles it, and it does not force dark mode. The grid has `data-theater` and the toggle `data-testid="theater-toggle"` for tests.
- **Progress tracking**: the player ticks once a second; every 10 seconds of watching (and on tab hide, page leave and unmount) the page calls `studentApi.savePosition` silently, which stores the resume position and adds watch time to today's activity (capped at 120 seconds per save, so a stuck timer cannot inflate the numbers).
- **Completing**: "Mark complete" or reaching the end calls `completeLesson`. If it was the last lesson, a completion dialog offers the quiz, the certificate and a review. If the learner's `autoplayNext` setting is on, finishing a lesson navigates to the next with `?play=1`, which makes that lesson autoplay.
- **Keyboard shortcuts**: `N` next, `P` previous, `M` mark complete, `T` theater, `?` help dialog. Ignored while typing in inputs and when modifier keys are held.
- **Tabs below the video**: Overview, Notes, Q&A, Resources.
- **Sidebar**: `curriculum-sidebar.tsx` lists sections and lessons with completed checks and the current lesson highlighted.

## Notes (`notes-panel.tsx`)

Add a note at the current video time (`controls.getTime()`), shown with a clickable timestamp that seeks the video. Press Ctrl/⌘+Enter to save. Delete per note. Notes are per lesson and stored in `UserData.notes`. The "Download notes" button generates a Markdown file in the browser (`lib/learning/resources.ts` + `lib/download.ts`).

## Q&A (`qa-panel.tsx`)

Threads are per lesson (`QaThread`: author, text, replies). Learners ask; instructors (and admins) reply from the player or from the instructor Q&A inbox. Threads are stored globally (`db.qa`), not per learner. Seed data has one answered question on the first lesson of every course.

## Resources (`resources-panel.tsx`)

Real downloads generated in the browser: a course cheat sheet (outcomes, requirements and outline as Markdown) and the lesson notes. No server needed, so they work in a live demo.

## Quiz (`quiz-page.tsx`)

- **Locked** until the learner is enrolled and has completed every lesson (an explanatory empty state otherwise).
- Questions: the course's own quiz (`course.quiz`) if the instructor wrote one, else the category bank (`quizForCourse`). 4 options each, one correct answer.
- **Timed**: 45 seconds per question; when time runs out, unanswered questions count as wrong and the quiz auto-submits. A running timer is shown.
- Keyboard-friendly answer selection; progress through the questions with a progress bar.
- **Grading** (`lib/learning/quiz.ts`): pass mark 70%. `studentApi.submitQuiz` stores the attempt (answers, score, duration) and awards XP (first pass 50, +25 if perfect; later attempts 5).
- **Result screen**: pass/fail, score, XP, and a review of every question showing the learner's answer, the correct answer, and in the failing case a Retry button. Passing shows the certificate link when available.

## Types shared in the folder

`types.ts` defines `PlayerProps` (the contract any video implementation must meet: `source`, `title`, `resumeAt`, `autoplay`, `controlsRef`, `onTick`, `onEnded`) and `PlayerControls` (`getTime`, `seekTo`).
