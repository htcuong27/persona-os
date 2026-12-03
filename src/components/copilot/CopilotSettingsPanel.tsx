import { memo, useEffect, useId, useMemo, useState } from 'react';
import { Check, ExternalLink, RotateCcw } from 'lucide-react';
import { COPILOT_PROVIDERS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { CopilotProvider, CopilotSettings } from '../../types/models';
import {
  areCopilotSettingsEqual,
  mergeCopilotSettingsPatch,
  normalizeCopilotSettings,
  switchCopilotProvider,
} from '../../utils/copilot/settings';
import { Button, FormField, Input } from '../ui';

interface CopilotSettingsPanelProps {
  settings: CopilotSettings;
  onUpdate: (patch: Partial<CopilotSettings>) => void;
  /** When true, parent component manages draft state and the Confirm & Save action. */
  controlled?: boolean;
}

export const CopilotSettingsPanel = memo(function CopilotSettingsPanel({
  settings,
  onUpdate,
  controlled = false,
}: CopilotSettingsPanelProps) {
  const { t } = useTranslation();
  const fieldId = useId();
  const guide = t.settings.aiSetup;
  const [draft, setDraft] = useState<CopilotSettings>(() => normalizeCopilotSettings(settings));

  useEffect(() => {
    if (!controlled) {
      setDraft(normalizeCopilotSettings(settings));
    }
  }, [controlled, settings]);

  const activeSettings = controlled ? settings : draft;
  const providerMeta =
    activeSettings.provider === 'gemini'
      ? {
          steps: guide.geminiSteps,
          keysUrl: 'https://aistudio.google.com/apikey',
          openKeysLabel: guide.openGeminiKeys,
          modelPlaceholder: 'gemini-2.5-flash',
          keyPlaceholder: 'AIza...',
        }
      : activeSettings.provider === 'groq'
        ? {
            steps: guide.groqSteps,
            keysUrl: 'https://console.groq.com/keys',
            openKeysLabel: guide.openGroqKeys,
            modelPlaceholder: 'llama-3.3-70b-versatile',
            keyPlaceholder: 'gsk_...',
          }
        : {
            steps: guide.openAiSteps,
            keysUrl: 'https://platform.openai.com/api-keys',
            openKeysLabel: guide.openOpenAiKeys,
            modelPlaceholder: 'gpt-4o-mini',
            keyPlaceholder: 'sk-...',
          };

  const isDirty = useMemo(
    () => (!controlled ? !areCopilotSettingsEqual(draft, settings) : false),
    [controlled, draft, settings],
  );

  const handleSelectProvider = (prov: CopilotProvider) => {
    const next = switchCopilotProvider(activeSettings, prov);
    if (controlled) {
      onUpdate(next);
    } else {
      setDraft(next);
    }
  };

  const handleFieldChange = (patch: Partial<CopilotSettings>) => {
    const next = mergeCopilotSettingsPatch(activeSettings, patch);
    if (controlled) {
      onUpdate(next);
    } else {
      setDraft(next);
    }
  };

  const handleConfirmSave = () => {
    const normalized = normalizeCopilotSettings(draft, { trim: true });
    setDraft(normalized);
    onUpdate(normalized);
  };

  const handleDiscard = () => {
    setDraft(normalizeCopilotSettings(settings));
  };

  return (
    <section className="space-y-4 rounded-xl border border-cyan-500/30 bg-zinc-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-zinc-100">{t.v3.copilot.settingsTitle}</h2>
        {!controlled && <span className="text-[10px] text-zinc-500">{t.v3.copilot.localKeyHint}</span>}
      </div>
      <p className="text-xs leading-relaxed text-zinc-400">{guide.intro}</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {COPILOT_PROVIDERS.map((prov) => (
          <button
            key={prov}
            type="button"
            aria-pressed={activeSettings.provider === prov}
            onClick={() => handleSelectProvider(prov)}
            className={`rounded-lg border p-2.5 text-left transition-colors ${
              activeSettings.provider === prov
                ? 'border-cyan-500 bg-cyan-500/12 text-zinc-100'
                : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <p className="text-xs font-semibold">{t.v3.copilot.providers[prov]}</p>
            <p className="mt-0.5 text-[10px] text-zinc-500">{t.v3.copilot.providerDescs[prov]}</p>
          </button>
        ))}
      </div>

      {activeSettings.provider !== 'offline-heuristic' && (
        <div className="space-y-3">
          <FormField label={t.v3.copilot.apiKeyLabel} htmlFor={`${fieldId}-key`} compact>
            <div id={`${fieldId}-key-help`} className="mb-2 space-y-1 text-xs text-zinc-400">
              <p className="leading-relaxed">{providerMeta.steps}</p>
              <a
                href={providerMeta.keysUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-cyan-300 hover:underline"
              >
                {providerMeta.openKeysLabel}
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            </div>
            <Input
              id={`${fieldId}-key`}
              aria-describedby={`${fieldId}-key-help`}
              key={`copilot-api-key-${activeSettings.provider}`}
              name={`copilot-api-key-${activeSettings.provider}`}
              type="password"
              autoComplete="off"
              size="sm"
              mono
              placeholder={providerMeta.keyPlaceholder}
              value={activeSettings.apiKey}
              onChange={(e) => handleFieldChange({ apiKey: e.target.value })}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t.v3.copilot.modelLabel} htmlFor={`${fieldId}-model`} compact>
              <Input
                id={`${fieldId}-model`}
                key={`copilot-model-${activeSettings.provider}`}
                type="text"
                size="sm"
                mono
                value={activeSettings.model}
                onChange={(e) => handleFieldChange({ model: e.target.value })}
                placeholder={providerMeta.modelPlaceholder}
              />
            </FormField>
            {activeSettings.provider === 'openai-compatible' && (
              <FormField label={t.v3.copilot.baseUrlLabel} htmlFor={`${fieldId}-url`} compact>
                <Input
                  id={`${fieldId}-url`}
                  type="url"
                  size="sm"
                  mono
                  value={activeSettings.baseUrl ?? ''}
                  onChange={(e) => handleFieldChange({ baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                />
              </FormField>
            )}
          </div>
        </div>
      )}

      {!controlled && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
          <p className={`text-[11px] ${isDirty ? 'text-amber-300' : 'text-zinc-500'}`}>
            {isDirty ? t.settings.unsavedKeysHint : t.settings.keysUpToDateHint}
          </p>
          <div className="flex items-center gap-2">
            {isDirty && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDiscard}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                {t.settings.discardKeyChangesButton}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              disabled={!isDirty}
              onClick={handleConfirmSave}
              leftIcon={<Check className="h-3.5 w-3.5" />}
            >
              {t.settings.confirmSaveKeysButton}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
});
