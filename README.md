# Persona OS

**Persona OS** is a local-first web application for creators and small agencies to build, maintain, and operate **AI Personas** like real people — connecting Identity DNA, Media Vault, Story Arcs & Continuity Log, Day/Week/Month Calendar + Kanban + Routine Templates, Short-Form 9:16 Studio with Dual Prompt Compilers, Multi-Take History + Local MP4 Folder, 4-Channel Publishing Matrix with Performance Insights, AI Copilot, Team Workflow, and optional Cloud Sync — running locally in the browser with IndexedDB.

---

## Core Features

1. **Identity DNA & Media Vault**
   - **Identity DNA:** Locked appearance (age, face & hair, body/build), voice & pacing, personality, catchphrases, and signature filming style.
   - **Media Vault (5 Categories):** Character Sheet (with angle/expression tags + default sheet selection), Wardrobe, World/Locations, Props & Affiliate Products, and Supporting Cast.
   - **Versioned References:** Updating an item's image or prompt increments its version (`v+1`) while preserving older media blobs referenced by any historical take.
2. **Story Arcs & Chronological Continuity Log**
   - **Story Arcs:** Group multiple activities into long-running storylines (`Active`, `Paused`, `Completed`) with color accents and episode progress tracking.
   - **Continuity Log:** Unified chronological timeline combining per-activity continuity notes and standalone memory milestones, searchable and filterable by Story Arc, plus the **Recent Continuity Recall** banner inside Planner.
3. **Life Planner — Day, Week, Month, Kanban & Routines**
   - **5 Views:** Daily Timeline (`07:30 → 12:30 → 19:00`), drag-and-drop **Week Calendar**, drag-and-drop **Month Calendar**, 5-column drag-and-drop **Production Kanban** (`Idea → Storyboarding → Generating AI → Post-Production → Ready`), and weekly **Routine Templates** with 1-click week generation.
4. **Short-Form Studio 9:16, Dual Compiler, Multi-Take & Local MP4 Folder**
   - Vertical **9:16** storyboard with shot roles (`Hook 3s`, `Body`, `Twist`, `CTA`), per-shot Character Sheet overrides, and cinematography controls.
   - **Dual Prompt Compiler:** Live pure-function compilation for **Image** (`Flux`) and **Video** (`Kling 3.0`) with extensible registry (`Midjourney`, `Nano Banana`, `Veo 3.1`, `Runway Gen-4.5`, `Wan/LTX`), manual Override, Reset to Auto, and 1-Click Copy.
   - **Multi-Take History (`Take 1 / Take 2 / Final`):** Save multiple takes per shot, mark any take as **Final**, and freeze an immutable `ReferenceSnapshot` on every take.
   - **Local Media Folder & MP4 Preview:** Connect a local render directory (File System Access API with fallback), preview `.mp4`/`.mov`/`.webm` clips and source images directly, auto-extract video frame thumbnails when saving a take, and replay attached MP4 clips inside the Snapshot modal.
5. **Publishing Matrix & Performance Insights**
   - Track per-channel status (`Pending`, `Scheduled`, `Published`, `Skipped`) across **TikTok**, **Instagram**, **YouTube Shorts**, and **Facebook**, with tailored **Content Packs** (Hook, Caption, Hashtags, Schedule Time, Post URL) and 1-click copy.
   - **Performance Notes & Insights:** Log views, likes, comments, shares, saves, affiliate orders, revenue notes, and learnings per channel — then correlate performance by **Story Arc** and by **Vault Item** (Outfit / Location / Prop).
6. **AI Copilot, Team Workflow & Optional Cloud Sync**
   - **AI Copilot:** Memory-aware ideation, script generation, and next-episode suggestions using BYOK (Gemini / OpenAI-compatible) or Offline Heuristic mode.
   - **Team Workflow:** 3-stage handoff board (`Script → Gen AI → Publishing`), team roster, role-based permissions, and handoff logs.
   - **Optional Cloud Sync:** Local-first sync with Supabase REST or Custom REST endpoints; API keys remain stored locally in `db.meta` and are never included in JSON exports.
7. **Multi-Persona Switcher, Local-First Storage & JSON Backup**
   - Switch between multiple AI personas directly from the sidebar (`PersonaSwitcher`) or create/load new personas anytime.
   - Stored locally in **IndexedDB (`PersonaOSDB` v3 via Dexie)** with client-side Canvas image compression (`≤ 1280px` WebP) and Reference-Safe Media GC across all takes.
   - Full `.json` Backup Export / Import (`schemaVersion: 3`, backward-compatible with v1 and v2 backups) and instant Vietnamese / English UI switching.

---

## Development & Verification

```bash
npm install
npm run dev

# Fast incremental TypeScript check
npm run typecheck

# Run codebase invariant checks
npm run check

# Full verification (typecheck + invariant checks + production build)
npm run verify
```
