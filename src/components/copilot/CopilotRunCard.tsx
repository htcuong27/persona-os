import { memo } from 'react';
import { BookOpen, CheckCircle2, Clapperboard, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { CopilotActivitySuggestion, CopilotRunRecord } from '../../types/models';

interface CopilotRunCardProps {
  run: CopilotRunRecord;
  appliedIds: Record<string, string>;
  onApply: (suggestion: CopilotActivitySuggestion) => void;
  onOpenStudio: (activityId: string) => void;
  onDelete: (run: CopilotRunRecord) => void;
}

export const CopilotRunCard = memo(function CopilotRunCard({
  run,
  appliedIds,
  onApply,
  onOpenStudio,
  onDelete,
}: CopilotRunCardProps) {
  const { t } = useTranslation();

  return (
    <article className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/45 p-5">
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
          onClick={() => onDelete(run)}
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
                  <h3 className="mt-0.5 text-sm font-semibold text-zinc-100">{sug.title}</h3>
                  {sug.summary && <p className="mt-0.5 text-xs text-zinc-400">{sug.summary}</p>}
                </div>

                <div className="flex items-center gap-2">
                  {createdActivityId ? (
                    <button
                      type="button"
                      onClick={() => onOpenStudio(createdActivityId)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <Clapperboard className="h-3.5 w-3.5" />
                      {t.planner.openStudio}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onApply(sug)}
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
                      {shot.action && <p className="mt-1 text-zinc-400">{shot.action}</p>}
                      {shot.audioDialogue && (
                        <p className="mt-1 text-indigo-300/90">“{shot.audioDialogue}”</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(sug.hook || sug.caption) && (
                <div className="rounded border border-zinc-800/70 bg-zinc-900/40 p-2.5 text-[11px] text-zinc-400">
                  {sug.hook && (
                    <p>
                      <span className="font-semibold text-zinc-300">Hook:</span> {sug.hook}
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
  );
});
