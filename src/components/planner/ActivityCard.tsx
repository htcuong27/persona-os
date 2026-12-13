import { ArrowRight, BookOpen, Clock, Pencil, Trash2 } from 'lucide-react';
import {
  PRODUCTION_STATUSES,
  SOCIAL_PLATFORMS,
  STORY_ARC_COLOR_STYLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ProductionStatus, StoryArc, VaultItem } from '../../types/models';
import { formatDuration, getActivityDurationSec } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { resolveShotPreview } from '../storyboard/shotDisplay';
import { Badge, Button, IconButton, Input, Select } from '../ui';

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
  const preview = activity.shots[0] && resolveShotPreview(activity.shots[0]);
  const coverId = preview?.previewMediaId ?? attachedItems.find((item) => item.referenceImageId)?.referenceImageId;
  const arcStyle = storyArc ? STORY_ARC_COLOR_STYLES[storyArc.color] : null;

  return (
    <article id={'activity-' + activity.id} className="flex gap-3 rounded-xl border border-zinc-800 bg-zinc-900/65 p-3 sm:gap-5 sm:p-4">
      <div className="flex w-16 shrink-0 flex-col items-center gap-2 sm:w-28">
        {(coverId || preview?.remotePreviewUrl) && (
          <div className="aspect-[4/5] w-full overflow-hidden rounded-lg">
            {coverId ? (
              <MediaImage mediaId={coverId} alt="" className="size-full object-cover" />
            ) : (
              <img
                src={preview?.remotePreviewUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            )}
          </div>
        )}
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
              <h3 className="break-words text-base font-semibold text-zinc-100">{activity.title}</h3>
              {storyArc && arcStyle && (
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                >
                  {storyArc.title}
                </span>
              )}
            </div>
            {activity.summary && (
              <p className="mt-0.5 break-words text-xs text-zinc-400">{activity.summary}</p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono-code text-[11px] text-zinc-400">
              <span>{t.planner.shotSummary(activity.shots.length, totalDuration)}</span>
              <span>·</span>
              <span className={publishedCount === 4 ? 'text-emerald-400' : 'text-zinc-400'}>
                {t.planner.channelSummary(publishedCount, SOCIAL_PLATFORMS.length)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="accent-subtle"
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

        <div className="flex flex-wrap items-center gap-3">
          <Select
            size="sm"
            fullWidth={false}
            aria-label={t.planner.productionStatusLabel}
            options={PRODUCTION_STATUSES.map((value) => ({ value, label: t.planner.productionStatuses[value] }))}
            value={activity.productionStatus}
            onChange={(status) => onChangeStatus(activity.id, status)}
          />
          <details className="min-w-0 text-xs text-zinc-400">
            <summary className="py-1 hover:text-zinc-100">
              {t.planner.attachedVaultLabel} ({attachedItems.length})
            </summary>
            <div className="flex flex-wrap gap-1 py-2">
              {attachedItems.length === 0 && t.planner.noAttachedVault}
              {attachedItems.map((item) => (
                <Badge key={item.id} size="sm" className="max-w-full bg-zinc-950 text-zinc-300">
                  <span className="text-[10px] text-zinc-400">
                    {t.vault.typeShortLabels[item.type]}:
                  </span>
                  <span className="whitespace-normal break-words">{item.name}</span>
                </Badge>
              ))}
            </div>
          </details>
        </div>

        <details className="border-t border-zinc-800 pt-2 text-xs text-zinc-400">
          <summary className="flex list-none items-center gap-2 py-1 hover:text-zinc-100">
            <BookOpen className="size-3 shrink-0" />
            <span className="truncate">{activity.continuityNote || t.planner.continuityNoteLabel}</span>
            <Pencil className="size-3 shrink-0" />
          </summary>
          <Input
            aria-label={t.planner.continuityNoteLabel}
            type="text"
            size="xs"
            value={activity.continuityNote}
            onChange={(e) => onUpdateContinuityNote(activity.id, e.target.value)}
            placeholder={t.planner.continuityNotePlaceholder}
            className="mt-2 text-xs text-zinc-200"
          />
        </details>
      </div>
    </article>
  );
}
