import type {
  Activity,
  ActivityShot,
  Language,
  Persona,
  PlannerViewMode,
  ReferenceSnapshot,
  SavedTake,
  VaultItem,
  WorkspaceTab,
} from '../types/models';

export const META_ACTIVE_PERSONA = 'activePersonaId';
export const META_LANGUAGE = 'language';
export const META_ACTIVE_TAB = 'activeTab';
export const META_SELECTED_DATE = 'selectedDate';
export const META_PLANNER_VIEW = 'plannerViewMode';
export const META_ACTIVE_MEMBER = 'activeTeamMemberId';
export const META_COPILOT_SETTINGS = 'copilotSettings';
export const META_CLOUD_SYNC_CONFIG = 'cloudSyncConfig';
export const META_LAST_SYNCED_AT = 'lastSyncedAt';
export const META_AUTOMATION_SECRETS = 'automationSecrets';
export const META_TEAM_MODE = 'teamModeEnabled';
export const LANGUAGE_STORAGE_KEY = 'persona-os-language';

export function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return stored === 'en' || stored === 'vi' ? stored : 'vi';
}

export function isWorkspaceTab(value: string): value is WorkspaceTab {
  return (
    value === 'vault' ||
    value === 'memory' ||
    value === 'planner' ||
    value === 'studio' ||
    value === 'publishing' ||
    value === 'copilot' ||
    value === 'team' ||
    value === 'automation'
  );
}

export function isPlannerViewMode(value: string): value is PlannerViewMode {
  return (
    value === 'day' ||
    value === 'week' ||
    value === 'month' ||
    value === 'kanban' ||
    value === 'routines'
  );
}

export function sortActivitiesChronologically(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.timeSlot !== b.timeSlot) return a.timeSlot.localeCompare(b.timeSlot);
    return a.createdAt - b.createdAt;
  });
}

/**
 * Chuẩn hóa danh sách Take trên 1 Shot (tương thích ngược với V1 chỉ có selectedTake).
 */
export function getShotTakes(shot: ActivityShot): SavedTake[] {
  if (shot.takes && shot.takes.length > 0) {
    return shot.takes;
  }
  if (shot.selectedTake) {
    return [
      {
        ...shot.selectedTake,
        label: shot.selectedTake.label ?? 'Take 1',
        isFinal: shot.selectedTake.isFinal ?? true,
      },
    ];
  }
  return [];
}

/**
 * Lấy Take đang chốt (Final) hoặc Take mới nhất của Shot.
 */
export function getFinalShotTake(shot: ActivityShot): SavedTake | undefined {
  const takes = getShotTakes(shot);
  if (takes.length === 0) return undefined;
  return takes.find((t) => t.isFinal) ?? shot.selectedTake ?? takes[takes.length - 1];
}

/**
 * Resolve toàn bộ VaultItem đang có hiệu lực cho một Shot:
 * 1. Character Sheet hiệu lực (ưu tiên shot.characterSheetIds, fallback persona.defaultCharacterSheetIds)
 * 2. Vault items gắn ở cấp Activity (attachedVaultItemIds)
 * 3. Vault items bổ sung ở cấp Shot (vaultItemIds)
 */
export function resolveEffectiveVaultItems(
  persona: Persona,
  activity: Activity,
  shot: ActivityShot,
  allVaultItems: VaultItem[],
): VaultItem[] {
  const itemMap = new Map(allVaultItems.map((item) => [item.id, item]));
  const effectiveSheetIds =
    shot.characterSheetIds.length > 0 ? shot.characterSheetIds : persona.defaultCharacterSheetIds;

  const combinedIds = [
    ...effectiveSheetIds,
    ...activity.attachedVaultItemIds,
    ...shot.vaultItemIds,
  ];

  const seen = new Set<string>();
  const resolved: VaultItem[] = [];
  for (const id of combinedIds) {
    if (seen.has(id)) continue;
    const found = itemMap.get(id);
    if (found) {
      seen.add(id);
      resolved.push(found);
    }
  }
  return resolved;
}

/**
 * Tạo ReferenceSnapshot bất biến tại thời điểm lưu Take.
 */
export function createReferenceSnapshot(
  persona: Persona,
  activity: Activity,
  shot: ActivityShot,
  allVaultItems: VaultItem[],
): ReferenceSnapshot {
  const resolvedItems = resolveEffectiveVaultItems(persona, activity, shot, allVaultItems);

  return {
    capturedAt: Date.now(),
    personaName: persona.name,
    identity: { ...persona.identity },
    keyframeImageId: shot.keyframeImageId,
    usedVaultItems: resolvedItems.map((item) => ({
      itemId: item.id,
      version: item.version,
      type: item.type,
      name: item.name,
      promptDescription: item.promptDescription,
      referenceImageId: item.referenceImageId,
      sheetTag: item.sheetTag,
    })),
  };
}
