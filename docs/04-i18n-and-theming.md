# 04 · Internationalisation, RTL and theming

## Languages

English (default) and Arabic. The locale is always in the URL (`/en/courses`, `/ar/courses`): `localePrefix: "always"` in `src/i18n/routing.ts`. There is no automatic detection; the language switcher is explicit.

### Files

| File | Role |
| --- | --- |
| `src/i18n/routing.ts` | `locales`, `defaultLocale`, `isRtl(locale)` |
| `src/i18n/request.ts` | Loads `messages/<locale>.json` for each request |
| `src/i18n/navigation.ts` | Locale-aware `Link`, `useRouter`, `usePathname`, `redirect`. **Always import navigation from here, not from `next/navigation`**, so links keep the locale |
| `src/messages/en.json`, `ar.json` | About 1,050 strings each, grouped by feature (`home`, `course`, `player`, `admin`…) |
| `src/components/layout/locale-switcher.tsx` | Switches EN/AR keeping the current page and query string |

### Message rules

- Plurals use ICU: `{count, plural, one {…} other {…}}`. Arabic uses all six categories (`zero/one/two/few/many/other`), written out by hand.
- The two files must have **identical keys and identical placeholders**. `src/messages/messages.test.ts` checks this (including placeholders inside plural branches), and `src/lib/i18n-keys.test.ts` checks that every key used in the code exists.
- Form validation schemas return *keys* (`"passwordShort"`); the UI translates them from `errors.*`.

### Bilingual content versus UI strings

Two different mechanisms:

1. **UI text** (buttons, labels) lives in `messages/*.json` and is read with `useTranslations`.
2. **Content** (course titles, lesson names, quiz questions) is stored as `{ en, ar }` objects on the data and picked with `pick(value, locale)` (`lib/format.ts`). The course builder has an English field and an Arabic field for each; if only one is filled, the other mirrors it (`mirror()` in `lib/builder/draft.ts`) so the UI never shows blanks.

### Numbers, dates and currency

`lib/format.ts` formats with `Intl` using the locale `ar-EG-u-nu-latn` for Arabic, which gives Arabic formatting conventions with **Western digits** (1, 2, 3). This matches the digits already inside the Arabic strings and the ICU `#` placeholder, so numbers never mix two digit systems on one screen. If you prefer Arabic-Indic digits (١٢٣), remove `-u-nu-latn` in `format.ts` and the five chart/date files that build their own `Intl.DateTimeFormat`, and write the static digits in `ar.json` accordingly.

Currency is USD (`formatPrice`, `formatCurrency`). Free courses display as "Free".

## RTL

`app/[locale]/layout.tsx` sets `<html lang dir>`. All styling uses **logical** Tailwind utilities (`ms-3`, `pe-4`, `start-0`, `text-start`, `border-s`) so the mirrored layout needs no extra CSS. Exceptions are handled explicitly:

- Directional icons (arrows, chevrons) carry the `rtl-flip` class (defined in `globals.css`).
- Code, numbers and the brand name are forced `dir="ltr"` where needed.
- Charts stay LTR; labels are localised.

Fonts: Plus Jakarta Sans for Latin, IBM Plex Sans Arabic for Arabic, loaded through `next/font` as CSS variables.

## Theming

Light, dark and system.

- **Tokens** are CSS variables in `src/app/globals.css` (`--background`, `--primary`, `--muted-foreground`, plus status colours `--success`, `--warning`, `--destructive`). `:root` holds light values and `.dark` overrides them. Tailwind maps them to utilities (`bg-primary`, `text-muted-foreground`) in the `@theme inline` block.
- **Brand palette**: `#164E88` blue (primary), `#E5F0F1` light blue (secondary/accent), `#f9f9fb` off-white (light background).
- **Status "ink" tokens** (`--success-ink`, `--warning-ink`, `--warning-foreground`): text colours specifically tuned to stay readable (WCAG AA, at least 4.5:1) on tinted badge backgrounds and on the amber fill. Use `text-success-ink` / `text-warning-ink` for text on `bg-success/15` / `bg-warning/15`, and `text-warning-foreground` on a solid `bg-warning`. The plain `text-success` / `text-warning` are for icons and large graphics only.
- **Provider**: `components/providers/theme.tsx` is a ~60-line replacement for `next-themes` (whose inline script triggers a React 19 warning). It stores the choice in `localStorage` under `kw-theme` and listens to the system setting when set to "system".
- **No flash**: `theme-script.tsx` renders a tiny script that sets the class before first paint. It renders only on the server pass and hydration, never on client re-renders, which avoids the React warning.
- `ThemeToggle` (`components/layout/theme-toggle.tsx`) cycles the three modes.

## Accessibility notes tied to this layer

- `lang` and `dir` are correct on `<html>`.
- A "Skip to content" link is the first focusable element on site pages.
- The automated Playwright axe audit runs on about 30 pages, in light and dark, **including colour contrast**.
