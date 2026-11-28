import type {
  Activity,
  ActivityShot,
  Language,
  Persona,
  ReferenceSnapshot,
  VaultItem,
  WorkspaceTab,
} from '../types/models';

export const META_ACTIVE_PERSONA = 'activePersonaId';
export const META_LANGUAGE = 'language';
export const META_ACTIVE_TAB = 'activeTab';
export const META_SELECTED_DATE = 'selectedDate';
export const LANGUAGE_STORAGE_KEY = 'persona-os-language';

export function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return stored === 'en' || stored === 'vi' ? stored : 'vi';
}

export function isWorkspaceTab(value: string): value is WorkspaceTab {
  return value === 'vault' || value === 'planner' || value === 'studio' || value === 'publishing';
}

export function sortActivitiesChronologically(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.timeSlot !== b.timeSlot) return a.timeSlot.localeCompare(b.timeSlot);
    return a.createdAt - b.createdAt;
  });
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
