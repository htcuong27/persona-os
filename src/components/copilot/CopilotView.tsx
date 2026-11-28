import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clapperboard,
  Film,
  Loader2,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { COPILOT_PROVIDERS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type {
  CopilotActivitySuggestion,
  CopilotRunRecord,
  CopilotSuggestionKind,
} from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';

const SUGGESTION_KINDS: Array<{
  kind: CopilotSuggestionKind;
  icon: typeof CalendarPlus;
}> = [
  { kind: 'daily-plan', icon: CalendarPlus },
  { kind: 'episode-script', icon: Film },
  { kind: 'content-pack', icon: Share2 },
];

export function CopilotView() {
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

  const [kind, setKind] = useState<CopilotSuggestionKind>('episode-script');
  const [promptInput, setPromptInput] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Record<string, string>>({});
  const [deletingRun, setDeletingRun] = useState<CopilotRunRecord | null>(null);

  const memoryCount = useMemo(() => {
    const actNotes = activities.filter((a) => a.continuityNote.trim().length > 0).length;
    return continuityEntries.length + actNotes;
  }, [activities, continuityEntries]);

  const activeArcCount = useMemo(
    () => storyArcs.filter((a) => a.status === 'active').length,
    [storyArcs],
  );

  const handleGenerate = async () => {
    await runCopilot(kind, promptInput);
  };

  const handleApply = async (suggestion: CopilotActivitySuggestion) => {
    const created = await applyCopilotSuggestion(suggestion);
    if (created) {
      setAppliedIds((prev) => ({ ...prev, [suggestion.id]: created.id }));
    }
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            {t.v3.copilot.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.v3.copilot.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
            settingsOpen
              ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
              : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>{t.v3.copilot.providers[copilotSettings.provider]}</span>
        </button>
      </div>

      {/* Memory Context Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800/60 bg-zinc-900/25 px-6 py-2 text-[11px] text-zinc-400">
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

      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Provider Settings Panel */}
          {settingsOpen && (
            <section className="space-y-4 rounded-xl border border-indigo-500/30 bg-zinc-900/70 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-zinc-100">
                  {t.v3.copilot.settingsTitle}
                </h2>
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
                            : copilotSettings.model;
                      void updateCopilotSettings({ provider: prov, model: defaultModel });
                    }}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      copilotSettings.provider === prov
                        ? 'border-indigo-500 bg-indigo-500/12 text-zinc-100'
                        : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <p className="text-xs font-semibold">{t.v3.copilot.providers[prov]}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-500">
                      {t.v3.copilot.providerDescs[prov]}
                    </p>
                  </button>
                ))}
              </div>

              {copilotSettings.provider !== 'offline-heuristic' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                      {t.v3.copilot.apiKeyLabel}
                    </label>
                    <input
                      type="password"
                      value={copilotSettings.apiKey}
                      onChange={(e) => void updateCopilotSettings({ apiKey: e.target.value })}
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
                      value={copilotSettings.model}
                      onChange={(e) => void updateCopilotSettings({ model: e.target.value })}
                      placeholder="gemini-2.5-flash"
                      className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  {copilotSettings.provider === 'openai-compatible' && (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                        {t.v3.copilot.baseUrlLabel}
                      </label>
                      <input
                        type="url"
                        value={copilotSettings.baseUrl ?? ''}
                        onChange={(e) => void updateCopilotSettings({ baseUrl: e.target.value })}
                        placeholder="https://api.openai.com/v1"
                        className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Prompt Composer */}
          <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {SUGGESTION_KINDS.map(({ kind: k, icon: Icon }) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                    kind === k
                      ? 'border-indigo-500/60 bg-indigo-500/12 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      kind === k ? 'text-indigo-400' : 'text-zinc-500'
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
                className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-zinc-500">{t.v3.copilot.memoryAutoInjectHint}</span>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void handleGenerate()}
                  className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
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

          {/* Copilot Runs History */}
          {copilotRuns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-zinc-700" />
              <p className="mt-3 text-sm font-medium text-zinc-300">{t.v3.copilot.emptyTitle}</p>
              <p className="mt-1 text-xs text-zinc-500">{t.v3.copilot.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-5">
              {copilotRuns.map((run) => (
                <article
                  key={run.id}
                  className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/45 p-5"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-zinc-800/70 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                          {t.v3.copilot.kinds[run.kind]}
                        </span>
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                          {t.v3.copilot.providers[run.provider]}
                        </span>
                        <span className="font-mono-code text-[10px] text-zinc-500">
                          {new Date(run.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-300">{run.summary}</p>
                      {run.promptInput && (
                        <p className="mt-1 text-[11px] text-zinc-500">“{run.promptInput}”</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeletingRun(run)}
                      className="rounded p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {run.suggestions.map((sug) => {
                      const createdActivityId = appliedIds[sug.id];
                      return (
                        <div
                          key={sug.id}
                          className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/80 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <span className="font-mono-code text-[11px] text-indigo-300">
                                {sug.date} · {sug.timeSlot}
                              </span>
                              <h3 className="mt-0.5 text-sm font-semibold text-zinc-100">
                                {sug.title}
                              </h3>
                              {sug.summary && (
                                <p className="mt-0.5 text-xs text-zinc-400">{sug.summary}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {createdActivityId ? (
                                <button
                                  type="button"
                                  onClick={() => openActivityInStudio(createdActivityId)}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                                >
                                  <Clapperboard className="h-3.5 w-3.5" />
                                  {t.planner.openStudio}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleApply(sug)}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {t.v3.copilot.applyButton}
                                </button>
                              )}
                            </div>
                          </div>

                          {sug.continuityNote && (
                            <div className="flex items-start gap-1.5 rounded bg-amber-500/8 px-2.5 py-1.5 text-[11px] text-amber-300/90 ring-1 ring-amber-500/20">
                              <BookOpen className="mt-0.5 h-3 w-3 shrink-0" />
                              <span>{sug.continuityNote}</span>
                            </div>
                          )}

                          {sug.shots.length > 0 && (
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                              {sug.shots.map((shot, sIdx) => (
                                <div
                                  key={`${sug.id}-shot-${sIdx}`}
                                  className="rounded border border-zinc-800/80 bg-zinc-900/60 p-2.5 text-[11px]"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-zinc-200">
                                      #{sIdx + 1} [{t.studio.shotRoles[shot.role]}] {shot.title}
                                    </span>
                                    <span className="font-mono-code text-[10px] text-zinc-500">
                                      {shot.durationSec}s
                                    </span>
                                  </div>
                                  {shot.action && (
                                    <p className="mt-1 text-zinc-400">{shot.action}</p>
                                  )}
                                  {shot.audioDialogue && (
                                    <p className="mt-1 text-indigo-300/90">
                                      “{shot.audioDialogue}”
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {(sug.hook || sug.caption) && (
                            <div className="rounded border border-zinc-800/70 bg-zinc-900/40 p-2.5 text-[11px] text-zinc-400">
                              {sug.hook && (
                                <p>
                                  <span className="font-semibold text-zinc-300">Hook:</span>{' '}
                                  {sug.hook}
                                </p>
                              )}
                              {sug.caption && <p className="mt-1">{sug.caption}</p>}
                              {sug.hashtags && (
                                <p className="mt-1 font-mono-code text-[10px] text-indigo-400">
                                  {sug.hashtags}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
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
