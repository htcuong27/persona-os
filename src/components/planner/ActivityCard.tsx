import { ArrowRight, BookOpen, Clock, Pencil, Trash2 } from 'lucide-react';
import {
  PRODUCTION_STATUSES,
  SOCIAL_PLATFORMS,
  STORY_ARC_COLOR_STYLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryArc, VaultItem } from '../../types/models';
import { formatDuration, getActivityDurationSec } from '../../utils/format';

interface ActivityCardProps {
  activity: Activity;
  vaultMap: Map<string, VaultItem>;
  storyArc?: StoryArc;
  onOpenStudio: (activityId: string) => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onChangeStatus: (activityId: string, status: ProductionStatus) => void;
  onUpdateContinuityNote: (activityId: string, note: string) => void;
}

export function ActivityCard({
  activity,
  vaultMap,
  storyArc,
  onOpenStudio,
  onEdit,
  onDelete,
  onChangeStatus,
  onUpdateContinuityNote,
}: ActivityCardProps) {
  const { t } = useTranslation();

  const totalDuration = formatDuration(getActivityDurationSec(activity));
  const publishedCount = SOCIAL_PLATFORMS.filter(
    (p) => activity.publishing[p].status === 'published',
  ).length;
  const attachedItems = activity.attachedVaultItemIds
    .map((id) => vaultMap.get(id))
    .filter((item): item is VaultItem => Boolean(item));
  const arcStyle = storyArc ? STORY_ARC_COLOR_STYLES[storyArc.color] : null;

  return (
    <article
      className={`flex flex-col gap-4 rounded-lg border border-zinc-800/90 bg-zinc-900/65 p-4 transition-colors hover:border-zinc-700/90 md:flex-row ${
        arcStyle ? `border-l-4 ${arcStyle.border}` : ''
      }`}
    >
      <div className="flex shrink-0 items-center gap-2 md:w-20 md:flex-col md:items-start md:border-r md:border-zinc-800/80 md:pr-4">
        <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-2 py-1 font-mono-code text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          <Clock className="h-3 w-3" />
          {activity.timeSlot}
        </span>
        <span className="font-mono-code text-[10px] text-zinc-500">{activity.aspectRatio}</span>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-zinc-100">{activity.title}</h3>
              {storyArc && arcStyle && (
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                >
                  {storyArc.title}
                </span>
              )}
            </div>
            {activity.summary && (
              <p className="mt-0.5 text-xs text-zinc-400">{activity.summary}</p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-500">
              <span>{t.planner.shotSummary(activity.shots.length, totalDuration)}</span>
              <span>·</span>
              <span className={publishedCount === 4 ? 'text-emerald-400' : 'text-zinc-400'}>
                {t.planner.channelSummary(publishedCount, SOCIAL_PLATFORMS.length)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenStudio(activity.id)}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
            >
              {t.planner.openStudio}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(activity)}
              title={t.planner.editActivity}
              className="rounded-md border border-zinc-800 bg-zinc-950/80 p-1.5 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(activity)}
              title={t.planner.deleteActivity}
              className="rounded-md border border-zinc-800 bg-zinc-950/80 p-1.5 text-zinc-400 transition-colors hover:border-red-500/40 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
            {t.planner.productionStatusLabel}
          </span>
          <div className="flex flex-wrap gap-1">
            {PRODUCTION_STATUSES.map((status) => {
              const active = activity.productionStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onChangeStatus(activity.id, status)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? status === 'ready'
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                  }`}
                >
                  {t.planner.productionStatuses[status]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-medium text-zinc-500">
            {t.planner.attachedVaultLabel}:
          </span>
          {attachedItems.length === 0 ? (
            <span className="text-[11px] text-zinc-600">{t.planner.noAttachedVault}</span>
          ) : (
            attachedItems.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 rounded bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300 ring-1 ring-zinc-800"
              >
                <span className="text-[10px] text-zinc-500">
                  {t.vault.typeShortLabels[item.type]}:
                </span>
                <span>{item.name}</span>
              </span>
            ))
          )}
        </div>

        <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-2.5">
          <label className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
            <BookOpen className="h-3 w-3" />
            {t.planner.continuityNoteLabel}
          </label>
          <input
            type="text"
            value={activity.continuityNote}
            onChange={(e) => onUpdateContinuityNote(activity.id, e.target.value)}
            placeholder={t.planner.continuityNotePlaceholder}
            className="w-full bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none"
          />
        </div>
      </div>
    </article>
  );
}
