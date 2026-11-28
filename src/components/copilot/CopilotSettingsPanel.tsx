import { memo } from 'react';
import { COPILOT_PROVIDERS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { CopilotSettings } from '../../types/models';

interface CopilotSettingsPanelProps {
  settings: CopilotSettings;
  onUpdate: (patch: Partial<CopilotSettings>) => void;
}

export const CopilotSettingsPanel = memo(function CopilotSettingsPanel({
  settings,
  onUpdate,
}: CopilotSettingsPanelProps) {
  const { t } = useTranslation();

  return (
    <section className="space-y-4 rounded-xl border border-indigo-500/30 bg-zinc-900/70 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-zinc-100">{t.v3.copilot.settingsTitle}</h2>
        <span className="text-[10px] text-zinc-500">{t.v3.copilot.localKeyHint}</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {COPILOT_PROVIDERS.map((prov) => (
          <button
            key={prov}
            type="button"
            onClick={() => {
              const defaultModel =
                prov === 'gemini'
                  ? 'gemini-2.5-flash'
                  : prov === 'openai-compatible'
                    ? 'gpt-4o-mini'
                    : settings.model;
              onUpdate({ provider: prov, model: defaultModel });
            }}
            className={`rounded-lg border p-2.5 text-left transition-colors ${
              settings.provider === prov
                ? 'border-indigo-500 bg-indigo-500/12 text-zinc-100'
                : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <p className="text-xs font-semibold">{t.v3.copilot.providers[prov]}</p>
            <p className="mt-0.5 text-[10px] text-zinc-500">{t.v3.copilot.providerDescs[prov]}</p>
          </button>
        ))}
      </div>

      {settings.provider !== 'offline-heuristic' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.v3.copilot.apiKeyLabel}
            </label>
            <input
              type="password"
              value={settings.apiKey}
              onChange={(e) => onUpdate({ apiKey: e.target.value })}
              placeholder="AIza... / sk-..."
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.v3.copilot.modelLabel}
            </label>
            <input
              type="text"
              value={settings.model}
              onChange={(e) => onUpdate({ model: e.target.value })}
              placeholder="gemini-2.5-flash"
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {settings.provider === 'openai-compatible' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                {t.v3.copilot.baseUrlLabel}
              </label>
              <input
                type="url"
                value={settings.baseUrl ?? ''}
                onChange={(e) => onUpdate({ baseUrl: e.target.value })}
                placeholder="https://api.openai.com/v1"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
});
