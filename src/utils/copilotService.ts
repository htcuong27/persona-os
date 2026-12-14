import type { CopilotSettings, CopilotSuggestionKind } from '../types/models';
import { buildOfflineHeuristicSuggestions } from './copilot/heuristic';
import { buildSystemPrompt, parseCopilotJsonResponse } from './copilot/promptAndParser';
import { callGeminiApi, callGroqApi, callOpenAICompatibleApi } from './copilot/providers';
import type { CopilotContextInput, CopilotGenerateResult } from './copilot/types';

export type { CopilotContextInput, CopilotGenerateResult } from './copilot/types';

export async function generateCopilotSuggestions(
  settings: CopilotSettings,
  kind: CopilotSuggestionKind,
  promptInput: string,
  ctx: CopilotContextInput,
): Promise<CopilotGenerateResult> {
  if (settings.provider === 'offline-heuristic') {
    return buildOfflineHeuristicSuggestions(kind, promptInput, ctx);
  }

  let fullPrompt = settings.provider.endsWith('-local') && kind === 'episode-script'
    ? [
        'Write exactly four consecutive shots for one short vertical film. Return JSON only.',
        'Keep the exact requested setting, time, cast and names. Do not add people or unrelated events.',
        'Main character: ' + ctx.persona.name + '. Use the name exactly. Show simple physically plausible actions.',
        'Respect every negative constraint. The twist must be a small visual detail or inner realization, never a new person.',
        'Keep the episode at the requested location. Use one continuous sequence and no extra subplot.',
        'Keep wardrobe, lighting, weather and props consistent between shots.',
        'The last shot must visibly complete the requested ending. Keep it realistic. Do not invent magic, effects or props.',
        'Use the twist slot for a detail of the requested action. No surprise plot is needed.',
        'Episode: ' + promptInput,
        'Write action in concise English. Write titles and spoken lines in ' +
          (ctx.language === 'vi' ? 'Vietnamese.' : 'English.'),
        'Follow this shape, filling all four distinct shots. Keep camera and dialogue natural.',
        JSON.stringify({ suggestions: [{ title: 'episode title', shots: ['hook', 'body', 'twist', 'cta'].map(
          (role) => ({ role, title: 'title', action: 'visual action', audioDialogue: 'voiceover', durationSec: 4 }),
        ) }] }),
        'Verify the exact brief and preserve every reference name in the actions.',
      ].join('\n')
    : buildSystemPrompt(kind, promptInput, ctx);
  if (ctx.ideasOnly) fullPrompt += '\nReturn two concise ideas with shots: []. Storyboards are generated separately.';
  const request = () =>
    settings.provider === 'gemini'
      ? callGeminiApi(settings, fullPrompt)
      : settings.provider === 'groq'
        ? callGroqApi(settings, fullPrompt)
        : callOpenAICompatibleApi(settings, fullPrompt);

  const rawText = await request();
  try {
    return parseCopilotJsonResponse(rawText, ctx);
  } catch {
    fullPrompt += '\nReturn only a JSON object with a non-empty suggestions array. No markdown.';
    return parseCopilotJsonResponse(await request(), ctx);
  }
}
