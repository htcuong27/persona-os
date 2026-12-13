import type { CopilotTranslations } from '../types/copilot';

export const EN_COPILOT: CopilotTranslations = {
  toastCopilotSuccess: (count) => `AI Copilot generated ${count} memory-aware suggestion(s)`,
  toastCopilotFailed: 'AI Copilot failed to generate suggestions.',
  toastAppliedSuggestion: (title) => `Applied "${title}" to Planner & Studio`,
  copilot: {
    heading: 'AI Copilot — Memory-Aware Producer',
    subtitle:
      'Reads Identity DNA, Story Arcs, Continuity Log, and Media Vault to generate daily plans, 9:16 storyboards, and Content Packs.',
    contextLoaded: 'Context loaded',
    contextArcs: (count) => `${count} active Story Arc(s)`,
    contextMemories: (count) => `${count} Continuity note(s)`,
    contextVault: (count) => `${count} Vault item(s)`,
    settingsTitle: 'AI Provider Settings (BYOK / Offline)',
    localKeyHint: 'API keys stay strictly in local IndexedDB and are never exported in JSON backups.',
    qwen35: {
      available: 'Draft four-shot scripts and channel copy locally without an API key.',
      memory: 'Insufficient RAM for Qwen3.5 4B.',
      offline: 'Start Ollama and reopen Settings.',
      missing: 'Run ollama pull qwen3.5:4b and reopen Settings.',
      checking: 'Checking Ollama…',
    },
    qwen4: {
      available: 'Qwen4 found in Ollama. Output quality has not been tested.',
      memory: 'Insufficient RAM for the 36–37 GB Ollama model. Use Offline mode and copy prompts from Studio.',
      offline: 'Run Ollama and Vite on localhost. No automatic API fallback.',
      missing: 'Model missing. Run ollama pull qwen4:35b-a3b on a machine with sufficient memory.',
      checking: 'Checking Ollama…',
    },
    providers: {
      'qwen35-local': 'Qwen3.5 4B · Ollama',
      'qwen4-local': 'Qwen4 · Ollama',
      'offline-heuristic': 'Offline Heuristic (Free)',
      gemini: 'Google Gemini API (BYOK)',
      groq: 'Groq Cloud API (BYOK)',
      'openai-compatible': 'OpenAI-Compatible (BYOK)',
    },
    providerDescs: {
      'qwen35-local': 'Draft four-shot scripts and channel copy locally without an API key.',
      'qwen4-local': 'Write content with local Ollama. No API key required.',
      'offline-heuristic': 'Runs instantly with zero API key using your DNA, Memory & Vault.',
      gemini: 'Calls Gemini REST API (e.g. gemini-3.5-flash-lite) directly with your key.',
      groq: 'Ultra-fast Groq inference (e.g. openai/gpt-oss-120b) with your gsk_ API key.',
      'openai-compatible': 'Works with OpenAI, OpenRouter, or local Ollama via custom Base URL.',
    },
    apiKeyLabel: 'API Key',
    modelLabel: 'Model Name',
    baseUrlLabel: 'Base URL',
    kinds: {
      'daily-plan': 'Daily Life Schedule',
      'episode-script': '9:16 Episode & Storyboard',
      'content-pack': '4-Channel Content Pack',
    },
    kindDescs: {
      'daily-plan': 'Suggests 3 time-slotted activities aligned with your active Story Arc.',
      'episode-script': 'Drafts a 4-shot 9:16 episode: Hook 3s → Body → Twist → CTA.',
      'content-pack': 'Generates hooks, captions & hashtags ready for all 4 social platforms.',
    },
    promptPlaceholder:
      'Describe a topic, product, or twist for this episode (or leave blank to auto-suggest from recent continuity)...',
    memoryAutoInjectHint: 'Automatically injects Identity DNA, Story Arcs & recent Continuity notes.',
    generateButton: 'Generate Suggestions',
    generating: 'Synthesizing from memory...',
    emptyTitle: 'No AI Copilot runs yet',
    emptyDesc:
      'Pick a mode above and click "Generate Suggestions" — works out of the box even without an API key.',
    applyButton: 'Apply to Planner & Studio',
    deleteRunTitle: 'Delete Copilot run?',
    deleteRunDesc: 'Remove this generation record from AI Copilot history?',
  },
};
