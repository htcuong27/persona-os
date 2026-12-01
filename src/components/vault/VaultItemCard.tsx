import { Pencil, Star, Trash2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { VaultItem } from '../../types/models';
import { MediaImage } from '../common/MediaImage';

interface VaultItemCardProps {
  item: VaultItem;
  isDefaultSheet: boolean;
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
  onEdit,
  onDelete,
  onToggleDefaultSheet,
}: VaultItemCardProps) {
  const { t } = useTranslation();

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-zinc-800/90 bg-zinc-900/70 transition-colors hover:border-zinc-700">
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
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

        <span className="absolute top-2 right-2 rounded bg-zinc-950/85 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-zinc-300 ring-1 ring-zinc-700/80">
          {t.vault.versionBadge(item.version)}
        </span>

        {isDefaultSheet && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-cyan-500/95 px-1.5 py-0.5 text-[10px] font-medium font-semibold text-zinc-950 shadow">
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
