import type {
  AspectRatio,
  Asset,
  AssetType,
  CameraAngle,
  CameraMotion,
  CompilerTarget,
  LightingStyle,
  Project,
  Scene,
  SerializedMedia,
  Shot,
  ShotCraftExportPayload,
} from '../../types/models';
import { createId } from '../id';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

const VALID_ASSET_TYPES = new Set<AssetType>(['character', 'environment', 'style']);
const VALID_ASPECT_RATIOS = new Set<AspectRatio>(['16:9', '9:16', '1:1', '2.39:1']);
const VALID_COMPILERS = new Set<CompilerTarget>([
  'veo-3.1',
  'kling-3.0',
  'runway-gen-4.5',
  'wan-ltx',
]);

function validateAsset(raw: unknown, index: number): Asset {
  if (!isRecord(raw) || !isString(raw.id) || !isString(raw.name) || !isString(raw.promptDescription)) {
    throw new Error(`Invalid asset at index ${index}.`);
  }
  const type =
    isString(raw.type) && VALID_ASSET_TYPES.has(raw.type as AssetType)
      ? (raw.type as AssetType)
      : 'character';

  return {
    id: raw.id,
    type,
    name: raw.name,
    promptDescription: raw.promptDescription,
    notes: isString(raw.notes) ? raw.notes : undefined,
    referenceImageId: isString(raw.referenceImageId) ? raw.referenceImageId : undefined,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
}

function validateShot(raw: unknown, sceneId: string, index: number): Shot {
  if (!isRecord(raw) || !isString(raw.id) || !isString(raw.title)) {
    throw new Error(`Invalid shot at index ${index}.`);
  }

  const assetIds = Array.isArray(raw.assetIds)
    ? raw.assetIds.filter((id): id is string => isString(id))
    : [];

  const overrides: Partial<Record<CompilerTarget, string>> = {};
  if (isRecord(raw.promptOverrides)) {
    for (const key of VALID_COMPILERS) {
      const val = raw.promptOverrides[key];
      if (isString(val)) {
        overrides[key] = val;
      }
    }
  }

  return {
    id: raw.id,
    sceneId,
    order: typeof raw.order === 'number' ? raw.order : index,
    title: raw.title,
    durationSec: typeof raw.durationSec === 'number' && raw.durationSec > 0 ? raw.durationSec : 5,
    keyframeImageId: isString(raw.keyframeImageId) ? raw.keyframeImageId : undefined,
    assetIds,
    cameraAngle: (isString(raw.cameraAngle) ? raw.cameraAngle : 'medium-shot') as CameraAngle,
    cameraMotion: (isString(raw.cameraMotion) ? raw.cameraMotion : 'static') as CameraMotion,
    lighting: (isString(raw.lighting) ? raw.lighting : 'natural-daylight') as LightingStyle,
    lightingNotes: isString(raw.lightingNotes) ? raw.lightingNotes : undefined,
    action: isString(raw.action) ? raw.action : '',
    audioDialogue: isString(raw.audioDialogue) ? raw.audioDialogue : '',
    negativePrompt: isString(raw.negativePrompt) ? raw.negativePrompt : undefined,
    promptOverrides: overrides,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
}

function validateScene(raw: unknown, index: number): Scene {
  if (!isRecord(raw) || !isString(raw.id) || !isString(raw.title) || !Array.isArray(raw.shots)) {
    throw new Error(`Invalid scene at index ${index}.`);
  }

  const sceneId = raw.id;
  return {
    id: sceneId,
    order: typeof raw.order === 'number' ? raw.order : index,
    title: raw.title,
    summary: isString(raw.summary) ? raw.summary : undefined,
    collapsed: typeof raw.collapsed === 'boolean' ? raw.collapsed : false,
    shots: raw.shots.map((sh, shIdx) => validateShot(sh, sceneId, shIdx)),
  };
}

function validateMediaItem(raw: unknown, index: number): SerializedMedia {
  if (
    !isRecord(raw) ||
    !isString(raw.id) ||
    !isString(raw.mimeType) ||
    !isString(raw.dataUrl) ||
    !raw.dataUrl.startsWith('data:')
  ) {
    throw new Error(`Invalid media entry at index ${index}.`);
  }

  return {
    id: raw.id,
    mimeType: raw.mimeType,
    fileName: isString(raw.fileName) ? raw.fileName : 'image.webp',
    width: typeof raw.width === 'number' ? raw.width : 0,
    height: typeof raw.height === 'number' ? raw.height : 0,
    dataUrl: raw.dataUrl,
  };
}

export function validateExportPayload(parsed: unknown): ShotCraftExportPayload {
  if (!isRecord(parsed)) {
    throw new Error('Invalid ShotCraft export file structure.');
  }

  if (parsed.app !== 'ShotCraft' || parsed.schemaVersion !== 1) {
    throw new Error('Unsupported file format. Expected a ShotCraft v1 JSON backup.');
  }

  if (!isRecord(parsed.project)) {
    throw new Error('Missing project data in JSON file.');
  }

  const rawProj = parsed.project;
  if (!isString(rawProj.name) || !Array.isArray(rawProj.assets) || !Array.isArray(rawProj.scenes)) {
    throw new Error('Project data is missing required fields (name, assets, or scenes).');
  }

  const aspectRatio =
    isString(rawProj.aspectRatio) && VALID_ASPECT_RATIOS.has(rawProj.aspectRatio as AspectRatio)
      ? (rawProj.aspectRatio as AspectRatio)
      : '16:9';

  const defaultCompiler =
    isString(rawProj.defaultCompiler) &&
    VALID_COMPILERS.has(rawProj.defaultCompiler as CompilerTarget)
      ? (rawProj.defaultCompiler as CompilerTarget)
      : 'veo-3.1';

  const project: Project = {
    id: isString(rawProj.id) ? rawProj.id : createId('proj'),
    name: rawProj.name.trim() || 'Imported Project',
    description: isString(rawProj.description) ? rawProj.description : undefined,
    aspectRatio,
    defaultCompiler,
    assets: rawProj.assets.map((a, idx) => validateAsset(a, idx)),
    scenes: rawProj.scenes.map((s, idx) => validateScene(s, idx)),
    createdAt: typeof rawProj.createdAt === 'number' ? rawProj.createdAt : Date.now(),
    updatedAt: Date.now(),
  };

  const media = Array.isArray(parsed.media)
    ? parsed.media.map((m, idx) => validateMediaItem(m, idx))
    : [];

  return {
    schemaVersion: 1,
    exportedAt: isString(parsed.exportedAt) ? parsed.exportedAt : new Date().toISOString(),
    app: 'ShotCraft',
    project,
    media,
  };
}
