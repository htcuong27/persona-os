import {
  blobToDataUrl,
  collectPersonaReferencedMediaIds,
  dataUrlToBlob,
  getMediaRecord,
} from '../../db/mediaService';
import type {
  Activity,
  AutomationRule,
  ContinuityEntry,
  MediaRecord,
  Persona,
  PersonaAutomationConfig,
  PersonaOSExportPayload,
  RoutineTemplate,
  SavedTake,
  SerializedMedia,
  StoryArc,
  TeamMember,
  VaultItem,
  WebhookBridgeConfig,
} from '../../types/models';
import { createId } from '../id';
import { isPersonaOSExportPayload } from './validators';

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'persona'
  );
}

export interface ExportExtras {
  storyArcs?: StoryArc[];
  continuityEntries?: ContinuityEntry[];
  routineTemplates?: RoutineTemplate[];
  teamMembers?: TeamMember[];
  automationConfig?: PersonaAutomationConfig;
  automationRules?: AutomationRule[];
  webhookBridge?: WebhookBridgeConfig;
  includeMedia?: boolean;
}

export async function buildPersonaExportPayload(
  persona: Persona,
  vaultItems: VaultItem[],
  activities: Activity[],
  extras?: ExportExtras,
): Promise<PersonaOSExportPayload> {
  const includeMedia = extras?.includeMedia ?? true;
  const serializedMedia: SerializedMedia[] = [];

  if (includeMedia) {
    const referencedIds = collectPersonaReferencedMediaIds(persona, vaultItems, activities);
    for (const mediaId of referencedIds) {
      const record = await getMediaRecord(mediaId);
      if (!record) continue;
      const dataUrl = await blobToDataUrl(record.blob);
      serializedMedia.push({
        id: record.id,
        mimeType: record.mimeType,
        fileName: record.fileName,
        width: record.width,
        height: record.height,
        dataUrl,
      });
    }
  }

  return {
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    app: 'PersonaOS',
    persona,
    vaultItems,
    activities,
    storyArcs: extras?.storyArcs ?? [],
    continuityEntries: extras?.continuityEntries ?? [],
    routineTemplates: extras?.routineTemplates ?? [],
    teamMembers: extras?.teamMembers ?? [],
    automationConfig: extras?.automationConfig,
    automationRules: extras?.automationRules ?? [],
    webhookBridge: extras?.webhookBridge,
    media: serializedMedia,
  };
}

export async function exportPersonaToJson(
  persona: Persona,
  vaultItems: VaultItem[],
  activities: Activity[],
  extras?: ExportExtras,
): Promise<string> {
  const payload = await buildPersonaExportPayload(persona, vaultItems, activities, extras);

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `persona-os-${slugifyName(persona.name)}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return fileName;
}

export interface ImportedPersonaBundle {
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
  teamMembers: TeamMember[];
  automationConfig?: PersonaAutomationConfig;
  automationRules?: AutomationRule[];
  webhookBridge?: WebhookBridgeConfig;
  mediaRecords: MediaRecord[];
}

export async function preparePersonaImportFromPayload(
  parsed: PersonaOSExportPayload,
): Promise<ImportedPersonaBundle> {

  const now = Date.now();
  const newPersonaId = createId('persona');

  const mediaIdMap = new Map<string, string>();
  const mediaRecords: MediaRecord[] = [];
  for (const item of parsed.media) {
    const newMediaId = createId('media');
    mediaIdMap.set(item.id, newMediaId);
    const blob = await dataUrlToBlob(item.dataUrl);
    mediaRecords.push({
      id: newMediaId,
      personaId: newPersonaId,
      blob,
      mimeType: item.mimeType || blob.type || 'image/webp',
      fileName: item.fileName,
      width: item.width,
      height: item.height,
      sizeBytes: blob.size,
      createdAt: now,
    });
  }

  const remapMedia = (id?: string): string | undefined => (id ? mediaIdMap.get(id) : undefined);

  const vaultIdMap = new Map<string, string>();
  const vaultItems: VaultItem[] = parsed.vaultItems.map((item) => {
    const newId = createId('vault');
    vaultIdMap.set(item.id, newId);
    return {
      ...item,
      id: newId,
      personaId: newPersonaId,
      referenceImageId: remapMedia(item.referenceImageId),
    };
  });

  const remapVaultIds = (ids: string[]): string[] =>
    ids.map((id) => vaultIdMap.get(id)).filter((id): id is string => Boolean(id));

  const arcIdMap = new Map<string, string>();
  const storyArcs: StoryArc[] = (parsed.storyArcs ?? []).map((arc) => {
    const newId = createId('arc');
    arcIdMap.set(arc.id, newId);
    return {
      ...arc,
      id: newId,
      personaId: newPersonaId,
    };
  });

  const remapArcId = (id?: string): string | undefined => (id ? arcIdMap.get(id) : undefined);

  const continuityEntries: ContinuityEntry[] = (parsed.continuityEntries ?? []).map((entry) => ({
    ...entry,
    id: createId('mem'),
    personaId: newPersonaId,
    storyArcId: remapArcId(entry.storyArcId),
  }));

  const routineIdMap = new Map<string, string>();
  const routineTemplates: RoutineTemplate[] = (parsed.routineTemplates ?? []).map((tpl) => {
    const newId = createId('routine');
    routineIdMap.set(tpl.id, newId);
    return {
      ...tpl,
      id: newId,
      personaId: newPersonaId,
      storyArcId: remapArcId(tpl.storyArcId),
      attachedVaultItemIds: remapVaultIds(tpl.attachedVaultItemIds),
      weekdays: [...tpl.weekdays],
    };
  });

  const remapTake = (take: SavedTake): SavedTake => ({
    ...take,
    id: createId('take'),
    resultThumbnailMediaId: remapMedia(take.resultThumbnailMediaId),
    snapshot: {
      ...take.snapshot,
      identity: { ...take.snapshot.identity },
      keyframeImageId: remapMedia(take.snapshot.keyframeImageId),
      usedVaultItems: take.snapshot.usedVaultItems.map((snap) => ({
        ...snap,
        itemId: vaultIdMap.get(snap.itemId) ?? snap.itemId,
        referenceImageId: remapMedia(snap.referenceImageId),
      })),
    },
  });

  const persona: Persona = {
    ...parsed.persona,
    id: newPersonaId,
    avatarMediaId: remapMedia(parsed.persona.avatarMediaId),
    defaultCharacterSheetIds: remapVaultIds(parsed.persona.defaultCharacterSheetIds),
    identity: { ...parsed.persona.identity },
    createdAt: now,
    updatedAt: now,
  };

  const activities: Activity[] = parsed.activities.map((activity) => ({
    ...activity,
    id: createId('act'),
    personaId: newPersonaId,
    storyArcId: remapArcId(activity.storyArcId),
    routineTemplateId: activity.routineTemplateId
      ? routineIdMap.get(activity.routineTemplateId)
      : undefined,
    attachedVaultItemIds: remapVaultIds(activity.attachedVaultItemIds),
    shots: activity.shots.map((shot) => {
      const remappedTakes = shot.takes?.map(remapTake);
      const remappedSelected =
        remappedTakes?.find((t) => t.isFinal) ??
        (shot.selectedTake ? remapTake(shot.selectedTake) : undefined);

      return {
        ...shot,
        id: createId('shot'),
        keyframeImageId: remapMedia(shot.keyframeImageId),
        characterSheetIds: remapVaultIds(shot.characterSheetIds),
        vaultItemIds: remapVaultIds(shot.vaultItemIds),
        promptOverrides: { ...shot.promptOverrides },
        takes: remappedTakes ?? (remappedSelected ? [remappedSelected] : []),
        selectedTake: remappedSelected,
      };
    }),
    publishing: {
      tiktok: {
        ...activity.publishing.tiktok,
        performance: activity.publishing.tiktok.performance
          ? { ...activity.publishing.tiktok.performance }
          : undefined,
      },
      instagram: {
        ...activity.publishing.instagram,
        performance: activity.publishing.instagram.performance
          ? { ...activity.publishing.instagram.performance }
          : undefined,
      },
      youtube: {
        ...activity.publishing.youtube,
        performance: activity.publishing.youtube.performance
          ? { ...activity.publishing.youtube.performance }
          : undefined,
      },
      facebook: {
        ...activity.publishing.facebook,
        performance: activity.publishing.facebook.performance
          ? { ...activity.publishing.facebook.performance }
          : undefined,
      },
    },
  }));

  const automationConfig: PersonaAutomationConfig | undefined = parsed.automationConfig
    ? {
        ...parsed.automationConfig,
        personaId: newPersonaId,
        approvalGates: [...parsed.automationConfig.approvalGates],
        preferredPublishTimes: { ...parsed.automationConfig.preferredPublishTimes },
        updatedAt: now,
      }
    : undefined;

  const automationRules: AutomationRule[] | undefined = parsed.automationRules
    ? parsed.automationRules.map((rule) => ({
        ...rule,
        id: createId('rule'),
        personaId: newPersonaId,
        updatedAt: now,
      }))
    : undefined;

  const webhookBridge: WebhookBridgeConfig | undefined = parsed.webhookBridge
    ? {
        ...parsed.webhookBridge,
        personaId: newPersonaId,
        enabledPlatforms: [...parsed.webhookBridge.enabledPlatforms],
        updatedAt: now,
      }
    : undefined;

  return {
    persona,
    vaultItems,
    activities,
    storyArcs,
    continuityEntries,
    routineTemplates,
    teamMembers: parsed.teamMembers ?? [],
    automationConfig,
    automationRules,
    webhookBridge,
    mediaRecords,
  };
}

export async function parseAndPreparePersonaImport(file: File): Promise<ImportedPersonaBundle> {
  const rawText = await file.text();
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON file.');
  }

  if (!isPersonaOSExportPayload(parsed)) {
    throw new Error('Unsupported or corrupted Persona OS backup schema.');
  }

  return preparePersonaImportFromPayload(parsed);
}
