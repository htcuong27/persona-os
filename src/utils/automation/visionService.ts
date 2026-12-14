import { callLocalQwen } from '../copilot/providers';
import { blobToDataUrl, compressImageFile } from '../../db/mediaService';
import type {
  CharacterSheetTag,
  CopilotSettings,
  Persona,
  VaultItemType,
  VisionDescribeResult,
} from '../../types/models';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_TYPES = new Set<VaultItemType>([
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
]);

const VALID_TAGS = new Set<CharacterSheetTag>([
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
]);

function buildFallbackVision(
  fileName: string,
  hintType?: VaultItemType,
): VisionDescribeResult {
  const cleanName = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  const displayName = cleanName
    ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
    : 'Reference Visual Asset';

  const lower = cleanName.toLowerCase();
  const inferredType: VaultItemType =
    hintType ??
    (/face|portrait|sheet|headshot|front|profile/.test(lower)
      ? 'character-sheet'
      : /outfit|dress|shirt|jacket|hoodie|jeans|wardrobe/.test(lower)
        ? 'wardrobe'
        : /room|cafe|studio|street|gym|balcony|kitchen|office/.test(lower)
          ? 'location'
          : /cat|dog|pet|friend|cast/.test(lower)
            ? 'supporting-cast'
            : 'prop');

  const descriptions: Record<VaultItemType, string> = {
    'character-sheet': `Consistent portrait reference (${displayName}), natural skin texture, balanced soft daylight, crisp facial proportions and hair silhouette`,
    wardrobe: `${displayName}, clean modern fabric texture and silhouette, realistic garment folds, natural daylight color fidelity`,
    location: `${displayName}, cohesive interior/exterior environmental depth, warm natural window lighting, cinematic 9:16 composition`,
    prop: `${displayName}, tactile detailed hero object, clean material highlights, naturally scaled for handheld close-up shots`,
    'supporting-cast': `${displayName}, expressive secondary character/companion with consistent coloring and natural candid posture`,
  };

  return {
    name: displayName,
    suggestedType: inferredType,
    suggestedSheetTag: inferredType === 'character-sheet' ? 'front' : undefined,
    promptDescription: descriptions[inferredType],
    notes: 'Generated via local offline fallback.',
    usedFallback: true,
  };
}

export async function analyzeVaultImageWithVision(
  file: File,
  persona: Persona | undefined,
  settings: CopilotSettings,
  hintType?: VaultItemType,
): Promise<VisionDescribeResult> {
  const fallback = buildFallbackVision(file.name, hintType);
  if (settings.provider === 'offline-heuristic' || settings.provider === 'qwen4-local') {
    return fallback;
  }

  try {
    const compressed = await compressImageFile(file);
    const imageDataUrl = await blobToDataUrl(compressed.blob);
    const personaContext = persona
      ? `${persona.name} (${persona.niche}) — ${persona.identity.filmingStyle}`
      : '';

    let text: string;
    if (settings.provider === 'qwen35-local') {
      text = await callLocalQwen(settings, [
        'Describe the visible reference image in English. Return JSON only.',
        personaContext, hintType ? 'Category hint: ' + hintType : '',
        '{"name":"short title","suggestedType":"character-sheet|wardrobe|location|prop|supporting-cast","suggestedSheetTag":"front|profile|full-body|other","promptDescription":"detailed visual description","notes":"continuity tip"}',
      ].join('\n'), imageDataUrl.split(',')[1]);
    } else {
      const res = await fetch('/api/vision', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: settings.provider,
          imageDataUrl,
          personaContext,
          apiKey: settings.apiKey,
          model: settings.model,
          baseUrl: settings.baseUrl,
        }),
      });

      const contentType = res.headers.get('Content-Type') ?? '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        return {
          ...fallback,
          errorMessage:
            'Vision API (/api/vision) is unavailable on this server. Run `npm run dev` or `npm run cf:dev`.',
        };
      }

      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok || !isRecord(payload) || payload.ok !== true || typeof payload.text !== 'string') {
        const serverErr =
          isRecord(payload) && typeof payload.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : `Vision API error (HTTP ${res.status})`;
        return { ...fallback, errorMessage: serverErr };
      }
      text = payload.text;
    }

    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed) || typeof parsed.promptDescription !== 'string' || !parsed.promptDescription.trim()) {
      return { ...fallback, errorMessage: 'Missing promptDescription' };
    }

    const rawType = typeof parsed.suggestedType === 'string' ? (parsed.suggestedType as VaultItemType) : fallback.suggestedType;
    const suggestedType: VaultItemType = VALID_TYPES.has(rawType) ? rawType : fallback.suggestedType;
    const rawTag =
      typeof parsed.suggestedSheetTag === 'string'
        ? (parsed.suggestedSheetTag as CharacterSheetTag)
        : undefined;

    return {
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : fallback.name,
      suggestedType,
      suggestedSheetTag:
        suggestedType === 'character-sheet'
          ? rawTag && VALID_TAGS.has(rawTag)
            ? rawTag
            : 'front'
          : undefined,
      promptDescription: parsed.promptDescription.trim(),
      notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : undefined,
      usedFallback: false,
    };
  } catch (err) {
    return {
      ...fallback,
      errorMessage: err instanceof Error ? err.message : 'AI Vision request failed.',
    };
  }
}
