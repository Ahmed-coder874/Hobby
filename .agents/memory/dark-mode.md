---
name: Dark mode toggle
description: How dark mode is wired in the hobby-planner frontend
---

ThemeProvider in `artifacts/hobby-planner/src/hooks/use-theme.tsx` adds/removes `.dark` on `document.documentElement` and persists to `localStorage` under key `ht-theme`.

The CSS variables for `.dark` are already defined in `src/index.css` — no Tailwind config needed.

Toggle button lives in `src/components/layout.tsx` sidebar header (Sun/Moon icons from lucide-react).

**Why:** Tailwind's `darkMode: 'class'` + CSS variable approach means no separate dark theme files — just one `.dark {}` block in index.css.

**How to apply:** Wrap the app in `<ThemeProvider>` in App.tsx, call `useTheme()` anywhere to get `{ theme, toggleTheme }`.
