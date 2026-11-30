---
name: planner-memory-publishing
description: >-
  Work on Persona OS core production workflows: Activity lifecycle, Story Arcs
  & Continuity Recall, 5-view Planner (Day, Week, Month, Kanban, Routines),
  4-channel Publishing Matrix, Performance Insights, and Team Workflow RBAC.
  Use when modifying memory, planner, publishing, or team components and slices.
---

# Planner, Memory, Publishing & Team Workflow

Reference: [04-planner-memory-publishing-ui.md](../../../docs/guides/04-planner-memory-publishing-ui.md) and [05-v3-team-copilot-auth-sync.md](../../../docs/guides/05-v3-team-copilot-auth-sync.md).

## Domain Rules

1. **Activity as Central Unit:**
   - Scoped by `personaId`; links optional `storyArcId`, `routineTemplateId`, `attachedVaultItemIds[]`, `continuityNote`, `productionStatus`, `workflowStage`, `stageAssignees`, `handoffLogs`, `aspectRatio` (default `9:16`), `shots[]`, and `publishing[platform]`.
2. **Story Arcs & Continuity (`memorySlice.ts`, `MemoryAndArcsView`):**
   - Deleting a `StoryArc` must **only** unset `storyArcId` on linked entities — **never** cascade-delete `Activity` records.
   - Continuity Recall merges `Activity.continuityNote` and standalone `ContinuityEntry` records.
3. **Planner 5 Views (`DailyPlannerView`):**
   - Persist `plannerViewMode` (`day | week | month | kanban | routines`) in `db.meta`.
   - Kanban has exactly 5 `ProductionStatus` columns: `idea -> storyboarding -> generating -> post-production -> ready`. Do **not** merge publishing status ("Published") into `ProductionStatus`.
   - `applyRoutineTemplatesToWeek` must remain idempotent (prevent duplicate activities).
4. **Publishing Matrix & Performance Insights:**
   - 4 channels (`SocialPlatform`): `tiktok`, `instagram`, `youtube`, `facebook`.
   - 4 statuses: `pending`, `scheduled`, `published`, `skipped`.
   - Performance metrics (`views`, `likes`, `comments`, `shares`, `saves`, `affiliateOrders`, `revenueNote`, `notes`) cross-reference by **Story Arc** and **Vault Item**.
5. **Team Workflow RBAC (`src/utils/permissions.ts`, `TeamWorkflowView.tsx`):**
   - 4 roles (`TeamRole`): `admin`, `script` (Stage 1), `gen-ai` (Stage 2), `publisher` (Stage 3).
   - `handoffActivityStage` must validate `canRoleOperateStage()`, update `activity.workflowStage`, sync default `productionStatus`, and append a `StageHandoffLog`.

## Validation

Run `npm run verify` and ensure all new UI strings are added to `src/i18n/{types,vi,en}/{memory,planner,publishing,v3}.ts`.
