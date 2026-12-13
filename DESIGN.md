---
name: Persona OS
description: Local-first AI Persona Studio, Media Vault, 9:16 Shot Planner, and Publishing OS
colors:
  terracotta-primary: "#b6532b"
  terracotta-deep: "#9c431c"
  terracotta-tint: "#f8e6dc"
  champagne-gold-dark: "#d4b483"
  champagne-gold-bright: "#e3c391"
  warm-paper: "#f8f6f2"
  warm-surface: "#ffffff"
  warm-stage: "#ece6dd"
  warm-border: "#e5ded5"
  warm-muted: "#726154"
  warm-ink: "#292524"
  obsidian-canvas: "#141414"
  obsidian-surface: "#202020"
  obsidian-stage: "#090909"
  obsidian-border: "#393734"
  obsidian-muted: "#a8a195"
  obsidian-ink: "#f5f2eb"
  destructive-red: "#dc2626"
typography:
  display:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.45rem, 5vw, 4.4rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
  caption:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.3
  micro:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "10px"
    fontWeight: 500
    lineHeight: 1.25
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta-primary}"
    textColor: "{colors.warm-paper}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "32px"
  button-outline:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.warm-ink}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "32px"
  input-default:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.warm-ink}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "32px"
---

# Design System: Persona OS

## Overview

**Creative North Star: "The Editorial Production Desk"**

Persona OS pairs the calm precision of a film production control room with the tactile warmth of an editorial contact sheet. Rather than cold neon-on-black SaaS tropes, the workspace uses warm stone paper in light mode and obsidian charcoal in dark mode, accented by kiln terracotta (light) and champagne gold (dark) so creator photography and 9:16 video previews remain the unmistakable visual focal point.

The workspace is built for high-frequency daily operation: dense enough to scan an entire episode storyboard, reference board, and publishing matrix at a glance, while keeping interactive targets, focus rings, and form controls calm and predictable across desktop and mobile.

**Key Characteristics:**
- Dual-theme warm neutral canvas (warm paper light / obsidian dark) that never competes with user media.
- Single accent voice (terracotta in light mode, champagne gold in dark mode) reserved for active states, primary CTAs, and focus indicators.
- Native browser top-layer primitives (`<dialog>`, Popover API) with crisp 1px structural borders and zero decorative blur.
- Tabular monospace data numerals for shot codes, durations, schedules, and quotas.

## Colors

A warm neutral surface scale paired with a single high-craft accent that shifts from Terracotta Primary in light mode to Champagne Gold in dark mode.

### Primary
- **Terracotta Primary** (`#b6532b`, light `--color-cyan-500`): Primary action buttons, active tab indicators, and focus accents on light paper surfaces.
- **Terracotta Deep** (`#9c431c`, light `--color-cyan-600`): Pressed and high-contrast accent text in light mode.
- **Champagne Gold** (`#d4b483`, dark `--color-cyan-500`) & **Champagne Bright** (`#e3c391`, dark `--color-cyan-400`): Primary CTAs, active navigation indicators, and keyboard focus outlines on obsidian dark surfaces.

### Neutral
- **Warm Paper** (`#f8f6f2`, light `--color-zinc-950`) & **Obsidian Canvas** (`#141414`, dark `--color-zinc-950`): Base application background.
- **Warm Surface** (`#ffffff`, light `--color-zinc-900`) & **Obsidian Surface** (`#202020`, dark `--color-zinc-900`): Elevated panels, top bar, navigation rail, modals, and cards.
- **Warm Stage** (`#ece6dd`, light `--stage`) & **Obsidian Stage** (`#090909`, dark `--stage`): Dedicated framing surface behind 9:16 shot previews.
- **Warm Border** (`#e5ded5`, light `--color-zinc-800`) & **Obsidian Border** (`#393734`, dark `--color-zinc-800`): 1px structural dividers separating panels and controls.
- **Warm Muted** (`#726154`, light `--color-zinc-600`, >=5.1:1 on `#f8f6f2`) & **Obsidian Muted** (`#a8a195`, dark `--color-zinc-500`): Secondary metadata, hints, and timestamps.
- **Warm Ink** (`#292524`, light `--color-zinc-100`) & **Obsidian Ink** (`#f5f2eb`, dark `--color-zinc-100`): Primary readable body and heading text.

### Named Rules
**The Inverted-Scale Guard Rule.** Because light mode remaps `--color-zinc-950..50` inversely to paper/ink values, never pair `bg-zinc-950` with literal `text-white`. Always use adaptive `text-zinc-100` on `bg-zinc-950`, or pair literal `text-white` exclusively with an explicit dark scrim (`bg-black/80` or saturated semantic fills like `bg-emerald-600`).

**The Single-Accent Discipline Rule.** Reserve `--color-cyan-*` (terracotta/gold) for primary CTAs, active navigation, and focus indicators. Semantic status colors (`emerald`, `amber`, `red`, `blue`) are used strictly for state meaning and always paired with a label or icon.

## Typography

**Display Font:** Georgia (with `"Times New Roman", serif` fallback) — scoped exclusively to `.font-display` on marketing/landing hero headlines.
**Body Font:** Inter (with `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` fallback) — loaded with `display=swap` and tabular/legibility OpenType features (`cv02`, `cv03`, `cv04`, `cv11`).
**Label/Mono Font:** JetBrains Mono (with `ui-monospace` fallback) — applied via `.font-mono-code` with `font-variant-numeric: tabular-nums`.

**Character:** Editorial warmth in hero display headlines contrasted with clinical, high-scanability geometric sans-serif and tabular monospace inside the production workspace.

### Hierarchy
- **Display** (600, `clamp(2.45rem, 5vw, 4.4rem)`, line-height 1.12, tracking `-0.04em`): Landing page hero headline only (`.font-display`).
- **Headline** (600, 18–20px / `text-lg`–`text-xl`, line-height 1.3): Workspace page titles (`DailyPlannerView`, `PublishingMatrixView`, `AutomationHubView`).
- **Title** (600, 14px / `text-sm`, line-height 1.4): Modal/Drawer headers, card titles, section headings.
- **Body** (400, 13–14px desktop / 16px mobile inputs, line-height 1.5): Descriptions, prompt editors, and form values.
- **Label** (500, 11–12px / `text-[11px]`–`text-xs`, line-height 1.3): Toolbar controls, badges, table headers, and metadata.

### Named Rules
**The 10px Floor Rule.** Never author `text-[9px]` anywhere in the interface. Keep readable UI labels at `text-[11px]`–`text-xs` (11–12px) and reserve `text-[10px]` strictly for compact image overlay tags.

**The Mobile Input 16px Rule.** All `<input>` and `<textarea>` primitives enforce `max-sm:text-base` (16px below 640px) so iOS Safari never auto-zooms the viewport on focus.

## Layout

- **App Shell (`.workspace-shell`)**:
  - Below `md` (<768px): Stacked `TopBar` (`56px`) at top, scrollable workspace content in the middle, and bottom `NavRail` with `min-h-[48px]` touch targets and safe-area bottom inset.
  - `md` to `xl` (768px–1279px): Full-width `TopBar` (`56px`) above a horizontal centered `NavRail`.
  - `xl` (>=1280px): Unified 3-column, `58px` single-row CSS Grid header (`minmax(0, 1fr) auto auto`) placing Brand + Persona Switcher on the left, `NavRail` in the center, and workspace controls on the right.
- **Content Containers**: Centered `max-w-6xl` (`1152px`) for Planner, Vault, Publishing, and Automation; full-bleed split-pane workspace (`flex-1`) for Studio storyboard + inspector.
- **Wide Grids on Mobile**: 7-column calendar grids (`MonthCalendarView`) wrap in `overflow-x-auto` with `min-w-[640px]` so cells remain legible and tappable on 375px viewports.

## Elevation & Depth

Persona OS uses **tonal surface layering + crisp 1px borders** at rest rather than heavy drop shadows. Shadows are reserved for floating overlays (dropdown menus, modals, drawers, toasts, and the landing showcase frame).

### Named Rules
**The Flat-at-Rest Rule.** Workspace cards, panels, and toolbars establish separation through 1px borders (`--color-zinc-800`) and surface stepping (`--color-zinc-950` → `--color-zinc-900`). Only top-layer overlays (`Modal`, `Drawer`, `ToastContainer`, popovers) cast `shadow-xl` or `shadow-2xl`.

## Shapes

- **Controls & Inputs**: Crisp rounded corners (`6px` / `rounded-md`) for buttons, inputs, selects, and segmented controls.
- **Cards & Modals**: Gently curved corners (`12px` / `rounded-xl` for modals, drawers, empty states, and cards; `--panel-radius` adapts from `14px` in light mode to `7px` in dark mode for Studio panels).
- **Avatars & Status Pills**: Full pill (`9999px` / `rounded-full`) for user avatars, status dots, and pill badges.

## Components

### Buttons (`src/components/ui/Button.tsx`)
- **Shape:** `rounded-md` (`6px`), unified heights (`xs: 28px`, `sm: 32px`, `md: 36px`). `IconButton` matches `28px` / `32px` / `36px`.
- **Primary:** `--color-cyan-500` fill with `--color-zinc-950` semibold text and `shadow-xs`.
- **Hover / Active / Focus:** `150ms` transitions, subtle `active:scale-[0.98]` press feedback, and `2px` `--color-cyan-400` focus-visible ring with offset.
- **Variants:** `primary`, `secondary`, `outline`, `ghost`, `danger`, `danger-outline`, `accent-subtle`.

### Inputs / Fields (`src/components/ui/Input.tsx`)
- **Style:** 1px `--color-zinc-800` border on `--color-zinc-950` background, `rounded-md` (`6px`), `max-sm:text-base` to prevent iOS zoom.
- **Focus:** `--color-cyan-500` border with soft `2px` `--color-cyan-500/20` focus ring.
- **Error:** `--color-red-500/70` border + `role="alert"` inline message in `FormField`.

### Navigation (`TopBar.tsx`, `NavRail.tsx`, `PersonaSwitcher.tsx`)
- **Style:** Single-row `58px` desktop header (`xl`) / bottom tab bar on mobile (`max-md`).
- **Active State:** `2px` `--color-cyan-500` border (bottom edge on desktop, top edge on mobile bottom bar) with `--color-cyan-300` label.

### Top-Layer Overlays (`Modal.tsx`, `Drawer.tsx`, `ToastContainer.tsx`, `ImageLightbox.tsx`)
- **Style:** Native `<dialog>` with `@starting-style` fade/slide entrance (disabled under `prefers-reduced-motion: reduce`), `overscroll-behavior: contain`, and `aria-live="polite"` / `role="alert"` toast announcements.
- **Gestures:** `ImageLightbox` isolates pan gestures by `pointerId`, enforces `touch-none` when zoomed, and clears drag state on `pointercancel`, `lostpointercapture`, and `window.blur`.

## Do's and Don'ts

### Do:
- **Do** use adaptive `text-zinc-100`..`400` and `bg-zinc-900`/`950` tokens so every component works cleanly in both light and dark modes.
- **Do** pair drag-and-drop surfaces (`draggable`) with explicit single-tap/keyboard move controls (`KanbanBoardView`, `ShotCardGrid`, `ShotRowList`).
- **Do** preserve functional loading feedback (`animate-spin` slowed to `2.4s`) inside `@media (prefers-reduced-motion: reduce)` rather than globally killing all animations.
- **Do** add `loading="lazy" decoding="async"` to all non-hero preview images.

### Don't:
- **Don't** pair `bg-zinc-950` with literal `text-white` (breaks light mode contrast).
- **Don't** use `text-[9px]` micro-labels or bypass `src/components/ui/` primitives with one-off button/input markup.
- **Don't** use a global `animation-duration: 0.01ms !important` rule that freezes loading spinners.
- **Don't** render wide 7-column grids on mobile without an `overflow-x-auto` wrapper and minimum column width.
