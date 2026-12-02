import { memo } from 'react';
import { COPILOT_PROVIDERS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { CopilotSettings } from '../../types/models';
import { FormField, Input } from '../ui';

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
    <section className="space-y-4 rounded-xl border border-cyan-500/30 bg-zinc-900/70 p-4">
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
                ? 'border-cyan-500 bg-cyan-500/12 text-zinc-100'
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
          <FormField label={t.v3.copilot.apiKeyLabel} compact>
            <Input
              type="password"
              size="sm"
              value={settings.apiKey}
              onChange={(e) => onUpdate({ apiKey: e.target.value })}
              placeholder="AIza... / sk-..."
            />
          </FormField>
          <FormField label={t.v3.copilot.modelLabel} compact>
            <Input
              type="text"
              size="sm"
              mono
              value={settings.model}
              onChange={(e) => onUpdate({ model: e.target.value })}
              placeholder="gemini-2.5-flash"
            />
          </FormField>
          {settings.provider === 'openai-compatible' && (
            <FormField label={t.v3.copilot.baseUrlLabel} compact>
              <Input
                type="url"
                size="sm"
                mono
                value={settings.baseUrl ?? ''}
                onChange={(e) => onUpdate({ baseUrl: e.target.value })}
                placeholder="https://api.openai.com/v1"
              />
            </FormField>
          )}
        </div>
      )}
    </section>
  );
});
