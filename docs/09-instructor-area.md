# 09 · Instructor area

Routes: `src/app/[locale]/(site)/(instructor)/instructor/…`. Components: `src/components/instructor/`. API: `instructorApi` (façade `src/lib/api/instructor.ts`; `lib/api/mock/` and `lib/api/http/`) and `instructor-hooks.ts`.

Access: instructors and admins (an admin acting as an instructor sees that instructor's data). A user's `instructorId` links their account to a public instructor profile; courses belong to an `instructorId`. Rule in the API (`canManage`): admins can manage any course, instructors only their own; otherwise `ApiError("forbidden")`.

## Pages

| URL | Component | What it shows |
| --- | --- | --- |
| `/instructor` | `dashboard.tsx` | Totals (students, 30-day earnings, average rating, published/draft counts), an earnings area chart, top courses, recent reviews, open-question count |
| `/instructor/courses` | `courses-list.tsx` | Own courses with status tabs (all, published, draft, archived) and per-course actions |
| `/instructor/courses/new` | `course-builder.tsx` | Create a course |
| `/instructor/courses/[slug]/edit` | `course-builder.tsx` | Edit a course |
| `/instructor/students` | `students.tsx` | Learners enrolled in your courses, with search and course filter |
| `/instructor/questions` | `questions.tsx` | Q&A inbox: answer, mark resolved |
| `/instructor/analytics` | `analytics.tsx` | Per-course analytics: 90-day enrollments, lesson completion curve, rating distribution |

`instructor-shell.tsx` provides the sidebar, wrapped in `RequireRole`.

## Course lifecycle

Status values: `draft` → `published` → `archived`. Actions in `courses-list.tsx` map to `instructorApi.setStatus` and `deleteCourse`:

- **Publish / Unpublish (back to draft) / Archive**: change `status`. Only `published` courses appear in the catalog, search and recommendations.
- **Delete**: a **soft delete** (`deletedAt`). Learners who already enrolled keep access; an admin can restore it (Deleted tab in the admin courses page, or revert in the audit log).
- Drafts are private: a guest or another learner who types the URL gets the "not found" state. Owners, admins and enrolled learners can open them.

## The course builder

The most complex feature. Files:

```
course-builder.tsx            The wizard: 4 steps, validation, save
builder/steps.tsx             BasicsStep, CurriculumStep, QuizStep, PricingStep
builder/fields.tsx            BiField (English + Arabic input pair), BiList (list of bilingual lines), shared select style
builder/sortable.tsx          Reusable drag-and-drop list (dnd-kit)
builder/lesson-dialog.tsx     Add/edit a lesson
builder/video-field.tsx       Lesson video: paste a YouTube link, or upload MP4/WebM
lib/builder/draft.ts          Draft model, validation, YouTube parsing, draft ⇄ course conversion
lib/storage/upload.ts         Upload + metadata extraction
```

### The draft model (`lib/builder/draft.ts`)

The builder never edits a `Course` directly. It edits a **`Draft`**, a plain object with the same information in editor-friendly form (every bilingual field is `{en, ar}`, sections hold lessons, `quiz` is an array). Two converters:

- `draftFromCourse(course)` → `Draft` (deep copies, so editing cannot mutate stored data).
- `draftToCourse(draft, { slug, existing, creatorName })` → validated `Course` (passes `CourseSchema.parse`). It: removes empty sections; mirrors a bilingual field when only one language is filled (`mirror`); recomputes total duration; guarantees one free preview lesson; picks a thumbnail (explicit → first YouTube thumbnail → uploaded poster frame → generated SVG placeholder); creates the public preview from the first lesson, **capped at 3 minutes**; keeps rating/students/featured/bestseller from the existing course when editing.

### Four steps

1. **Basics**: title, subtitle, description (bilingual), category, level, language, tags, learning outcomes, requirements, and (admins only) which instructor owns the course.
2. **Curriculum**: sections and lessons. Each lesson opens `LessonDialog`: title, video, duration (minutes, for YouTube; automatic for uploads), "free preview" switch. Sections and lessons are reordered by **drag and drop** or with the **keyboard** (focus the handle, Space to pick up, arrow keys to move, Space to drop); dnd-kit provides announcements for screen readers. Remove buttons per item.
3. **Quiz** (optional): up to 10 multiple-choice questions, 4 options each, with the correct answer selected. Bilingual. With no custom quiz, learners get the category quiz bank.
4. **Pricing and publish**: price (0 = free), original price (for a strikethrough discount; must be ≥ price), a checklist of problems that blocks publishing, with links that jump to the failing step.

### Validation (two levels)

`validateDraft(draft, level)` returns a list of `{ step, key }` issues:

- **draft** level (saving a draft): the minimum needed to store safely: a title in at least one language, a category, at least one lesson, every lesson has a title/valid video/duration, quiz questions are complete, price not negative, original price ≥ price.
- **publish** level: also a description of at least 20 characters, a subtitle, at least one outcome, and titled sections.

A failed save jumps to the first step with an issue, shows a toast with the count, and marks the step pill in red. Step pills also add a screen-reader-only "has issues" text.

### Saving

- New course: "Save draft" creates it with status `draft`; "Publish" creates it as `published`.
- Editing a course **keeps its current status** ("Save changes"). An earlier version of the builder silently unpublished published courses when saving a "draft"; this was fixed and is covered by a test.
- `instructorApi.saveCourse` checks `canManage`, generates a unique slug for new courses (`uniqueSlug`, with an `course` fallback for Arabic-only titles), converts the draft, and writes through `commitChange` (so an admin's edits are audited).

### Video sources

`VideoField` (`builder/video-field.tsx`) has two modes:

- **YouTube**: paste any watch / share (`youtu.be`) / embed / shorts URL or a bare 11-character id. `parseYouTubeUrl` extracts the id and optional start time (`?t=90`, `1h2m3s`). The UI previews the thumbnail and validates inline.
- **Upload**: MP4 or WebM up to **500 MB** (`validateVideoFile`: wrong type, empty, too large each have their own error). A progress bar runs through `uploadVideo`; the result gives `assetId`, mime type, duration (from the file) and a poster frame. Uploaded videos play in the course preview and in the player. The files live in IndexedDB, so they work only in the uploading browser until a real file store exists.

## Students, questions and analytics

- `instructorApi.students()` returns real enrolled learners (from every account's record, excluding deleted accounts) plus labelled **demo** rows for seeded courses, so the table is never empty. Each row has progress and last-active date.
- `questions()` joins Q&A threads with course and lesson titles; `answer()` appends a reply with role `instructor`/`admin`; `setResolved()` marks a thread done. "Open" means no reply from staff and not resolved.
- `analytics(slug)` returns a 90-day daily series, per-lesson completion percentages, a star distribution and total students.
- All chart numbers come from `lib/analytics.ts` (real enrollments + deterministic demo baseline, 15% platform fee). Demo numbers are labelled "demo" in the UI.

## Shared hooks

`useCatalogAction(fn)` (in `instructor-hooks.ts`) wraps any catalog-changing call and invalidates **all** queries afterwards (the data set is small, and a course change affects the catalog, search, dashboards and the player at once).
