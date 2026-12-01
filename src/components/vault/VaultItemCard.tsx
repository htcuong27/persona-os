import { Expand, Pencil, Star, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { VaultItem } from '../../types/models';
import { MediaImage } from '../common/MediaImage';

interface VaultItemCardProps {
  item: VaultItem;
  isDefaultSheet: boolean;
  compact?: boolean;
  onZoom?: (item: VaultItem) => void;
  onEdit: (item: VaultItem) => void;
  onDelete: (item: VaultItem) => void;
  onToggleDefaultSheet: (itemId: string) => void;
}

const TYPE_BADGE_STYLES: Record<VaultItem['type'], string> = {
  'character-sheet': 'bg-cyan-500/15 text-cyan-300 ring-cyan-500/30',
  wardrobe: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  location: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  prop: 'bg-pink-500/15 text-pink-300 ring-pink-500/30',
  'supporting-cast': 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
};

export function VaultItemCard({
  item,
  isDefaultSheet,
  compact = false,
  onZoom,
  onEdit,
  onDelete,
  onToggleDefaultSheet,
}: VaultItemCardProps) {
  const { t } = useTranslation();
  const canZoom = Boolean(item.referenceImageId && onZoom);

  if (compact) {
    return (
      <article className="group relative overflow-hidden rounded-lg border border-zinc-800/90 bg-zinc-950 transition-colors hover:border-cyan-500/50">
        <div
          role={canZoom ? 'button' : undefined}
          tabIndex={canZoom ? 0 : undefined}
          onClick={() => canZoom && onZoom?.(item)}
          onKeyDown={(e) => {
            if (canZoom && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onZoom?.(item);
            }
          }}
          title={canZoom ? t.vault.zoomImageHint : undefined}
          className={`relative aspect-square w-full overflow-hidden bg-zinc-950 ${
            canZoom ? 'cursor-zoom-in' : ''
          }`}
        >
          <MediaImage
            mediaId={item.referenceImageId}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2.5 pt-7 pb-2">
            <p className="truncate text-[11px] font-semibold text-zinc-100">{item.name}</p>
          </div>

          <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-medium backdrop-blur-xs ring-1 ${TYPE_BADGE_STYLES[item.type]}`}
            >
              {t.vault.typeShortLabels[item.type]}
            </span>
            {isDefaultSheet && (
              <span className="inline-flex items-center rounded bg-cyan-500/95 p-0.5 text-zinc-950 shadow">
                <Star className="h-2.5 w-2.5 fill-current" />
              </span>
            )}
          </div>

          <div
            className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            {canZoom && (
              <button
                type="button"
                onClick={() => onZoom?.(item)}
                title={t.vault.zoomImageHint}
                className="rounded bg-zinc-950/85 p-1 text-zinc-200 ring-1 ring-zinc-700/80 hover:bg-zinc-900 hover:text-cyan-300"
              >
                <Expand className="h-3 w-3" />
              </button>
            )}
            {item.type === 'character-sheet' && (
              <button
                type="button"
                onClick={() => onToggleDefaultSheet(item.id)}
                title={isDefaultSheet ? t.vault.unsetDefaultSheet : t.vault.setAsDefaultSheet}
                className={`rounded bg-zinc-950/85 p-1 ring-1 ring-zinc-700/80 hover:bg-zinc-900 ${
                  isDefaultSheet ? 'text-cyan-400' : 'text-zinc-300 hover:text-cyan-300'
                }`}
              >
                <Star className={`h-3 w-3 ${isDefaultSheet ? 'fill-current' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit(item)}
              title={t.common.edit}
              className="rounded bg-zinc-950/85 p-1 text-zinc-200 ring-1 ring-zinc-700/80 hover:bg-zinc-900 hover:text-white"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              title={t.common.delete}
              className="rounded bg-zinc-950/85 p-1 text-zinc-300 ring-1 ring-zinc-700/80 hover:bg-red-500/20 hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-zinc-800/90 bg-zinc-900/70 transition-colors hover:border-zinc-700">
      <div
        role={canZoom ? 'button' : undefined}
        tabIndex={canZoom ? 0 : undefined}
        onClick={() => canZoom && onZoom?.(item)}
        onKeyDown={(e) => {
          if (canZoom && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onZoom?.(item);
          }
        }}
        title={canZoom ? t.vault.zoomImageHint : undefined}
        className={`relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950 ${
          canZoom ? 'cursor-zoom-in' : ''
        }`}
      >
        <MediaImage
          mediaId={item.referenceImageId}
          alt={item.name}
          className="h-full w-full object-contain"
        />

        <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${TYPE_BADGE_STYLES[item.type]}`}
          >
            {t.vault.typeShortLabels[item.type]}
          </span>
          {item.type === 'character-sheet' && item.sheetTag && (
            <span className="rounded bg-zinc-950/85 px-1.5 py-0.5 text-[10px] text-zinc-300 ring-1 ring-zinc-700/80">
              {t.vault.sheetTagLabels[item.sheetTag]}
            </span>
          )}
        </div>

        {canZoom && (
          <span className="pointer-events-none absolute top-2 right-2 rounded bg-zinc-950/80 p-1 text-zinc-300 opacity-0 ring-1 ring-zinc-700/80 transition-opacity group-hover:opacity-100">
            <Expand className="h-3 w-3" />
          </span>
        )}

        {isDefaultSheet && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-cyan-500/95 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-950 shadow">
            <Star className="h-2.5 w-2.5 fill-current" />
            {t.vault.defaultSheetBadge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="truncate text-xs font-semibold text-zinc-100">{item.name}</h3>
        <p className="mt-1 line-clamp-2 font-mono-code text-[11px] leading-relaxed text-zinc-400">
          {item.promptDescription}
        </p>
        {item.notes && (
          <p className="mt-1.5 line-clamp-1 text-[10px] text-zinc-500">{item.notes}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-zinc-800/70 pt-2.5">
          {item.type === 'character-sheet' ? (
            <button
              type="button"
              onClick={() => onToggleDefaultSheet(item.id)}
              title={isDefaultSheet ? t.vault.unsetDefaultSheet : t.vault.setAsDefaultSheet}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium transition-colors ${
                isDefaultSheet
                  ? 'bg-cyan-500/20 text-cyan-300 hover:bg-cyan-400/30'
                  : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Star className={`h-3 w-3 ${isDefaultSheet ? 'fill-current' : ''}`} />
              {t.vault.defaultSheetBadge}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(item)}
              title={t.common.edit}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              title={t.common.delete}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
