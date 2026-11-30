---
name: ai-copilot-workflow
description: >-
  Build, extend, or debug the Persona OS AI Copilot across offline-heuristic,
  Cloudflare server proxy (/api/copilot), and BYOK (Gemini / OpenAI-compatible)
  modes. Use when modifying src/utils/copilot/, src/utils/copilotService.ts,
  worker/copilot.ts, or src/components/copilot/.
---

# AI Copilot Workflow

Persona OS AI Copilot generates persona-grounded scripts, shot lists, and ideas
using three execution modes while keeping API keys secure and outputs strictly typed.

## Architecture & Files

- **Client orchestration:** `src/utils/copilotService.ts` and `src/utils/copilot/` (including `promptAndParser.ts`).
- **Store slice:** `src/store/slices/v3/` (`copilotRuns` persisted in Dexie with `personaId`).
- **Server proxy:** `worker/copilot.ts` exposed via `POST /api/copilot`.
- **UI:** `src/components/copilot/`.

## Required Rules

1. **Context Injection:** Always assemble context from the active `Persona` (`IdentityDNA`), `StoryArc[]`, `ContinuityEntry[]` / `Activity.continuityNote`, and `VaultItem[]` scoped to the active `personaId`.
2. **Three Provider Modes (`CopilotProvider`):**
   - `offline-heuristic` (default, zero API key required): Must always work locally without network access.
   - `gemini` / `openai-compatible` via **Server Proxy** (`/api/copilot` using Cloudflare secrets `GEMINI_API_KEY` / `OPENAI_API_KEY`).
   - `gemini` / `openai-compatible` via **BYOK** (keys stored strictly in `db.meta`, never exported to JSON backup or synced to D1).
3. **Strict LLM Output Parsing:**
   - Parse raw model JSON as `unknown` inside `promptAndParser.ts` using explicit type guards (`isRecord()`).
   - Never cast LLM responses with `as any`.
   - Always provide a valid fallback result if parsing or network calls fail.

## Validation

1. Run `npm run typecheck && npm run typecheck:worker`.
2. Run `npm run verify` to ensure zero `any` types and zero secret leakage in exports.
