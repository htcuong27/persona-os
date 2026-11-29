import type {
  CameraAngle,
  CameraMotion,
  CopilotActivitySuggestion,
  CopilotGeneratedShot,
  CopilotSuggestionKind,
  LightingStyle,
  ShotRole,
} from '../../types/models';
import { getTodayDateString } from '../format';
import { createId } from '../id';
import {
  collectRecentContinuityNotes,
  isRecord,
  type CopilotContextInput,
  type CopilotGenerateResult,
} from './types';

const VALID_SHOT_ROLES: readonly ShotRole[] = ['hook', 'body', 'twist', 'cta'];
const VALID_ANGLES: readonly CameraAngle[] = [
  'eye-level',
  'low-angle',
  'high-angle',
  'birds-eye',
  'dutch-angle',
  'over-the-shoulder',
  'pov',
  'close-up',
  'extreme-close-up',
  'medium-shot',
  'wide-shot',
  'establishing',
];
const VALID_MOTIONS: readonly CameraMotion[] = [
  'static',
  'pan-left',
  'pan-right',
  'tilt-up',
  'tilt-down',
  'zoom-in',
  'zoom-out',
  'dolly-in',
  'dolly-out',
  'tracking',
  'handheld',
  'orbit',
  'drone-aerial',
  'crane-jib',
];
const VALID_LIGHTINGS: readonly LightingStyle[] = [
  'natural-daylight',
  'golden-hour',
  'blue-hour',
  'neon-cyberpunk',
  'moody-chiaroscuro',
  'soft-overcast',
  'studio-three-point',
  'backlit-silhouette',
  'candlelight-warm',
  'harsh-noir',
];

function pickOneOf<T extends string>(value: unknown, list: readonly T[], fallback: T): T {
  return typeof value === 'string' && list.includes(value as T) ? (value as T) : fallback;
}

function pickString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function pickDuration(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 30) {
    return Math.round(value);
  }
  return fallback;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

export function buildSystemPrompt(
  kind: CopilotSuggestionKind,
  promptInput: string,
  ctx: CopilotContextInput,
): string {
  const { persona, vaultItems, storyArcs, continuityEntries, activities, selectedDate, language } =
    ctx;
  const recentNotes = collectRecentContinuityNotes(activities, continuityEntries);
  const vaultSummary = vaultItems
    .slice(0, 12)
    .map((v) => `- [${v.id}] (${v.type}) ${v.name}: ${v.promptDescription}`)
    .join('\n');
  const arcSummary = storyArcs
    .slice(0, 6)
    .map((a) => `- [${a.id}] (${a.status}) ${a.title}: ${a.description}`)
    .join('\n');

  const countInstruction =
    kind === 'daily-plan'
      ? 'Generate 2 to 3 activity suggestions across different timeSlots (e.g. 08:30, 13:00, 19:30).'
      : 'Generate 1 rich activity suggestion with 4 vertical 9:16 shots (hook, body, twist, cta) and strong social content pack.';

  return [
    `You are Persona OS AI Copilot. Respond ONLY with valid JSON (no markdown fences).`,
    `User language: ${language === 'vi' ? 'Vietnamese (keep visual shot action in concise English for AI video/image compilers, and titles/dialogue/caption in Vietnamese)' : 'English'}.`,
    `Target date: ${selectedDate || getTodayDateString()}.`,
    `Task type: ${kind}. ${countInstruction}`,
    `User request: ${promptInput.trim() || 'Suggest engaging next content based on persona memory.'}`,
    ``,
    `PERSONA IDENTITY DNA:`,
    `- Name: ${persona.name} (${persona.niche})`,
    `- Bio: ${persona.bio}`,
    `- Face/Hair: ${persona.identity.faceAndHair}`,
    `- Voice/Pacing: ${persona.identity.voiceAndPacing}`,
    `- Personality: ${persona.identity.personality}`,
    `- Catchphrases: ${persona.identity.catchphrases}`,
    `- Filming Style: ${persona.identity.filmingStyle}`,
    ``,
    `STORY ARCS:\n${arcSummary || '(none)'}`,
    ``,
    `RECENT CONTINUITY MEMORY:\n${recentNotes.join('\n') || '(none)'}`,
    ``,
    `MEDIA VAULT ITEMS:\n${vaultSummary || '(none)'}`,
    ``,
    `REQUIRED JSON SCHEMA:`,
    `{`,
    `  "summary": "short overview string",`,
    `  "suggestions": [`,
    `    {`,
    `      "date": "YYYY-MM-DD",`,
    `      "timeSlot": "HH:mm",`,
    `      "title": "string",`,
    `      "summary": "string",`,
    `      "storyArcId": "optional matching arc id or empty string",`,
    `      "attachedVaultItemIds": ["matching vault item ids"],`,
    `      "continuityNote": "detail to remember for next episode",`,
    `      "hook": "short social hook",`,
    `      "caption": "social caption",`,
    `      "hashtags": "#tag1 #tag2",`,
    `      "shots": [`,
    `        {`,
    `          "role": "hook|body|twist|cta",`,
    `          "title": "string",`,
    `          "durationSec": 4,`,
    `          "cameraAngle": "eye-level|close-up|medium-shot|pov|wide-shot",`,
    `          "cameraMotion": "handheld|static|tracking|zoom-in|pan-left",`,
    `          "lighting": "natural-daylight|golden-hour|soft-overcast|candlelight-warm|studio-three-point",`,
    `          "action": "concise English visual action for image/video prompt compiler",`,
    `          "audioDialogue": "spoken line"`,
    `        }`,
    `      ]`,
    `    }`,
    `  ]`,
    `}`,
  ].join('\n');
}

export function parseCopilotJsonResponse(
  rawText: string,
  ctx: CopilotContextInput,
): CopilotGenerateResult {
  const cleaned = stripJsonFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('AI response was not valid JSON.');
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.suggestions)) {
    throw new Error('AI response JSON missing "suggestions" array.');
  }

  const validArcIds = new Set(ctx.storyArcs.map((a) => a.id));
  const validVaultIds = new Set(ctx.vaultItems.map((v) => v.id));
  const fallbackDate = ctx.selectedDate || getTodayDateString();

  const suggestions: CopilotActivitySuggestion[] = parsed.suggestions
    .filter(isRecord)
    .map((item, idx) => {
      const rawShots = Array.isArray(item.shots) ? item.shots.filter(isRecord) : [];
      const shots: CopilotGeneratedShot[] = rawShots.map((s, sIdx) => ({
        role: pickOneOf(s.role, VALID_SHOT_ROLES, VALID_SHOT_ROLES[sIdx % 4]),
        title: pickString(s.title, `Shot ${sIdx + 1}`),
        durationSec: pickDuration(s.durationSec, 4),
        cameraAngle: pickOneOf(s.cameraAngle, VALID_ANGLES, 'eye-level'),
        cameraMotion: pickOneOf(s.cameraMotion, VALID_MOTIONS, 'handheld'),
        lighting: pickOneOf(s.lighting, VALID_LIGHTINGS, 'natural-daylight'),
        action: pickString(s.action, ''),
        audioDialogue: pickString(s.audioDialogue, ''),
      }));

      const rawArcId = typeof item.storyArcId === 'string' ? item.storyArcId : undefined;
      const rawVaultIds = Array.isArray(item.attachedVaultItemIds)
        ? item.attachedVaultItemIds.filter(
            (id): id is string => typeof id === 'string' && validVaultIds.has(id),
          )
        : [];

      return {
        id: createId('sug'),
        date: pickString(item.date, fallbackDate),
        timeSlot: pickString(item.timeSlot, idx === 0 ? '09:00' : idx === 1 ? '14:00' : '19:30'),
        title: pickString(item.title, `AI Suggestion ${idx + 1}`),
        summary: pickString(item.summary, ''),
        storyArcId: rawArcId && validArcIds.has(rawArcId) ? rawArcId : undefined,
        attachedVaultItemIds: rawVaultIds,
        continuityNote: pickString(item.continuityNote, ''),
        shots,
        hook: pickString(item.hook, ''),
        caption: pickString(item.caption, ''),
        hashtags: pickString(item.hashtags, ''),
      };
    });

  if (suggestions.length === 0) {
    throw new Error('AI returned 0 usable suggestions.');
  }

  return {
    summary: pickString(parsed.summary, `Generated ${suggestions.length} suggestion(s).`),
    suggestions,
  };
}
