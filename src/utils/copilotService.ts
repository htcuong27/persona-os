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

  const fullPrompt = buildSystemPrompt(kind, promptInput, ctx);
  const rawText =
    settings.provider === 'gemini'
      ? await callGeminiApi(settings, fullPrompt)
      : settings.provider === 'groq'
        ? await callGroqApi(settings, fullPrompt)
        : await callOpenAICompatibleApi(settings, fullPrompt);

  return parseCopilotJsonResponse(rawText, ctx);
}
