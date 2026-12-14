import { useMemo } from 'react';
import { Bot, ShieldCheck, Sliders, TrendingUp } from 'lucide-react';
import { SOCIAL_PLATFORMS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  ApprovalGateKind,
  AutomationAutonomyMode,
  PersonaAutomationConfig,
  RenderProviderKind,
} from '../../types/models';
import { computePerformanceFeedback } from '../../utils/automation/feedbackAnalyzer';
import { FormField, Input, Select, type SelectOption } from '../ui';
import { AutopilotSchedule } from './AutopilotSchedule';
import { RuntimeDiagnosticsPanel } from './RuntimeDiagnosticsPanel';

const MODES: AutomationAutonomyMode[] = ['assist', 'semi-auto', 'full-autopilot'];

const PROVIDERS: RenderProviderKind[] = [
  'mock-render',
  'local-folder-watch',
  'gemini-media',
  'fal-ai',
  'replicate',
  'openai-media',
  'custom-webhook',
];

const GATES: ApprovalGateKind[] = ['script-before-render', 'take-before-publish'];

interface AutopilotControlPanelProps {
  config: PersonaAutomationConfig;
  onUpdate: (patch: Partial<PersonaAutomationConfig>) => void;
}

export function AutopilotControlPanel({ config, onUpdate }: AutopilotControlPanelProps) {
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const { t } = useTranslation();

  const feedback = useMemo(
    () => computePerformanceFeedback(activities, storyArcs, vaultItems),
    [activities, storyArcs, vaultItems],
  );

  const providerOptions = useMemo<SelectOption<RenderProviderKind>[]>(
    () =>
      PROVIDERS.map((p) => ({
        value: p,
        label: t.automation.providers[p],
      })),
    [t.automation.providers],
  );

  const toggleGate = (gate: ApprovalGateKind) => {
    const exists = config.approvalGates.includes(gate);
    const next = exists
      ? config.approvalGates.filter((g) => g !== gate)
      : [...config.approvalGates, gate];
    onUpdate({ approvalGates: next });
  };

  const switches: Array<{ key: keyof PersonaAutomationConfig; label: string }> = [
    { key: 'autoApplyRoutines', label: t.automation.control.autoApplyRoutines },
    { key: 'autoScriptEmptyActivities', label: t.automation.control.autoScriptEmpty },
    { key: 'autoRenderKeyframes', label: t.automation.control.autoRenderKeyframes },
    { key: 'autoRenderVideos', label: t.automation.control.autoRenderVideos },
    { key: 'autoMarkFirstTakeFinal', label: t.automation.control.autoMarkFirstTakeFinal },
    { key: 'autoWatchLocalFolder', label: t.automation.control.autoWatchLocalFolder },
    { key: 'autoDistillMemory', label: t.automation.control.autoDistillMemory },
    { key: 'autoAdaptChannels', label: t.automation.control.autoAdaptChannels },
    { key: 'autoDispatchWebhooks', label: t.automation.control.autoDispatchWebhooks },
    { key: 'usePerformanceFeedback', label: t.automation.control.usePerformanceFeedback },
  ];

  return (
    <div className="space-y-6">
      <AutopilotSchedule enabled={config.enabled} />
      <RuntimeDiagnosticsPanel config={config} />

      {/* Autonomy Mode */}
      <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
        <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
          <Bot className="h-4 w-4 text-cyan-400" />
          {t.automation.control.autonomyHeading}
        </h2>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {MODES.map((mode) => {
            const active = config.autonomyMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdate({ autonomyMode: mode })}
                className={`rounded-lg border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <p className="text-xs font-semibold">{t.automation.modes[mode].label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  {t.automation.modes[mode].desc}
                </p>
              </button>
            );
          })}
        </div>

      </section>

      <details className="space-y-4">
        <summary className="cursor-pointer text-sm font-medium text-cyan-300">{t.v3.copilot.options}</summary>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              <Sliders className="h-4 w-4 text-cyan-400" />
              {t.automation.control.togglesHeading}
            </h2>
            <div className="space-y-2">
              {switches.map(({ key, label }) => {
                const checked = Boolean(config[key]);
                return (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-700"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => onUpdate({ [key]: e.target.checked })}
                      className="h-4 w-4 accent-cyan-500"
                    />
                  </label>
                );
              })}
            </div>
          </section>

          <div className="space-y-5">
            {config.autonomyMode === 'semi-auto' && (
              <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  {t.automation.control.approvalGatesHeading}
                </h2>
                <div className="space-y-2">
                  {GATES.map((gate) => {
                    const checked = config.approvalGates.includes(gate);
                    return (
                      <label
                        key={gate}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-800/70 bg-zinc-950/60 px-3 py-2.5 text-xs text-zinc-300 hover:border-zinc-700"
                      >
                        <span>{t.automation.gates[gate]}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGate(gate)}
                          className="h-4 w-4 accent-amber-500"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="space-y-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <h2 className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <TrendingUp className="h-4 w-4" />
                {t.automation.control.feedbackLoopHeading}
              </h2>
              <p className="text-xs leading-relaxed text-zinc-300">
                {feedback.totalTrackedPosts > 0
                  ? feedback.promptDirective
                  : t.automation.control.feedbackNoData}
              </p>
            </section>
          </div>
        </div>
        <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-200">{t.automation.control.advanced}</h2>
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label={t.automation.control.lookaheadLabel} compact>
              <Input
                type="number"
                size="sm"
                min={1}
                max={14}
                value={config.lookaheadDays}
                onChange={(e) =>
                  onUpdate({ lookaheadDays: Math.max(1, Math.min(14, Number(e.target.value) || 7)) })
                }
              />
            </FormField>

            <FormField label={t.automation.control.dailyQuotaLabel} compact>
              <Input
                type="number"
                size="sm"
                min={1}
                max={500}
                value={config.maxDailyGenerations}
                onChange={(e) =>
                  onUpdate({
                    maxDailyGenerations: Math.max(1, Math.min(500, Number(e.target.value) || 20)),
                  })
                }
              />
            </FormField>

            <FormField label={t.automation.control.imageProviderLabel} compact>
              <Select
                size="sm"
                value={config.imageRenderProvider}
                onChange={(imageRenderProvider) => onUpdate({ imageRenderProvider })}
                options={providerOptions}
                aria-label={t.automation.control.imageProviderLabel}
              />
            </FormField>

            <FormField label={t.automation.control.videoProviderLabel} compact>
              <Select
                size="sm"
                value={config.videoRenderProvider}
                onChange={(videoRenderProvider) => onUpdate({ videoRenderProvider })}
                options={providerOptions}
                aria-label={t.automation.control.videoProviderLabel}
              />
            </FormField>
          </div>
          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              {t.automation.control.publishTimesHeading}
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              {SOCIAL_PLATFORMS.map((platform) => (
                <label
                  key={platform}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs"
                >
                  <span className="text-zinc-300">{t.publishing.platforms[platform]}</span>
                  <Input
                    type="time"
                    size="xs"
                    mono
                    value={config.preferredPublishTimes[platform]}
                    onChange={(e) =>
                      onUpdate({
                        preferredPublishTimes: {
                          ...config.preferredPublishTimes,
                          [platform]: e.target.value,
                        },
                      })
                    }
                    className="min-w-0 max-w-32 border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px]"
                  />
                </label>
              ))}
            </div>
          </section>
        </section>
      </details>
    </div>
  );
}
