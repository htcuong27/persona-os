import { useMemo } from 'react';
import { Check, Plus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { Asset } from '../../types/models';

interface ShotAssetPickerProps {
  assets: Asset[];
  linkedAssetIds: string[];
  onToggleAsset: (assetId: string) => void;
}

export function ShotAssetPicker({
  assets,
  linkedAssetIds,
  onToggleAsset,
}: ShotAssetPickerProps) {
  const { t } = useTranslation();
  const linkedSet = useMemo(() => new Set(linkedAssetIds), [linkedAssetIds]);

  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
        {t.inspector.linkedAssets(linkedAssetIds.length)}
      </label>
      {assets.length === 0 ? (
        <p className="rounded-md border border-dashed border-zinc-800 px-2.5 py-2 text-[11px] text-zinc-500">
          {t.inspector.noAssetsHint}
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {assets.map((asset) => {
            const linked = linkedSet.has(asset.id);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onToggleAsset(asset.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  linked
                    ? 'border-indigo-500/60 bg-indigo-500/15 text-indigo-200'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {linked ? (
                  <Check className="h-3 w-3 text-indigo-400" />
                ) : (
                  <Plus className="h-3 w-3" />
                )}
                <span className="max-w-[140px] truncate">{asset.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
