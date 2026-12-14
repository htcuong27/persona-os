import type { Activity, AutomationJob, ChannelPublishEntry, Language, Persona, SocialPlatform } from '../../types/models';
import { SOCIAL_PLATFORMS } from '../../constants/persona';
import { episodeContext, includesNames, matchesReferenceNumbers, type EpisodeSources } from './episodeContext';
import { draftFields } from './localDraft';

export type ChannelDraft = Pick<ChannelPublishEntry, 'hook' | 'caption' | 'hashtags'> & { platform: SocialPlatform };

export function pendingChannels(activity: Activity, jobs: AutomationJob[]) {
  return SOCIAL_PLATFORMS.filter(platform => {
    const entry = activity.publishing[platform];
    return entry.status === 'pending' && !entry.delivery && !jobs.some(job =>
      job.activityId === activity.id && job.platform === platform && job.kind === 'dispatch-publish-webhook' &&
      (job.status === 'queued' || job.status === 'running'));
  });
}

export function groundedTags(raw: string, source: string, name: string) {
  const token = (s: string) => s.normalize('NFC').replace(/[^\p{L}\p{M}\d]/gu, '').slice(0, 40);
  const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  const text = fold(source.replace(/[^\p{L}\p{M}\d]/gu, ''));
  const tags = new Map<string, string>();
  for (const part of [...raw.split(/[,#;\n]+/), name]) {
    const tag = token(part);
    if (tag.length >= 2 && text.includes(fold(tag))) tags.set(fold(tag), '#' + tag);
  }
  return [...tags.values()].slice(0, 5).join(' ');
}

export async function draftPosts(
  persona: Persona, activity: Activity, sources: EpisodeSources,
  platforms: SocialPlatform[], language: Language,
): Promise<ChannelDraft[]> {
  const context = episodeContext(persona, sources, activity);
  const script = activity.shots.map(s => [s.role, s.action, s.audioDialogue].join(' ')).join('\n');
  const source = [persona.name, persona.niche, activity.title, activity.summary, script, ...context.names].join('\n');
  const keys = platforms.flatMap(p => [p + 'Hook', p + 'Caption', p + 'Hashtags']);
  const fields = await draftFields([
    'Write distinct, concise social posts in ' + language + ' for ' + platforms.join(', ') + '.',
    context.prompt, 'Episode and actual screenplay:', source,
    'Use the real events only. Each caption must contain the exact reference names. No private notes.',
    'Each hook must differ from its caption. Use 3 relevant hashtags from literal phrases in the episode, separated by #.',
    'TikTok: hook question. Instagram: visual detail. YouTube: short search title. Facebook: conversational.',
  ].join('\n'), keys, d => platforms.every(p => d[p + 'Hook'] !== d[p + 'Caption'] &&
    matchesReferenceNumbers(d[p + 'Hook'], context.names) && includesNames(d[p + 'Caption'], context.names)));
  return platforms.map(platform => ({
    platform, hook: fields[platform + 'Hook'], caption: fields[platform + 'Caption'],
    hashtags: groundedTags(fields[platform + 'Hashtags'], source, persona.name),
  }));
}
