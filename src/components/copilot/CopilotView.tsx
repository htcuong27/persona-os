import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarPlus, Film, Settings2, Share2, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type {
  CopilotActivitySuggestion,
  CopilotRunRecord,
  CopilotSettings,
  CopilotSuggestionKind,
} from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Badge, Button, EmptyState, IconButton, Textarea } from '../ui';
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
  const setActiveTab = usePersonaStore(s => s.setActiveTab);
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
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const local = copilotSettings.provider.endsWith('-local');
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
      void updateCopilotSettings(patch).then(() => {
        addToast(t.settings.aiKeysSavedToast, 'success');
      });
    },
    [updateCopilotSettings, addToast, t.settings.aiKeysSavedToast],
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
          <Button
            variant={settingsOpen ? 'accent-subtle' : 'outline'}
            size="sm"
            onClick={() => setSettingsOpen((prev) => !prev)}
            leftIcon={<Settings2 className="h-3.5 w-3.5" />}
          >
            {t.v3.copilot.providers[copilotSettings.provider]}
          </Button>

          {onClose && (
            <IconButton
              aria-label={t.common.close}
              variant="ghost"
              size="sm"
              onClick={onClose}
              icon={<X className="h-4 w-4" />}
            />
          )}
        </div>
      </div>

      <div
        className={`flex flex-wrap items-center gap-2 border-b border-zinc-800/60 bg-zinc-900/25 py-2 text-[11px] text-zinc-400 ${
          compact ? 'px-4' : 'px-6'
        }`}
      >
        <span className="font-medium text-zinc-500">{t.v3.copilot.contextLoaded}:</span>
        <Badge size="sm" className="bg-zinc-900 text-zinc-300">
          DNA: {persona?.name}
        </Badge>
        <Badge size="sm" className="bg-zinc-900 text-zinc-300">
          {t.v3.copilot.contextArcs(activeArcCount)}
        </Badge>
        <Badge size="sm" className="bg-zinc-900 text-zinc-300">
          {t.v3.copilot.contextMemories(memoryCount)}
        </Badge>
        <Badge size="sm" className="bg-zinc-900 text-zinc-300">
          {t.v3.copilot.contextVault(vaultItems.length)}
        </Badge>
      </div>

      <div className={`min-h-0 flex-1 overflow-y-auto ${compact ? 'p-4' : 'p-6'}`}>
        <div className="mx-auto max-w-5xl space-y-6">
          {settingsOpen && (
            <CopilotSettingsPanel settings={copilotSettings} onUpdate={handleUpdateSettings} />
          )}

          {local ? (
            <section className="space-y-3">
              <h2 className="text-sm text-zinc-300">{t.v3.copilot.destinations}</h2>
              <div className="flex flex-wrap gap-2">
                {(['vault', 'planner', 'studio', 'publishing'] as const).map(tab => (
                  <Button key={tab} variant="outline" onClick={() => {
                    onClose?.();
                    void setActiveTab(tab);
                  }}>{t.nav[tab].label}</Button>
                ))}
              </div>
            </section>
          ) : <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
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
              <Textarea
                rows={3}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={t.v3.copilot.promptPlaceholder}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-zinc-500">{t.v3.copilot.memoryAutoInjectHint}</span>
                <Button
                  variant="primary"
                  size="md"
                  loading={isGenerating}
                  onClick={() => void handleGenerate()}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                >
                  {isGenerating ? t.v3.copilot.generating : t.v3.copilot.generateButton}
                </Button>
              </div>
            </div>
          </section>}

          {copilotRuns.length === 0 ? !local && (
            <EmptyState
              className="rounded-xl bg-transparent py-14"
              icon={<Sparkles className="h-7 w-7 text-zinc-700" />}
              title={<span className="text-sm">{t.v3.copilot.emptyTitle}</span>}
              description={t.v3.copilot.emptyDesc}
            />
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
