---
name: i18n-bilingual-sync
description: >-
  Add, update, or audit bilingual Vietnamese (vi) and English (en) UI strings
  across Persona OS i18n domain files. Use whenever adding visible UI text,
  labels, toasts, dialogs, or new feature copy in src/components/ or src/i18n/.
---

# Bilingual i18n Sync (`vi` & `en`)

Every user-facing string in **Persona OS** must use `useTranslation()` and exist
in both Vietnamese (`vi`) and English (`en`) with matching TypeScript contracts.

## Domain Map

Translations are split into 7 domains under `src/i18n/`:

- `src/i18n/types/{core,persona,memory,planner,studio,publishing,v3}.ts`
- `src/i18n/vi/{core,persona,memory,planner,studio,publishing,v3}.ts`
- `src/i18n/en/{core,persona,memory,planner,studio,publishing,v3}.ts`

Choose the matching domain rather than dumping everything into `core.ts`.

## Step-by-Step Procedure

1. **Define the key type** in `src/i18n/types/<domain>.ts`.
2. **Add the Vietnamese translation** in `src/i18n/vi/<domain>.ts` (natural Vietnamese UI phrasing, concise).
3. **Add the English translation** in `src/i18n/en/<domain>.ts` (matching meaning and tone).
4. **Consume in UI** via `const { t } = useTranslation();` from `src/hooks/useTranslation.ts`. Never hardcode visible labels, placeholders, button text, or toast messages directly in JSX.
5. **If creating a new domain** (rare):
   - Create `types/<domain>.ts`, `vi/<domain>.ts`, and `en/<domain>.ts`.
   - Wire it into `src/i18n/types/index.ts`, `src/i18n/vi/index.ts`, and `src/i18n/en/index.ts`.

## Validation

1. Run the domain parity check script:
   ```bash
   node .agents/skills/i18n-bilingual-sync/scripts/check-i18n-domains.mjs
   ```
2. Run `npm run typecheck && npm run check` (TypeScript enforces exact key parity against `src/i18n/types/`).
