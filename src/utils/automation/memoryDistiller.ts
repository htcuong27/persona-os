import type { Activity, Persona, VaultItem } from '../../types/models';

export interface DistilledMemoryResult {
  continuityNote: string;
  entryTitle: string;
  entryContent: string;
}

/**
 * Automatically distills key continuity facts (plot beat, wardrobe, props, dialogue hooks)
 * from a finalized Activity into both `activity.continuityNote` and a standalone `ContinuityEntry`.
 */
export function distillActivityContinuity(
  activity: Activity,
  persona: Persona,
  vaultItems: VaultItem[],
): DistilledMemoryResult {
  const vaultMap = new Map(vaultItems.map((v) => [v.id, v]));
  const usedAssetNames = activity.attachedVaultItemIds
    .map((id) => vaultMap.get(id)?.name)
    .filter((name): name is string => Boolean(name));

  const keyBeats = activity.shots
    .slice(0, 4)
    .map((shot) => {
      const snippet = shot.action.trim() || shot.audioDialogue.trim();
      return snippet ? `[${shot.role.toUpperCase()}] ${snippet.slice(0, 90)}` : '';
    })
    .filter(Boolean);

  const assetLine =
    usedAssetNames.length > 0 ? `Assets featured: ${usedAssetNames.join(', ')}.` : '';
  const summaryNote =
    activity.continuityNote.trim() ||
    `${persona.name} filmed "${activity.title}" (${activity.date}). ${assetLine} Remember callbacks for the next episode.`.trim();

  const entryContent = [
    summaryNote,
    keyBeats.length > 0 ? `Key beats:\n• ${keyBeats.join('\n• ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    continuityNote: summaryNote,
    entryTitle: `Memory: ${activity.title}`,
    entryContent,
  };
}
