import type { Activity, ActivityShot, ContinuityEntry, Persona, StoryArc, VaultItem } from '../../types/models';
import { collectRecentContinuityNotes } from './types';

export interface EpisodeSources {
  activities: Activity[];
  vaultItems: VaultItem[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
}

type Episode = Pick<Activity, 'date' | 'attachedVaultItemIds' | 'storyArcId'> & Partial<Activity>;

export function episodeContext(persona: Persona, sources: EpisodeSources, episode: Episode, shot?: ActivityShot) {
  const { date, storyArcId, attachedVaultItemIds } = episode;
  const arc = sources.storyArcs.find(a => a.personaId === persona.id && a.id === storyArcId);
  const relevant = (x: Activity | ContinuityEntry) => x.personaId === persona.id && x.date <= date &&
    (!x.storyArcId || x.storyArcId === storyArcId);
  const memory = collectRecentContinuityNotes(
    sources.activities.filter(a => relevant(a) && a.id !== episode.id),
    sources.continuityEntries.filter(relevant),
  ).map(note => note.slice(0, 240));
  const shots = shot ? [shot] : episode.shots ?? [];
  const selected = new Set([...attachedVaultItemIds, ...shots.flatMap(s => s.vaultItemIds)]);
  const sheets = shots.flatMap(s => s.characterSheetIds.length ? s.characterSheetIds : persona.defaultCharacterSheetIds);
  const ids = new Set([...selected, ...(sheets.length ? sheets : persona.defaultCharacterSheetIds)]);
  const assets = sources.vaultItems.filter(v => v.personaId === persona.id && ids.has(v.id));
  const names = assets.filter(v => selected.has(v.id) && v.type !== 'character-sheet').map(v => v.name);
  const prompt = [
    'Persona: ' + JSON.stringify({ name: persona.name, niche: persona.niche, bio: persona.bio, ...persona.identity }),
    arc && 'Story arc: ' + arc.title + ' — ' + arc.description,
    memory.length && 'Continuity (background only): ' + memory.join(' | '),
    episode.continuityNote && 'Episode continuity: ' + episode.continuityNote,
    ...assets.map(v => 'Reference ' + v.type + ': ' + v.name + ' — ' + v.promptDescription.slice(0, 400)),
    shot && 'Describe the visible action using these references. Do not rename or change the props.',
    !shot && names.length && 'Preserve the exact names, numbers, colours and shapes. Mention each name verbatim at least once: ' + JSON.stringify(names),
  ].filter(Boolean).join('\n');
  return { prompt, names };
}

export function includesNames(text: string, names: string[]) {
  const normalize = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  return names.every(name => normalize(text).includes(normalize(name))) && matchesReferenceNumbers(text, names);
}

export function matchesReferenceNumbers(text: string, names: string[]) {
  const pattern = /([\p{L}\p{M}]+)\s+(\d+)\b/gu;
  const labels = names.flatMap(name => [...name.toLowerCase().matchAll(pattern)]);
  for (const [, word, number] of text.toLowerCase().matchAll(pattern)) {
    const matching = labels.filter(m => m[1] === word);
    if (matching.length && !matching.some(m => m[2] === number)) return false;
  }
  return true;
}

export function emptyStoryboard(activity: Activity) {
  if (!activity.shots.length) return true;
  const [s] = activity.shots;
  return activity.shots.length === 1 && s.role === 'hook' && s.createdAt === s.updatedAt &&
    !s.action.trim() && !s.audioDialogue.trim() && !s.takes?.length && !s.selectedTake &&
    !s.keyframeImageId && !s.remoteKeyframeUrl && !s.characterSheetIds.length && !s.vaultItemIds.length &&
    !s.lightingNotes && !s.negativePrompt && !Object.keys(s.promptOverrides).length &&
    s.durationSec === 4 && s.cameraAngle === 'eye-level' && s.cameraMotion === 'handheld' &&
    s.lighting === 'natural-daylight' && ['Mở đầu', '3s Opening Hook'].includes(s.title);
}
