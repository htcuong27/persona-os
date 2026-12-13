import type {
  CharacterSheetTag,
  CopilotSettings,
  PersonaGenesisBlueprint,
  StoryArcColor,
  VaultItemType,
  Weekday,
} from '../../types/models';
import { callGeminiApi, callGroqApi, callOpenAICompatibleApi } from '../copilot/providers';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

const VALID_VAULT_TYPES = new Set<VaultItemType>([
  'character-sheet',
  'wardrobe',
  'location',
  'prop',
  'supporting-cast',
]);

const VALID_SHEET_TAGS = new Set<CharacterSheetTag>([
  'front',
  'three-quarter',
  'profile',
  'full-body',
  'happy',
  'surprised',
  'focused',
  'other',
]);

const VALID_ARC_COLORS = new Set<StoryArcColor>([
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
]);

function buildHeuristicGenesis(conceptPrompt: string): PersonaGenesisBlueprint {
  const cleanConcept = conceptPrompt.trim() || 'Creative urban lifestyle AI creator in Saigon';
  const words = cleanConcept
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const shortTopic = words.slice(0, 6).join(' ');
  const isTech = /tech|dev|ai|code|startup|setup|desk/i.test(cleanConcept);
  const isFitness = /gym|run|fitness|yoga|sport|healthy/i.test(cleanConcept);
  const isCafe = /cafe|coffee|matcha|barista|food|cook|kitchen/i.test(cleanConcept);

  const name = isTech
    ? 'Linh Nova'
    : isFitness
      ? 'Vy Pulse'
      : isCafe
        ? 'An Mộc'
        : 'Minh Anh Studio';

  const niche = isTech
    ? 'Minimalist Tech & Creative Workflow'
    : isFitness
      ? 'Urban Wellness & Daily Movement'
      : isCafe
        ? 'Slow Coffee & Cozy City Living'
        : `Daily Lifestyle & ${shortTopic}`;

  return {
    name,
    niche,
    bio: `AI Persona built automatically from concept: "${cleanConcept}". Designed for consistent 9:16 short-form storytelling.`,
    identity: {
      ageRange: '24–27 years old',
      faceAndHair:
        'Warm expressive dark eyes, natural light makeup, soft shoulder-length dark brown hair with subtle layers, approachable genuine smile',
      bodyAndBuild: 'Slender athletic build, relaxed natural posture, expressive hand gestures',
      voiceAndPacing:
        'Warm, clear conversational tone, crisp 3-second hook energy, rhythmic pacing for 15–30s vertical reels',
      personality: `Authentic, observant, witty, deeply passionate about ${niche.toLowerCase()}`,
      catchphrases: 'Wait until you see the detail... / Little ritual, big mood shift.',
      filmingStyle:
        'Handheld 9:16 iPhone cinematic vlog, natural window light, shallow depth of field, cozy authentic framing',
    },
    defaultImageCompiler: 'flux',
    defaultVideoCompiler: 'kling-3.0',
    starterVaultItems: [
      {
        type: 'character-sheet',
        name: `${name} — Primary Front Portrait`,
        sheetTag: 'front',
        promptDescription:
          'Front-facing eye-level portrait of a 25-year-old Vietnamese creator with soft shoulder-length dark brown hair, warm expressive eyes, natural soft daylight, neutral studio backdrop, crisp facial consistency',
        notes: 'Default anchor face sheet for all shots',
      },
      {
        type: 'wardrobe',
        name: 'Signature Minimalist Day Outfit',
        promptDescription:
          'Relaxed oatmeal linen overshirt layered over a fitted white ribbed tank, tailored charcoal trousers, minimalist silver watch and dainty hoop earrings',
        notes: 'High-consistency everyday look',
      },
      {
        type: 'location',
        name: 'Sunlit Home Studio & Balcony',
        promptDescription:
          'Warm minimalist Saigon apartment desk corner near floor-to-ceiling sheer curtains, golden morning sunlight casting soft shadows, wooden desk, ceramic mug, indoor monstera plant',
        notes: 'Primary recurring backdrop',
      },
      {
        type: 'prop',
        name: 'Hero Signature Prop',
        promptDescription:
          isTech
            ? 'Sleek matte aluminum laptop, mechanical low-profile keyboard, warm desk lamp, and iced pour-over coffee glass'
            : isCafe
              ? 'Handmade speckled ceramic pour-over coffee dripper, amber glass carafe, and linen coaster'
              : 'Minimalist iced matcha latte glass, pocket mirrorless camera, and cream linen notebook',
        notes: 'Recurring visual signature & affiliate slot',
      },
      {
        type: 'supporting-cast',
        name: 'Studio Companion Cat (Mochi)',
        promptDescription:
          'Fluffy cream-and-ginger British Shorthair cat lounging calmly near the sunlit window sill, expressive amber eyes',
        notes: 'High-retention recurring visual cameo',
      },
    ],
    starterStoryArc: {
      title: `30 Days of ${niche}`,
      description: `A serialized 9:16 short-form story arc documenting authentic routines, behind-the-scenes discoveries, and relatable moments rooted in: ${cleanConcept}.`,
      color: 'indigo',
    },
    starterRoutines: [
      {
        title: 'Morning Ritual & Aesthetic Reset',
        summary: 'Quick 3-second sensory hook showing morning light, signature drink, and daily intention.',
        timeSlot: '08:00',
        weekdays: [1, 3, 5] as Weekday[],
        aspectRatio: '9:16',
      },
      {
        title: 'Midday Deep Dive / Product Moment',
        summary: 'Hands-on storytelling featuring signature prop with a natural twist and save-worthy tip.',
        timeSlot: '12:30',
        weekdays: [2, 4, 6] as Weekday[],
        aspectRatio: '9:16',
      },
      {
        title: 'Sunday Golden Hour Reflection',
        summary: 'Warm cinematic recap connecting continuity moments from the week and teasing next week.',
        timeSlot: '18:30',
        weekdays: [0] as Weekday[],
        aspectRatio: '9:16',
      },
    ],
  };
}

function parseGenesisPayload(
  rawText: string,
  fallback: PersonaGenesisBlueprint,
): { blueprint: PersonaGenesisBlueprint; parsedOk: boolean } {
  try {
    const parsed: unknown = JSON.parse(extractJsonBlock(rawText));
    if (!isRecord(parsed)) return { blueprint: fallback, parsedOk: false };

    const idObj = isRecord(parsed.identity) ? parsed.identity : {};
    const rawVault = Array.isArray(parsed.starterVaultItems) ? parsed.starterVaultItems : [];
    const starterVaultItems = rawVault
      .filter(isRecord)
      .slice(0, 6)
      .map((item, idx) => {
        const rawType = typeof item.type === 'string' ? (item.type as VaultItemType) : 'prop';
        const type: VaultItemType = VALID_VAULT_TYPES.has(rawType) ? rawType : 'prop';
        const rawTag = typeof item.sheetTag === 'string' ? (item.sheetTag as CharacterSheetTag) : undefined;
        return {
          type,
          name: asString(item.name, `Starter Asset ${idx + 1}`),
          promptDescription: asString(
            item.promptDescription,
            fallback.starterVaultItems[idx % fallback.starterVaultItems.length].promptDescription,
          ),
          notes: typeof item.notes === 'string' ? item.notes.trim() : undefined,
          sheetTag: type === 'character-sheet' && rawTag && VALID_SHEET_TAGS.has(rawTag) ? rawTag : type === 'character-sheet' ? 'front' : undefined,
        };
      });

    const arcObj = isRecord(parsed.starterStoryArc) ? parsed.starterStoryArc : {};
    const rawColor = typeof arcObj.color === 'string' ? (arcObj.color as StoryArcColor) : 'indigo';
    const rawRoutines = Array.isArray(parsed.starterRoutines) ? parsed.starterRoutines : [];
    const starterRoutines = rawRoutines
      .filter(isRecord)
      .slice(0, 4)
      .map((r, idx) => {
        const weekdays = Array.isArray(r.weekdays)
          ? r.weekdays
              .map(Number)
              .filter((n): n is Weekday => Number.isInteger(n) && n >= 0 && n <= 6)
          : fallback.starterRoutines[idx % fallback.starterRoutines.length].weekdays;
        return {
          title: asString(r.title, `Routine ${idx + 1}`),
          summary: asString(r.summary, 'Auto-scheduled persona routine.'),
          timeSlot: asString(r.timeSlot, '09:00'),
          weekdays: weekdays.length > 0 ? weekdays : ([1, 3, 5] as Weekday[]),
          aspectRatio: '9:16' as const,
        };
      });

    return {
      blueprint: {
        name: asString(parsed.name, fallback.name),
        niche: asString(parsed.niche, fallback.niche),
        bio: asString(parsed.bio, fallback.bio),
        identity: {
          ageRange: asString(idObj.ageRange, fallback.identity.ageRange),
          faceAndHair: asString(idObj.faceAndHair, fallback.identity.faceAndHair),
          bodyAndBuild: asString(idObj.bodyAndBuild, fallback.identity.bodyAndBuild),
          voiceAndPacing: asString(idObj.voiceAndPacing, fallback.identity.voiceAndPacing),
          personality: asString(idObj.personality, fallback.identity.personality),
          catchphrases: asString(idObj.catchphrases, fallback.identity.catchphrases),
          filmingStyle: asString(idObj.filmingStyle, fallback.identity.filmingStyle),
        },
        defaultImageCompiler: 'flux',
        defaultVideoCompiler: 'kling-3.0',
        starterVaultItems: starterVaultItems.length > 0 ? starterVaultItems : fallback.starterVaultItems,
        starterStoryArc: {
          title: asString(arcObj.title, fallback.starterStoryArc.title),
          description: asString(arcObj.description, fallback.starterStoryArc.description),
          color: VALID_ARC_COLORS.has(rawColor) ? rawColor : 'indigo',
        },
        starterRoutines: starterRoutines.length > 0 ? starterRoutines : fallback.starterRoutines,
      },
      parsedOk: true,
    };
  } catch {
    return { blueprint: fallback, parsedOk: false };
  }
}

export interface PersonaGenesisResult {
  blueprint: PersonaGenesisBlueprint;
  usedFallback: boolean;
  fallbackReason?: string;
}

export async function generatePersonaGenesisBlueprint(
  conceptPrompt: string,
  settings: CopilotSettings,
): Promise<PersonaGenesisResult> {
  const fallback = buildHeuristicGenesis(conceptPrompt);
  if (settings.provider === 'offline-heuristic') {
    return { blueprint: fallback, usedFallback: true };
  }

  const prompt = [
    'You are Persona OS V4 Genesis Architect.',
    `Create a complete, production-ready AI Persona blueprint from this 1-sentence concept: "${conceptPrompt.trim()}"`,
    'All promptDescription fields MUST be in rich, consistent English for Flux/Kling/Veo rendering.',
    'Reply with STRICTLY valid JSON matching this schema:',
    '{"name":"string","niche":"string","bio":"string","identity":{"ageRange":"string","faceAndHair":"string","bodyAndBuild":"string","voiceAndPacing":"string","personality":"string","catchphrases":"string","filmingStyle":"string"},"starterVaultItems":[{"type":"character-sheet|wardrobe|location|prop|supporting-cast","name":"string","sheetTag":"front","promptDescription":"English visual description","notes":"string"}],"starterStoryArc":{"title":"string","description":"string","color":"indigo|emerald|amber|rose|sky|violet"},"starterRoutines":[{"title":"string","summary":"string","timeSlot":"HH:mm","weekdays":[1,3,5]}]}',
  ].join('\n');

  try {
    const rawText =
      settings.provider === 'gemini'
        ? await callGeminiApi(settings, prompt)
        : settings.provider === 'groq'
          ? await callGroqApi(settings, prompt)
          : await callOpenAICompatibleApi(settings, prompt);

    const parsed = parseGenesisPayload(rawText, fallback);
    if (!parsed.parsedOk) {
      return {
        blueprint: fallback,
        usedFallback: true,
        fallbackReason: 'AI returned invalid JSON blueprint.',
      };
    }

    return {
      blueprint: parsed.blueprint,
      usedFallback: false,
    };
  } catch (err) {
    const fallbackReason =
      err instanceof Error && err.message.trim()
        ? err.message.trim()
        : 'AI provider request failed.';
    return {
      blueprint: fallback,
      usedFallback: true,
      fallbackReason,
    };
  }
}
