import type { CopilotSettings } from '../../types/models';
import { callLocalQwen } from './providers';
import { isRecord } from './types';

export const localDraftSettings: CopilotSettings = {
  provider: 'qwen35-local', model: 'qwen3.5:4b', apiKey: '',
};

export function isLocalWorkspace() {
  return typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
}

export async function draftFields<K extends string>(
  brief: string, keys: K[], valid?: (fields: Record<K, string>) => boolean,
): Promise<Record<K, string>> {
  const fields = await requestFields(brief, keys);
  if (!valid || valid(fields)) return fields;
  const retry = await requestFields(brief + '\nCorrect the draft. Check all required names, numbers and constraints before answering.', keys);
  if (!valid(retry)) throw new Error('Qwen local: inconsistent');
  return retry;
}

async function requestFields<K extends string>(brief: string, keys: K[]): Promise<Record<K, string>> {
  const shape = Object.fromEntries(keys.map(key => [key, 'string']));
  const raw = await callLocalQwen(localDraftSettings, [
    brief, 'Return only a JSON object. Use non-empty strings, no arrays.', JSON.stringify(shape),
  ].join('\n'));
  const data: unknown = JSON.parse(raw);
  const result = {} as Record<K, string>;
  for (const key of keys) {
    const value = isRecord(data) ? data[key] : undefined;
    if (typeof value !== 'string' || !value.trim()) throw new Error('Qwen local: invalid');
    result[key] = value.trim();
  }
  return result;
}

export async function describeNamedAsset(name: string, type: string, niche: string, previous: string) {
  // Keep product numbers in the label so the translation cannot invent dimensions.
  const visualName = name.replace(/\b\d+\b(?!\s*(?:mm|cm|kg|ml|inch)\b)/gi, '').trim();
  const brief = [
    'Translate the visual attributes into one precise English description for a reference photo.',
    'Do not invent quantities, dimensions, ornamentation, people or background. Keep parts distinct from the object.',
    'Subject: ' + visualName, 'Category: ' + type, 'Field: ' + niche,
    previous && 'Existing description: ' + previous,
  ].filter(Boolean).join('\n');
  const { description } = await draftFields(brief, ['description']);
  const { verified } = await draftFields([
    'Check this translation against the original. Return the corrected English sentence in verified.',
    'Check the object noun first, then material, glaze, color, shape and attached parts. Correct any mistranslation.',
    'For ambiguous nouns use the correct category. Distinguish vessels such as bình (vase or bottle) and bát (bowl).',
    'Original: ' + visualName, 'Translation: ' + description,
  ].join('\n'), ['verified'], ({ verified }) =>
    !verified.match(/\d+/g)?.some(number => !visualName.includes(number)) &&
    !(/^bình\s/i.test(visualName) && /\bbowl\b/i.test(verified)));
  return 'Reference “' + name.trim() + '”. ' + verified;
}
