---
name: ui-dark-design-system
description: >-
  Build or refactor React 19 and Tailwind v4 UI components following Persona OS
  dark mode tokens, safety dialogs, toast feedback, lazy-loaded views, and
  Zustand selector rules. Use whenever creating or editing components under
  src/components/.
---

# Persona OS Dark Mode UI & Component Rules

Follow these project conventions whenever creating or updating UI in `src/components/`.

## Design Tokens (Tailwind v4 — Dark Mode)

- **Surfaces:** App canvas `bg-zinc-950`, cards/panels `bg-zinc-900`, subtle borders `border-zinc-800/80`.
- **Primary accent:** `indigo-500` / `indigo-400` for primary actions and active states.
- **Semantic colors:** `amber-400` (warning/pending), `sky-400` (info/generating), `emerald-400` (ready/published/success), `red-400` (destructive/error).
- **Monospace data:** Apply `.font-mono-code` for prompts, timecodes, versions, hashes, and technical badges.
- **Icons:** Use `lucide-react` only (no new icon libraries).

## Component & Architecture Rules

1. **Naming & Layout:**
   - Components: `PascalCase.tsx` under the domain folder (`landing/`, `onboarding/`, `layout/`, `persona/`, `vault/`, `memory/`, `planner/`, `studio/`, `storyboard/`, `inspector/`, `publishing/`, `copilot/`, `team/`, `sync/`, `common/`).
   - Top-level tab views in `src/App.tsx` must remain `React.lazy()`.
2. **State Access:**
   - Always select granular slices: `usePersonaStore((s) => s.activePersonaId)` or named selectors (`selectActivePersona`, `selectActiveActivity`, `selectActiveMember`).
   - **Never** call bare `usePersonaStore()` without a selector.
   - **Never** import `dexie` or `src/db/database` inside `src/components/`.
3. **Media Rendering:**
   - Render stored images via `<MediaImage mediaId={...} />` or `useMediaUrl`.
   - If a component creates an object URL directly, it **must** revoke it with `URL.revokeObjectURL` on cleanup.
4. **Destructive Actions & Feedback:**
   - Every delete/reset action **must** confirm via `ConfirmDialog` (never `window.confirm`).
   - Surface user feedback via `addToast` from `uiSlice`.
5. **Internationalization:**
   - Every visible string must come from `useTranslation()` and exist in both `vi` and `en`.

## Validation

Run `npm run typecheck && npm run check` after UI changes, and `npm run verify` before finishing.
