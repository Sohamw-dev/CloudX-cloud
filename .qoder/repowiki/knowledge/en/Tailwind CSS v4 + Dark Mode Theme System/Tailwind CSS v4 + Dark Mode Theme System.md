---
kind: frontend_style
name: Tailwind CSS v4 + Dark Mode Theme System
category: frontend_style
scope:
    - '**'
source_files:
    - frontend/src/styles/index.css
    - frontend/package.json
    - frontend/vite.config.ts
    - frontend/src/context/ThemeContext.tsx
    - frontend/src/hooks/useTheme.ts
    - frontend/src/components/common/ThemeToggle.tsx
---

## Approach

The CloudX frontend is styled with **Tailwind CSS v4** (via `@tailwindcss/vite` plugin) and a single global stylesheet. There is no component library, CSS-in-JS, or SCSS — styling lives in Tailwind utility classes applied directly in JSX plus one shared CSS file for base styles, custom animations, and the dark-mode variant.

## Key files

- `frontend/src/styles/index.css` — the only stylesheet; imports Tailwind, defines the `dark` custom variant, base typography/font stack, and brand animation keyframes (`cloudx-block-assemble`, `cloudx-letter-reveal`, `cloudx-workspace-enter`) with a `prefers-reduced-motion` guard.
- `frontend/package.json` — declares `tailwindcss: ^4.0.6` and `@tailwindcss/vite: ^4.0.6` as dev dependencies.
- `frontend/vite.config.ts` — registers the `@tailwindcss/vite` plugin alongside `@vitejs/plugin-react`; also proxies `/api` to the backend at `localhost:5001`.
- `frontend/src/context/ThemeContext.tsx` — theme provider that toggles a `dark` class on `<html>` and persists the choice under the `cloudx-theme` localStorage key (with a migration via `cloudx-theme-v2`).
- `frontend/src/hooks/useTheme.ts` — exposes `{ mode, toggleTheme, setTheme }` from context.
- `frontend/src/components/common/ThemeToggle.tsx` — UI control exposing `header` / `sidebar` variants.

## Architecture and conventions

- **Utility-first CSS**: Components compose appearance entirely from Tailwind utilities (e.g. `bg-slate-50`, `text-slate-900`, `rounded-md`, `shadow-2xl`, `focus:ring-2 focus:ring-sky-500`). No bespoke CSS classes are created beyond the animation helpers in `index.css`.
- **Dark mode via class strategy**: The `dark` custom variant is declared with `@custom-variant dark (&:where(.dark, .dark *));`. The provider adds/removes the `dark` class on `document.documentElement`, so every component uses `dark:` prefixed utilities (e.g. `dark:border-white/10`, `dark:bg-[#14171d]`, `dark:text-white`).
- **Design tokens**: Colors are drawn from Tailwind's built-in palette (`slate-*`, `sky-*`) rather than custom CSS variables. Accent color is `#00B8F4` (used inline in components such as `SplashLoader.tsx` and `ErrorBoundary.tsx`). Typography defaults to Inter with system fallbacks defined in the `:root` block of `index.css`.
- **Animations**: Brand-specific animations live in `index.css` as `@keyframes` + `.animate-cloudx-*` classes, all guarded by `@media (prefers-reduced-motion: reduce)` to disable motion for users who prefer reduced motion.
- **Theming state**: Theme mode is stored in `localStorage` (`cloudx-theme`) and mirrored onto the DOM via the `dark` class; the provider also performs a one-time migration using `cloudx-theme-v2`.

## Conventions and constraints observed

- All visual styling is expressed through Tailwind utility classes inside JSX; there are no additional `.css` files per component.
- Dark-mode variants are written as `dark:` prefixes on the same utility (no separate light/dark class sets).
- Custom colors used outside the Tailwind palette are passed as arbitrary values (e.g. `bg-[#14171d]`, `border-[#1a73e8]`, `fill-[#00B8F4]`) rather than being registered as design tokens.
- Focus states consistently use `focus:outline-none focus:ring-2 focus:ring-sky-500` across interactive elements.
- Animations are centralized in `src/styles/index.css` and referenced via the `.animate-cloudx-*` helper classes; new animations should follow this pattern and include a `prefers-reduced-motion` override.