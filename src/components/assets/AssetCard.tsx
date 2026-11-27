import { useState } from 'react';
import { Link2, Pencil, Trash2, Unlink2, ZoomIn } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { Asset, AssetType } from '../../types/models';
import { ImageLightbox } from '../common/ImageLightbox';
import { MediaImage } from '../common/MediaImage';

interface AssetCardProps {
  asset: Asset;
  hasSelectedShot: boolean;
  isLinkedToSelectedShot: boolean;
  onToggleLink: (asset: Asset) => void;
  onEdit: (asset: Asset) => void;
  onDelete: (asset: Asset) => void;
}

const TYPE_BADGE_STYLES: Record<AssetType, string> = {
  character: 'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30',
  environment: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  style: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
};

export function AssetCard({
  asset,
  hasSelectedShot,
  isLinkedToSelectedShot,
  onToggleLink,
  onEdit,
  onDelete,
}: AssetCardProps) {
  const { t } = useTranslation();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  return (
    <div
      className={`group flex gap-2.5 rounded-md border p-2 transition-colors ${
        isLinkedToSelectedShot
          ? 'border-indigo-500/40 bg-indigo-500/10'
          : 'border-zinc-800/80 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900'
      }`}
    >
      {asset.referenceImageId ? (
        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          title={t.imageUploader.zoomImage}
          className="group/thumb relative h-12 w-12 shrink-0 cursor-zoom-in overflow-hidden rounded border border-zinc-800 bg-zinc-950"
        >
          <MediaImage
            mediaId={asset.referenceImageId}
            alt={asset.name}
            className="h-full w-full object-contain"
            placeholderClassName="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-600"
            iconClassName="h-4 w-4"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover/thumb:opacity-100">
            <ZoomIn className="h-3.5 w-3.5 text-zinc-100" />
          </span>
        </button>
      ) : (
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-zinc-800 bg-zinc-950">
          <MediaImage
            mediaId={asset.referenceImageId}
            alt={asset.name}
            className="h-full w-full object-contain"
            placeholderClassName="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-600"
            iconClassName="h-4 w-4"
          />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ${TYPE_BADGE_STYLES[asset.type]}`}
              >
                {t.assets.typeShortLabels[asset.type]}
              </span>
              <h4 className="truncate text-xs font-medium text-zinc-200">{asset.name}</h4>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {hasSelectedShot && (
              <button
                type="button"
                onClick={() => onToggleLink(asset)}
                className={`rounded p-1 transition-colors ${
                  isLinkedToSelectedShot
                    ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30'
                    : 'text-zinc-500 opacity-0 group-hover:opacity-100 hover:bg-zinc-800 hover:text-indigo-300'
                }`}
                title={isLinkedToSelectedShot ? t.assets.unlinkFromShot : t.assets.linkToShot}
              >
                {isLinkedToSelectedShot ? (
                  <Unlink2 className="h-3 w-3" />
                ) : (
                  <Link2 className="h-3 w-3" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit(asset)}
              className="rounded p-1 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-zinc-800 hover:text-zinc-100"
              title={t.assets.editAsset}
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(asset)}
              className="rounded p-1 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400"
              title={t.assets.deleteAsset}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-400">
          {asset.promptDescription}
        </p>
      </div>

      <ImageLightbox
        open={isLightboxOpen}
        mediaId={asset.referenceImageId}
        alt={asset.name}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}
