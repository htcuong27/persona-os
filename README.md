# Persona OS

**Persona OS** is a local-first web application (with optional Cloudflare Pages + D1 Hybrid Cloud Sync) for creators and agencies to build, maintain, and operate **AI Personas** end-to-end — from Identity DNA and versioned Media Vault to Story Arcs, 5-view Life Planner, 9:16 Short-Form Studio with Dual Prompt Compilers, Multi-Take History + Local MP4 Folder, 4-Channel Publishing Matrix & Insights, AI Copilot, and Team Workflow.

## Core Capabilities

- **Identity DNA & Media Vault:** Locked character traits, 5 vault categories (`character-sheet`, `wardrobe`, `location`, `prop`, `supporting-cast`), auto-versioning (`v+1`), and Reference-Safe Media GC.
- **Story Arcs & Continuity Log:** Long-running arcs, unified chronological memory timeline, and Planner continuity recall.
- **Life Planner (5 Views):** Daily Timeline, drag-and-drop Week & Month Calendars, 5-column Production Kanban, and weekly Routine Templates.
- **Short-Form 9:16 Studio:** Dual Prompt Compiler (Image: `Flux`, `Midjourney`, `Nano Banana`; Video: `Kling 3.0`, `Veo 3.1`, `Runway Gen-4.5`, `Wan/LTX`) with Override/Reset, immutable Multi-Take Snapshots, and Local MP4 Folder preview.
- **Publishing Matrix & Insights:** 4-channel tracking (`TikTok`, `Instagram`, `YouTube Shorts`, `Facebook`), Content Packs, and performance correlation by Story Arc & Vault Item.
- **Team Workflow & AI Copilot:** 3-stage handoff board (`Script → Gen AI → Publishing`) with role permissions; memory-aware AI Copilot supporting Offline Heuristic, BYOK, or Cloudflare server-side proxy (`/api/copilot`).
- **Autonomous Persona Engine (V4):** Closed-loop automation across all 5 pillars — 1-Prompt Persona Genesis, AI Vision Vault auto-tagging (`/api/vision`), Rolling Horizon Auto-Planner & Continuity Memory Distiller, Multi-Mode Studio Render Queue (`/api/render` for Gemini/fal.ai/Replicate/OpenAI/Custom Webhook + Local MP4 Folder Auto-Watcher + 0-key Sandbox Renderer), Declarative Pipeline Rule Engine with 3 modes (`Assist` / `Semi-Auto` Approval Gates / `Full Autopilot`) & Kill Switch, 4-Channel AI Content Adapter, Outbound/Inbound Webhook Bridge (`/api/webhooks/*`, `/api/automation/tick`, 1-click n8n Workflow JSON export), and Closed-Loop Performance Feedback.
- **Auth, Hybrid Sync & Local-First Storage:** Google OAuth 2.0 (single active session), per-user IndexedDB (`PersonaOSDB` v4 via Dexie), compressed D1 Hybrid Sync (`/api/sync/*`) with scheduled auto-push, optional Supabase Storage media proxy (`/api/media/:key`), JSON Backup (`schemaVersion: 4`, backward-compatible with v1/v2/v3), PWA support, and VI/EN UI.

## Development & Verification

```bash
npm install
npm run dev               # Vite frontend dev server
npm run cf:dev            # Build + Cloudflare Pages Functions local dev (.dev.vars)

npm run typecheck         # Frontend TypeScript check
npm run typecheck:worker  # Worker/Functions TypeScript check
npm run check             # Codebase invariant checks
npm run verify            # Full check (typecheck + typecheck:worker + check + build)

npm run cf:migrate        # Apply Cloudflare D1 migrations
npm run cf:deploy         # Verify and deploy to Cloudflare Pages
```

> Technical guides for contributors and AI agents: [AGENTS.md](./AGENTS.md) and [`docs/guides/`](./docs/guides/01-architecture-and-stack.md).
