import type {
  Activity,
  CameraAngle,
  CameraMotion,
  ContinuityEntry,
  CopilotActivitySuggestion,
  CopilotGeneratedShot,
  CopilotSettings,
  CopilotSuggestionKind,
  Language,
  LightingStyle,
  Persona,
  ShotRole,
  StoryArc,
  VaultItem,
} from '../types/models';
import { getTodayDateString } from './format';
import { createId } from './id';

export interface CopilotContextInput {
  persona: Persona;
  vaultItems: VaultItem[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  activities: Activity[];
  selectedDate: string;
  language: Language;
}

export interface CopilotGenerateResult {
  summary: string;
  suggestions: CopilotActivitySuggestion[];
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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

function collectRecentContinuityNotes(
  activities: Activity[],
  continuityEntries: ContinuityEntry[],
): string[] {
  const notes: string[] = [];
  const sortedEntries = [...continuityEntries].sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of sortedEntries.slice(0, 4)) {
    notes.push(`[${entry.date}] ${entry.title}: ${entry.content}`);
  }
  const sortedActs = [...activities]
    .filter((a) => a.continuityNote.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const act of sortedActs.slice(0, 4)) {
    notes.push(`[${act.date} ${act.timeSlot}] ${act.title}: ${act.continuityNote}`);
  }
  return notes.slice(0, 6);
}

function buildOfflineHeuristicSuggestions(
  kind: CopilotSuggestionKind,
  promptInput: string,
  ctx: CopilotContextInput,
): CopilotGenerateResult {
  const { persona, vaultItems, storyArcs, continuityEntries, activities, selectedDate, language } =
    ctx;
  const isVi = language === 'vi';
  const targetDate = selectedDate || getTodayDateString();
  const activeArc = storyArcs.find((a) => a.status === 'active') ?? storyArcs[0];
  const wardrobe = vaultItems.find((v) => v.type === 'wardrobe');
  const location = vaultItems.find((v) => v.type === 'location');
  const prop = vaultItems.find((v) => v.type === 'prop');
  const supporting = vaultItems.find((v) => v.type === 'supporting-cast');
  const recentNotes = collectRecentContinuityNotes(activities, continuityEntries);
  const memoryCue =
    recentNotes[0] ??
    (isVi
      ? `Giữ đúng phong cách ${persona.identity.filmingStyle || 'vlog đời sống 9:16'} và tính cách ${persona.identity.personality || 'gần gũi'}.`
      : `Stay consistent with ${persona.identity.filmingStyle || '9:16 lifestyle vlog'} and ${persona.identity.personality || 'warm authentic tone'}.`);

  const defaultVaultIds = [wardrobe?.id, location?.id, prop?.id].filter((id): id is string =>
    Boolean(id),
  );
  const focusTopic = promptInput.trim();
  const catchphrase = persona.identity.catchphrases.trim();

  const makeShots = (topicTitle: string, slot: string): CopilotGeneratedShot[] => [
    {
      role: 'hook',
      title: isVi ? 'Mở đầu 3s giữ chân' : '3s Pattern-Interrupt Hook',
      durationSec: 3,
      cameraAngle: 'close-up',
      cameraMotion: 'handheld',
      lighting: slot < '12:00' ? 'natural-daylight' : 'golden-hour',
      action: `${persona.name} looks directly into the vertical 9:16 lens${location ? ` at ${location.name}` : ''}, reacting naturally to "${topicTitle}"${prop ? ` while holding ${prop.name}` : ''}.`,
      audioDialogue: isVi
        ? `${catchphrase ? `${catchphrase} — ` : ''}Mọi người không tin nổi chuyện xảy ra lúc ${slot} đâu: ${topicTitle}!`
        : `${catchphrase ? `${catchphrase} — ` : ''}You will not believe what happened at ${slot}: ${topicTitle}!`,
    },
    {
      role: 'body',
      title: isVi ? 'Diễn biến chính & bối cảnh' : 'Core Moment & World Context',
      durationSec: 5,
      cameraAngle: 'medium-shot',
      cameraMotion: 'tracking',
      lighting: slot < '17:00' ? 'natural-daylight' : 'candlelight-warm',
      action: `${persona.name}${wardrobe ? ` wearing ${wardrobe.name}` : ''} walks through the scene${supporting ? ` with ${supporting.name}` : ''}, showing authentic lifestyle details tied to "${topicTitle}".`,
      audioDialogue: isVi
        ? `Tiếp nối mạch chuyện gần đây (${activeArc ? activeArc.title : persona.niche || 'đời sống hàng ngày'}), hôm nay mình quyết định thử cách này.`
        : `Continuing our recent thread (${activeArc ? activeArc.title : persona.niche || 'daily life'}), today I decided to try this approach.`,
    },
    {
      role: 'twist',
      title: isVi ? 'Điểm nhấn / Twist bất ngờ' : 'Unexpected Detail / Twist',
      durationSec: 4,
      cameraAngle: 'pov',
      cameraMotion: 'zoom-in',
      lighting: 'soft-overcast',
      action: `Quick POV close-up revealing the key detail or reaction${prop ? ` featuring ${prop.name}` : ''}, matching ${persona.identity.filmingStyle || 'authentic handheld vlog style'}.`,
      audioDialogue: isVi
        ? `Và đây mới là chi tiết khiến mình bất ngờ nhất — nhớ giữ lại để tập sau mình cập nhật tiếp nhé!`
        : `And here is the exact detail that surprised me most — remember this for the next episode!`,
    },
    {
      role: 'cta',
      title: isVi ? 'Kết mở & Kêu gọi tương tác' : 'Open Loop & Comment CTA',
      durationSec: 3,
      cameraAngle: 'eye-level',
      cameraMotion: 'static',
      lighting: 'golden-hour',
      action: `${persona.name} smiles warmly to the camera, leaving an open cliffhanger for the next episode.`,
      audioDialogue: isVi
        ? `Bạn chọn phương án nào? Comment bên dưới để tập tối nay mình làm theo ý mọi người nha!`
        : `Which option would you pick? Drop a comment below and I will follow your vote in tonight's episode!`,
    },
  ];

  if (kind === 'daily-plan') {
    const slots = [
      {
        timeSlot: '08:00',
        title:
          focusTopic ||
          (isVi
            ? `Sáng cùng ${persona.name}: Mở màn ${activeArc ? activeArc.title : 'ngày mới'}`
            : `Morning with ${persona.name}: Starting ${activeArc ? activeArc.title : 'the day'}`),
        summary: isVi
          ? `Vlog sáng nhẹ nhàng giữ đúng continuity từ ký ức gần nhất.`
          : `Authentic morning routine keeping continuity with recent memory.`,
      },
      {
        timeSlot: '13:00',
        title: isVi
          ? `Giữa ngày${location ? ` tại ${location.name}` : ''}: ${focusTopic || 'Thử thách nhỏ'}`
          : `Midday${location ? ` at ${location.name}` : ''}: ${focusTopic || 'Mini challenge'}`,
        summary: isVi
          ? `Đẩy cao trào tuyến chuyện${activeArc ? ` "${activeArc.title}"` : ''}${prop ? ` kết hợp ${prop.name}` : ''}.`
          : `Advance the story arc${activeArc ? ` "${activeArc.title}"` : ''}${prop ? ` featuring ${prop.name}` : ''}.`,
      },
      {
        timeSlot: '19:30',
        title: isVi
          ? `Tối tổng kết & hé lộ tập ngày mai`
          : `Evening recap & tomorrow's cliffhanger`,
        summary: isVi
          ? `Tạo câu hỏi mở kéo tương tác bình luận và dẫn sang tập hôm sau.`
          : `Create an engaging open loop driving comments into tomorrow's episode.`,
      },
    ];

    const suggestions: CopilotActivitySuggestion[] = slots.map((slot) => ({
      id: createId('sug'),
      date: targetDate,
      timeSlot: slot.timeSlot,
      title: slot.title,
      summary: slot.summary,
      storyArcId: activeArc?.id,
      attachedVaultItemIds: defaultVaultIds,
      continuityNote: isVi
        ? `Tiếp nối: ${memoryCue.slice(0, 120)}`
        : `Continuity: ${memoryCue.slice(0, 120)}`,
      shots: makeShots(slot.title, slot.timeSlot),
      hook: isVi
        ? `Khung giờ ${slot.timeSlot} của ${persona.name}: ${slot.title}`
        : `${slot.timeSlot} with ${persona.name}: ${slot.title}`,
      caption: isVi
        ? `${slot.summary} ${activeArc ? `Tuyến chuyện: ${activeArc.title}.` : ''} Mọi người nghĩ sao?`
        : `${slot.summary} ${activeArc ? `Story Arc: ${activeArc.title}.` : ''} What do you think?`,
      hashtags: `#${persona.name.replace(/\s+/g, '')} #AIInfluencer #DailyVlog #ShortForm916`,
    }));

    return {
      summary: isVi
        ? `Đã tạo lịch sinh hoạt 3 khung giờ (08:00 · 13:00 · 19:30) cho ${persona.name} dựa trên Identity DNA, ${storyArcs.length} Story Arc và ${recentNotes.length} ghi chú ký ức.`
        : `Generated a 3-slot daily plan (08:00 · 13:00 · 19:30) for ${persona.name} using Identity DNA, ${storyArcs.length} Story Arcs, and ${recentNotes.length} continuity notes.`,
      suggestions,
    };
  }

  const singleTitle =
    focusTopic ||
    (kind === 'content-pack'
      ? isVi
        ? `Content Pack: ${activeArc ? activeArc.title : `Một ngày cùng ${persona.name}`}`
        : `Content Pack: ${activeArc ? activeArc.title : `A day with ${persona.name}`}`
      : isVi
        ? `Tập mới: ${activeArc ? activeArc.title : `Khoảnh khắc đời sống của ${persona.name}`}`
        : `New Episode: ${activeArc ? activeArc.title : `${persona.name}'s Lifestyle Moment`}`);

  const suggestion: CopilotActivitySuggestion = {
    id: createId('sug'),
    date: targetDate,
    timeSlot: '18:30',
    title: singleTitle,
    summary: isVi
      ? `Kịch bản 4 shot 9:16 (15s) bám sát ngoại hình, giọng nói và ký ức gần nhất của ${persona.name}.`
      : `4-shot 9:16 script (15s) aligned with ${persona.name}'s identity DNA and recent continuity.`,
    storyArcId: activeArc?.id,
    attachedVaultItemIds: defaultVaultIds,
    continuityNote: isVi
      ? `Ghi nhớ cho tập sau: Đã nhắc tới "${singleTitle}"${prop ? ` với ${prop.name}` : ''}.`
      : `Remember for next episode: Referenced "${singleTitle}"${prop ? ` with ${prop.name}` : ''}.`,
    shots: makeShots(singleTitle, '18:30'),
    hook: isVi
      ? `3 giây đầu không thể bỏ qua: ${singleTitle}`
      : `Unmissable 3-second hook: ${singleTitle}`,
    caption: isVi
      ? `${singleTitle} — ${memoryCue.slice(0, 140)} Comment bên dưới để chọn diễn biến tập tiếp theo!`
      : `${singleTitle} — ${memoryCue.slice(0, 140)} Comment below to vote on the next episode!`,
    hashtags: `#${persona.name.replace(/\s+/g, '')} #StoryArc #Shorts #Reels #TikTok`,
  };

  return {
    summary: isVi
      ? `Đã biên soạn kịch bản 4 shot 9:16 & Content Pack đa kênh cho "${singleTitle}" (chế độ Offline Heuristic).`
      : `Drafted a 4-shot 9:16 script & multi-channel Content Pack for "${singleTitle}" (Offline Heuristic mode).`,
    suggestions: [suggestion],
  };
}

function buildSystemPrompt(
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

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function parseCopilotJsonResponse(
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

async function callGeminiApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing Gemini API key.');
  }
  const model = settings.model.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.candidates) || data.candidates.length === 0) {
    throw new Error('Gemini API returned empty candidates.');
  }
  const first = data.candidates[0];
  if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
    throw new Error('Unexpected Gemini API response shape.');
  }
  const firstPart = first.content.parts[0];
  if (!isRecord(firstPart) || typeof firstPart.text !== 'string') {
    throw new Error('Gemini API response missing text part.');
  }
  return firstPart.text;
}

async function callOpenAICompatibleApi(
  settings: CopilotSettings,
  prompt: string,
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing OpenAI-compatible API key.');
  }
  const baseUrl = (settings.baseUrl?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.model.trim() || 'gpt-4o-mini';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        {
          role: 'system',
          content: 'You are Persona OS AI Copilot. Always reply with strictly valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`LLM API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new Error('LLM API returned empty choices.');
  }
  const first = data.choices[0];
  if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== 'string') {
    throw new Error('Unexpected OpenAI-compatible response shape.');
  }
  return first.message.content;
}

export async function generateCopilotSuggestions(
  settings: CopilotSettings,
  kind: CopilotSuggestionKind,
  promptInput: string,
  ctx: CopilotContextInput,
): Promise<CopilotGenerateResult> {
  if (settings.provider === 'offline-heuristic') {
    return buildOfflineHeuristicSuggestions(kind, promptInput, ctx);
  }

  const fullPrompt = buildSystemPrompt(kind, promptInput, ctx);
  const rawText =
    settings.provider === 'gemini'
      ? await callGeminiApi(settings, fullPrompt)
      : await callOpenAICompatibleApi(settings, fullPrompt);

  return parseCopilotJsonResponse(rawText, ctx);
}
