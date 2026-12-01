import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarPlus, Film, Loader2, Settings2, Share2, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type {
  CopilotActivitySuggestion,
  CopilotRunRecord,
  CopilotSettings,
  CopilotSuggestionKind,
} from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CopilotRunCard } from './CopilotRunCard';
import { CopilotSettingsPanel } from './CopilotSettingsPanel';

interface CopilotViewProps {
  compact?: boolean;
  defaultKind?: CopilotSuggestionKind;
  onClose?: () => void;
}

const SUGGESTION_KINDS: Array<{
  kind: CopilotSuggestionKind;
  icon: typeof CalendarPlus;
}> = [
  { kind: 'daily-plan', icon: CalendarPlus },
  { kind: 'episode-script', icon: Film },
  { kind: 'content-pack', icon: Share2 },
];

export function CopilotView({
  compact = false,
  defaultKind = 'episode-script',
  onClose,
}: CopilotViewProps) {
  const persona = usePersonaStore(selectActivePersona);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const activities = usePersonaStore((s) => s.activities);
  const copilotSettings = usePersonaStore((s) => s.copilotSettings);
  const copilotRuns = usePersonaStore((s) => s.copilotRuns);
  const isGenerating = usePersonaStore((s) => s.isCopilotGenerating);
  const updateCopilotSettings = usePersonaStore((s) => s.updateCopilotSettings);
  const runCopilot = usePersonaStore((s) => s.runCopilot);
  const applyCopilotSuggestion = usePersonaStore((s) => s.applyCopilotSuggestion);
  const deleteCopilotRun = usePersonaStore((s) => s.deleteCopilotRun);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const { t } = useTranslation();

  const [kind, setKind] = useState<CopilotSuggestionKind>(defaultKind);
  const [promptInput, setPromptInput] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Record<string, string>>({});
  const [deletingRun, setDeletingRun] = useState<CopilotRunRecord | null>(null);

  useEffect(() => {
    setKind(defaultKind);
  }, [defaultKind]);

  const memoryCount = useMemo(() => {
    const actNotes = activities.filter((a) => a.continuityNote.trim().length > 0).length;
    return continuityEntries.length + actNotes;
  }, [activities, continuityEntries]);

  const activeArcCount = useMemo(
    () => storyArcs.filter((a) => a.status === 'active').length,
    [storyArcs],
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<CopilotSettings>) => {
      void updateCopilotSettings(patch);
    },
    [updateCopilotSettings],
  );

  const handleGenerate = async () => {
    await runCopilot(kind, promptInput);
  };

  const handleApply = useCallback(
    (suggestion: CopilotActivitySuggestion) => {
      void applyCopilotSuggestion(suggestion).then((created) => {
        if (created) {
          setAppliedIds((prev) => ({ ...prev, [suggestion.id]: created.id }));
        }
      });
    },
    [applyCopilotSuggestion],
  );

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 ${
          compact ? 'px-4 py-3' : 'px-6 py-4'
        }`}
      >
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            {t.v3.copilot.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.v3.copilot.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              settingsOpen
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>{t.v3.copilot.providers[copilotSettings.provider]}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div
        className={`flex flex-wrap items-center gap-2 border-b border-zinc-800/60 bg-zinc-900/25 py-2 text-[11px] text-zinc-400 ${
          compact ? 'px-4' : 'px-6'
        }`}
      >
        <span className="font-medium text-zinc-500">{t.v3.copilot.contextLoaded}:</span>
        <span className="rounded bg-zinc-900 px-2 py-0.5 ring-1 ring-zinc-800">
          DNA: {persona?.name}
        </span>
        <span className="rounded bg-zinc-900 px-2 py-0.5 ring-1 ring-zinc-800">
          {t.v3.copilot.contextArcs(activeArcCount)}
        </span>
        <span className="rounded bg-zinc-900 px-2 py-0.5 ring-1 ring-zinc-800">
          {t.v3.copilot.contextMemories(memoryCount)}
        </span>
        <span className="rounded bg-zinc-900 px-2 py-0.5 ring-1 ring-zinc-800">
          {t.v3.copilot.contextVault(vaultItems.length)}
        </span>
      </div>

      <div className={`min-h-0 flex-1 overflow-y-auto ${compact ? 'p-4' : 'p-6'}`}>
        <div className="mx-auto max-w-5xl space-y-6">
          {settingsOpen && (
            <CopilotSettingsPanel settings={copilotSettings} onUpdate={handleUpdateSettings} />
          )}

          <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {SUGGESTION_KINDS.map(({ kind: k, icon: Icon }) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                    kind === k
                      ? 'border-cyan-500/60 bg-cyan-500/12 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      kind === k ? 'text-cyan-400' : 'text-zinc-500'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold">{t.v3.copilot.kinds[k]}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-500">{t.v3.copilot.kindDescs[k]}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <textarea
                rows={3}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={t.v3.copilot.promptPlaceholder}
                className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-zinc-500">{t.v3.copilot.memoryAutoInjectHint}</span>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void handleGenerate()}
                  className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {isGenerating ? t.v3.copilot.generating : t.v3.copilot.generateButton}
                </button>
              </div>
            </div>
          </section>

          {copilotRuns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-zinc-700" />
              <p className="mt-3 text-sm font-medium text-zinc-300">{t.v3.copilot.emptyTitle}</p>
              <p className="mt-1 text-xs text-zinc-500">{t.v3.copilot.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-5">
              {copilotRuns.map((run) => (
                <CopilotRunCard
                  key={run.id}
                  run={run}
                  appliedIds={appliedIds}
                  onApply={handleApply}
                  onOpenStudio={(actId) => {
                    openActivityInStudio(actId);
                    onClose?.();
                  }}
                  onDelete={setDeletingRun}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingRun)}
        title={t.v3.copilot.deleteRunTitle}
        description={t.v3.copilot.deleteRunDesc}
        confirmLabel={t.common.delete}
        onCancel={() => setDeletingRun(null)}
        onConfirm={() => {
          if (deletingRun) {
            void deleteCopilotRun(deletingRun.id);
          }
          setDeletingRun(null);
        }}
      />
    </main>
  );
}
