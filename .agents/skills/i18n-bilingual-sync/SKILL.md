---
name: i18n-bilingual-sync
description: >-
  Add, update, or audit bilingual Vietnamese (vi) and English (en) UI strings
  across Persona OS i18n domains. Use whenever adding visible UI copy in
  src/components/ or src/i18n/.
---

# Bilingual i18n Sync (`vi` & `en`)

Every user-facing string must use `useTranslation()` (`src/hooks/useTranslation.ts`) and exist in both `vi` and `en`.

## 8 Domains (`src/i18n/{types,vi,en}/`)

`core`, `persona`, `memory`, `planner`, `studio`, `publishing`, `v3`, `automation`.

## Procedure

1. Add the key type in `src/i18n/types/<domain>.ts`.
2. Add concise Vietnamese text in `src/i18n/vi/<domain>.ts` and matching English text in `src/i18n/en/<domain>.ts`.
3. Consume via `const { t } = useTranslation();` (no hardcoded JSX labels/toasts).
4. If adding a new domain, mirror it across `types/`, `vi/`, `en/` and wire all three `index.ts` files.

## Validation

```bash
node .agents/skills/i18n-bilingual-sync/scripts/check-i18n-domains.mjs
npm run typecheck && npm run check
```
