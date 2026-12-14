import { SOCIAL_PLATFORMS } from '../../constants/persona';
import type {
  Activity,
  ChannelPublishEntry,
  CopilotSettings,
  Language,
  PerformanceFeedbackSummary,
  Persona,
  SocialPlatform,
  StoryArc,
  VaultItem,
} from '../../types/models';
import { callGeminiApi, callGroqApi, callOpenAICompatibleApi } from '../copilot/providers';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function toTagToken(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);
}

function buildScheduledIsoUtc(dateKey: string, timeSlot: string): string {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeSlot.trim());
  if (!dateMatch) {
    return new Date().toISOString();
  }
  const hh = timeMatch ? Number(timeMatch[1]) : 19;
  const mm = timeMatch ? Number(timeMatch[2]) : 30;
  return new Date(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    hh,
    mm,
  ).toISOString();
}

function buildHeuristicChannelPacks(
  activity: Activity,
  persona: Persona,
  storyArc: StoryArc | undefined,
  vaultItems: VaultItem[],
  preferredTimes: Record<SocialPlatform, string>,
  language: Language = 'en',
): Record<SocialPlatform, Partial<ChannelPublishEntry>> {
  const hookShot = activity.shots.find((s) => s.role === 'hook') ?? activity.shots[0];
  const ctaShot = activity.shots.find((s) => s.role === 'cta');
  const rawHook =
    hookShot?.audioDialogue.trim() ||
    activity.publishing.tiktok.hook.trim() ||
    `POV: ${activity.title}`;
  const rawCta = ctaShot?.audioDialogue.trim() || 'Save this for your next routine!';

  const vaultMap = new Map(vaultItems.map((v) => [v.id, v]));
  const assetNames = activity.attachedVaultItemIds
    .map((id) => vaultMap.get(id)?.name)
    .filter((n): n is string => Boolean(n));

  const baseTag = toTagToken(persona.niche) || 'lifestyle';
  const nameTag = toTagToken(persona.name) || 'persona';
  const arcTag = storyArc ? toTagToken(storyArc.title) : '';

  const assetNote = assetNames.length > 0 ? `Featuring: ${assetNames.slice(0, 3).join(' · ')}.` : '';

  return {
    tiktok: {
      hook: rawHook.slice(0, 95),
      caption: `${rawHook}\n\n${activity.summary || activity.title} ${assetNote}\n${rawCta}`.trim(),
      hashtags: [`#${nameTag}`, `#${baseTag}`, arcTag ? `#${arcTag}` : '#dailyvlog', '#fyp', '#pov']
        .filter(Boolean)
        .join(' '),
      scheduledAt: buildScheduledIsoUtc(activity.date, preferredTimes.tiktok),
    },
    instagram: {
      hook: `${activity.title} ✨`,
      caption: [
        `${rawHook}`,
        '',
        storyArc ? `Part of "${storyArc.title}" — ${activity.summary || activity.title}.` : activity.summary || activity.title,
        assetNote,
        '',
        `💾 ${rawCta}`,
      ]
        .filter(Boolean)
        .join('\n'),
      hashtags: [
        `#${nameTag}`,
        `#${baseTag}`,
        '#reelsdaily',
        '#aestheticvlog',
        '#dailyritual',
        arcTag ? `#${arcTag}` : '',
      ]
        .filter(Boolean)
        .join(' '),
      scheduledAt: buildScheduledIsoUtc(activity.date, preferredTimes.instagram),
    },
    youtube: {
      hook: `${activity.title} | ${persona.name}`.slice(0, 68),
      caption: `${rawHook}\n\n${activity.summary || activity.title}. ${assetNote}\nSubscribe for the next episode! #Shorts`.trim(),
      hashtags: `#Shorts #${baseTag} #${nameTag}`,
      scheduledAt: buildScheduledIsoUtc(activity.date, preferredTimes.youtube),
    },
    facebook: {
      hook:
        language === 'vi'
          ? `${rawHook} — Bạn có hay gặp cảnh này không?`
          : `${rawHook} — Have you ever experienced this?`,
      caption:
        language === 'vi'
          ? `${activity.title}\n\n${activity.summary || rawHook} ${assetNote}\n\n${rawCta} Bình luận cho ${persona.name} biết cảm nhận của bạn nhé!`.trim()
          : `${activity.title}\n\n${activity.summary || rawHook} ${assetNote}\n\n${rawCta} Drop your thoughts for ${persona.name} in the comments!`.trim(),
      hashtags: `#${nameTag} #${baseTag} #reels`,
      scheduledAt: buildScheduledIsoUtc(activity.date, preferredTimes.facebook),
    },
  };
}

export async function generateAdaptedChannelPacks(params: {
  activity: Activity;
  persona: Persona;
  storyArc?: StoryArc;
  vaultItems: VaultItem[];
  preferredTimes: Record<SocialPlatform, string>;
  feedback: PerformanceFeedbackSummary;
  copilotSettings: CopilotSettings;
  language?: Language;
}): Promise<{ packs: Record<SocialPlatform, Partial<ChannelPublishEntry>>; usedFallback: boolean; fallbackPlatforms: SocialPlatform[] }> {
  const {
    activity,
    persona,
    storyArc,
    vaultItems,
    preferredTimes,
    feedback,
    copilotSettings,
    language = 'en',
  } = params;

  const fallback = buildHeuristicChannelPacks(
    activity,
    persona,
    storyArc,
    vaultItems,
    preferredTimes,
    language,
  );

  if (copilotSettings.provider === 'offline-heuristic') {
    return { packs: fallback, usedFallback: true, fallbackPlatforms: [...SOCIAL_PLATFORMS] };
  }

  const shotsSummary = activity.shots
    .map((s) => `[${s.role}] ${s.title}: ${s.action} | Dialogue: "${s.audioDialogue}"`)
    .join('\n');

  const prompt = [
    `You are Persona OS Multi-Platform Publishing Strategist for "${persona.name}" (${persona.niche}).`,
    `Voice & personality: ${persona.identity.voiceAndPacing}. ${persona.identity.personality}.`,
    `Episode: "${activity.title}" (${activity.date}). ${activity.summary ?? ''}`,
    storyArc ? `Story Arc: ${storyArc.title}` : '',
    shotsSummary ? `Storyboard:\n${shotsSummary}` : '',
    feedback.promptDirective ? `Analytics Feedback: ${feedback.promptDirective}` : '',
    'Adapt this episode into 4 DISTINCT platform-native Content Packs optimized for each algorithm:',
    '- tiktok: punchy 3s POV hook, conversational caption, 4-5 niche tags',
    '- instagram: aesthetic storytelling caption, save-worthy value, curated tags',
    '- youtube: SEO Shorts title (<68 chars) in hook, concise description + #Shorts',
    '- facebook: community engagement question hook, warm relatable caption',
    'Reply STRICTLY with JSON: {"tiktok":{"hook":"","caption":"","hashtags":""},"instagram":{"hook":"","caption":"","hashtags":""},"youtube":{"hook":"","caption":"","hashtags":""},"facebook":{"hook":"","caption":"","hashtags":""}}',
  ]
    .filter(Boolean)
    .join('\n');

  const rawText =
    copilotSettings.provider === 'gemini'
      ? await callGeminiApi(copilotSettings, prompt)
      : copilotSettings.provider === 'groq'
        ? await callGroqApi(copilotSettings, prompt)
        : await callOpenAICompatibleApi(copilotSettings, prompt);

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonBlock(rawText));
  } catch {
    throw new Error('AI returned malformed JSON while adapting 4 channel packs.');
  }
  if (!isRecord(parsed)) {
    throw new Error('AI returned unexpected payload while adapting 4 channel packs.');
  }

  const fallbackPlatforms: SocialPlatform[] = [];
  const merged: Record<SocialPlatform, Partial<ChannelPublishEntry>> = { ...fallback };
  for (const platform of SOCIAL_PLATFORMS) {
    const node = parsed[platform];
    if (!isRecord(node) || ['hook', 'caption', 'hashtags'].some(
      (key) => typeof node[key] !== 'string' || !node[key].trim(),
    )) fallbackPlatforms.push(platform);
    if (!isRecord(node)) continue;
    merged[platform] = {
      ...fallback[platform],
      hook:
        typeof node.hook === 'string' && node.hook.trim()
          ? node.hook.trim()
          : fallback[platform].hook,
      caption:
        typeof node.caption === 'string' && node.caption.trim()
          ? node.caption.trim()
          : fallback[platform].caption,
      hashtags:
        typeof node.hashtags === 'string' && node.hashtags.trim()
          ? node.hashtags.trim()
          : fallback[platform].hashtags,
    };
  }

  return { packs: merged, usedFallback: fallbackPlatforms.length > 0, fallbackPlatforms };
}
