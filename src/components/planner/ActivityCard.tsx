import { ArrowRight, BookOpen, Clock, Pencil, Trash2 } from 'lucide-react';
import {
  PRODUCTION_STATUSES,
  SOCIAL_PLATFORMS,
  STORY_ARC_COLOR_STYLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryArc, VaultItem } from '../../types/models';
import { formatDuration, getActivityDurationSec } from '../../utils/format';
import { Badge, Button, IconButton, Input } from '../ui';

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
        <Badge
          variant="cyan"
          size="sm"
          mono
          icon={<Clock className="h-3 w-3" />}
          className="px-2 py-1 text-xs font-semibold"
        >
          {activity.timeSlot}
        </Badge>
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
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenStudio(activity.id)}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              {t.planner.openStudio}
            </Button>
            <IconButton
              aria-label={t.planner.editActivity}
              title={t.planner.editActivity}
              variant="outline"
              size="sm"
              onClick={() => onEdit(activity)}
              icon={<Pencil className="h-3.5 w-3.5" />}
              className="bg-zinc-950/80 text-zinc-400"
            />
            <IconButton
              aria-label={t.planner.deleteActivity}
              title={t.planner.deleteActivity}
              variant="outline"
              size="sm"
              onClick={() => onDelete(activity)}
              icon={<Trash2 className="h-3.5 w-3.5" />}
              className="bg-zinc-950/80 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
            />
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
                        : 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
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
              <Badge key={item.id} size="sm" className="bg-zinc-950 text-zinc-300">
                <span className="text-[10px] text-zinc-500">
                  {t.vault.typeShortLabels[item.type]}:
                </span>
                <span>{item.name}</span>
              </Badge>
            ))
          )}
        </div>

        <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-2.5">
          <label className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
            <BookOpen className="h-3 w-3" />
            {t.planner.continuityNoteLabel}
          </label>
          <Input
            type="text"
            size="xs"
            value={activity.continuityNote}
            onChange={(e) => onUpdateContinuityNote(activity.id, e.target.value)}
            placeholder={t.planner.continuityNotePlaceholder}
            className="h-auto border-0 bg-transparent px-0 text-xs text-zinc-200"
          />
        </div>
      </div>
    </article>
  );
}
