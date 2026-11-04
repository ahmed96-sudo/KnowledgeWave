# 05 · Public site

Everything a visitor can use without signing in: home, catalog, course page, instructors, roadmaps, pricing, about, FAQ, contact, the authentication pages, and the site chrome (header, footer, search, command palette, mini cart).

Routes live in `src/app/[locale]/(site)/`; each page file is a few lines that render a component from `src/components/`.

## Site chrome (`components/layout/`)

| File | What it does |
| --- | --- |
| `header.tsx` | Sticky header: logo, main links (`navLinks`), search box, cart, language and theme switchers, notification bell, user menu. Collapses into a sheet menu on phones. |
| `footer.tsx` | Links, newsletter form, copyright. |
| `logo.tsx` | The brand: `LogoMark` is an SVG recreation of the original monitor-and-graduation-cap logo, drawn with `currentColor` so it follows the theme. `Logo` adds the wordmark. |
| `search-box.tsx` | Header search with live suggestions (courses, categories, instructors) from `api.search`, debounced (`lib/hooks/use-debounced-value.ts`). Recent searches are remembered in the `prefs` store. Enter goes to `/courses?q=…`. |
| `command-palette.tsx` | `⌘K` / `Ctrl+K` palette built with `cmdk`: pages, actions (switch language, theme) and live search results. Uses a controlled value so Enter picks the first result even right after typing. State lives in `stores/ui.ts`. |
| `mini-cart.tsx` | Dropdown cart in the header, reading the `cart` store and `api.getCoursesBySlugs`. |
| `notification-bell.tsx` | Unread count and the latest notifications (signed-in only). |
| `user-menu.tsx` | Avatar dropdown: Dashboard (sends each role to its own area), "My learning" (instructors and admins only, since their dashboard is not the learner area), and sign out. Sign out calls `markSignOut()` first (see `03-auth-and-roles.md`). |
| `locale-switcher.tsx`, `theme-toggle.tsx` | Language and theme controls. |
| `newsletter-form.tsx` | Email-only form reusing `ForgotSchema`; nothing is sent. |

## Home page (`components/home/`)

`app/[locale]/(site)/page.tsx` stacks these sections:

| Component | Section |
| --- | --- |
| `hero.tsx` | Headline, call-to-action buttons, hero image (priority-loaded for LCP), floating stat cards (hidden on small screens; a stat sits below the photo instead). |
| `stats.tsx` | Trust numbers. |
| `categories.tsx` | Category grid with icons (`shared/category-icon.tsx`). |
| `popular-courses.tsx` | A contained, snap-scrolling carousel with previous/next buttons; "View all" moves into the header row on mobile. |
| `recommended.tsx` | "Recommended for you": uses categories the visitor has opened (`prefs.viewedCategories`), otherwise top picks (`api.getRecommended`). |
| `roadmaps-teaser.tsx` | Three roadmaps. |
| `features.tsx` | The gamification teaser (level, streak, XP bar). |
| `testimonials.tsx` | Carousel with accessible next/previous buttons. |
| `about.tsx`, `cta.tsx` | About block and the closing call to action. |

## Catalog (`components/course/catalog.tsx`, `course-grid.tsx`, `course-card.tsx`)

- **Filters live in the URL** (`?category=design&level=beginner&sort=rating&page=2`), so a filtered view can be shared and the back button works. The component parses the query string into a `CourseQuery` and calls `useCourses(query)`.
- Filters: text, categories, levels, language, free/paid, minimum rating. Removable chips show active filters. Facet counts (how many results each option would give) come from `queryCourses`.
- Sort: popular, rating, newest, price ascending/descending. Pagination: 9 per page (list view shows wide rows).
- `CourseCard` shows thumbnail (YouTube thumbnail or uploaded poster), badges (bestseller; "New" for courses with no ratings yet), rating, price, and a wishlist heart (`shared/wishlist-button.tsx`; guests are sent to log in). Its `heading` prop sets the heading level (`h2` directly under the page `h1`, `h3` under a section title) to keep the outline valid.

## Course detail (`components/course/course-detail.tsx`)

Sections: title block, preview player (`player/video-source-view.tsx`), what you will learn, curriculum accordion (sections and lessons with durations; preview lessons marked), requirements, description, instructor card, reviews (with the rating summary), related courses. The sticky purchase card shows price, discount percentage, "Add to cart" / "Buy now" / "Go to course" depending on enrollment, and a wishlist toggle.

- Draft/archived courses are reachable only by their owner, admins and learners already enrolled (`canSeeHidden` in `api/index.ts`). Everyone else gets the friendly "not found" state.
- `rating-stars.tsx` draws half-star ratings (decorative; always paired with the numeric rating).

## Instructors and roadmaps

- `instructors/instructors-list.tsx`, `instructors/instructor-profile.tsx`: grid and a profile with that instructor's published courses.
- `roadmaps/roadmaps-list.tsx`, `roadmaps/roadmap-detail.tsx`: roadmaps are ordered lists of course slugs; the detail page shows the steps with the course cards.

## Static pages (`components/static/`)

- `pricing.tsx`: plans (Free, Pro, Team) with a monthly/yearly toggle; the "Save 20%" badge.
- `faq-list.tsx`: accessible accordion; the entries come from `messages/*.json` (`faq.items`).
- `contact-form.tsx`: validated with `ContactSchema`; shows a success state, sends nothing.
- About page content is composed in `app/[locale]/(site)/about/page.tsx` plus `home/about.tsx`.

## Authentication pages (`components/auth/`)

- `auth-shell.tsx`: split layout; the brand panel is hidden on small screens. The logo inside it forces the light brand blue (`[--primary:#164e88]`) because it sits on a white tile even in dark mode.
- `login-form.tsx`: react-hook-form + `LoginSchema`. Has one-click demo-account buttons (Student / Instructor / Admin) that fill the form. Handles the `next` query param.
- `register-form.tsx`: name, email, password, role (student or instructor).
- `forgot-form.tsx`: shows a confirmation; no email is sent.
- `password-input.tsx`: input with show/hide toggle.

## Error and loading states

`(site)/loading.tsx` (page skeleton), `(site)/error.tsx` (error boundary with retry), `(site)/not-found.tsx` and the catch-all `(site)/[...rest]/page.tsx` (localised 404), `shared/empty-state.tsx` (reused everywhere a list can be empty).

## Shared building blocks (`components/shared/`)

`page-header.tsx`, `section-heading.tsx`, `avatar-stack.tsx` (initials, no photos of real people), `instructor-avatar.tsx`, `category-icon.tsx` (maps a lucide icon name from data to a component), `wishlist-button.tsx`, `empty-state.tsx`, and `area-shell.tsx` (the dashboard-style shell used by student, instructor and admin areas: sidebar on desktop, horizontal scroll nav on mobile, plus `RequireRole`).
