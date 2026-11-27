import { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import type { Asset, AssetType } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { AssetCard } from './AssetCard';
import { AssetModal, type AssetFormValues } from './AssetModal';

type FilterTab = 'all' | AssetType;

export function AssetBiblePanel() {
  const projects = useShotCraftStore((s) => s.projects);
  const activeProjectId = useShotCraftStore((s) => s.activeProjectId);
  const selectedShotId = useShotCraftStore((s) => s.selectedShotId);
  const addAsset = useShotCraftStore((s) => s.addAsset);
  const updateAsset = useShotCraftStore((s) => s.updateAsset);
  const deleteAsset = useShotCraftStore((s) => s.deleteAsset);
  const toggleAssetOnShot = useShotCraftStore((s) => s.toggleAssetOnShot);
  const { t } = useTranslation();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);

  const filterTabs: ReadonlyArray<{ value: FilterTab; label: string }> = [
    { value: 'all', label: t.assets.filterAll },
    { value: 'character', label: t.assets.filterChar },
    { value: 'environment', label: t.assets.filterEnv },
    { value: 'style', label: t.assets.filterStyle },
  ];

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const selectedShot = activeProject?.scenes
    .flatMap((scene) => scene.shots)
    .find((shot) => shot.id === selectedShotId);
  const assets = activeProject?.assets ?? [];
  const filteredAssets =
    filter === 'all' ? assets : assets.filter((asset) => asset.type === filter);

  const openCreateModal = () => {
    setEditingAsset(null);
    setModalOpen(true);
  };

  const openEditModal = (asset: Asset) => {
    setEditingAsset(asset);
    setModalOpen(true);
  };

  const handleSave = async (values: AssetFormValues) => {
    if (editingAsset) {
      await updateAsset(editingAsset.id, values);
    } else {
      await addAsset(values);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAsset) return;
    await deleteAsset(deletingAsset.id);
    setDeletingAsset(null);
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          {t.assets.heading(assets.length)}
        </span>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={!activeProject}
          className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-indigo-400 transition-colors hover:bg-indigo-500/10 hover:text-indigo-300 disabled:opacity-40"
          title={t.assets.addAsset}
        >
          <Plus className="h-3.5 w-3.5" />
          {t.common.add}
        </button>
      </div>

      <div className="mb-2.5 grid grid-cols-4 gap-1 rounded-md border border-zinc-800/80 bg-zinc-950/70 p-0.5">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={`truncate rounded px-1 py-1 text-[11px] font-medium transition-colors ${
              filter === tab.value
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
        {filteredAssets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-8 text-center">
            <Sparkles className="mb-2 h-4 w-4 text-zinc-600" />
            <p className="text-xs font-medium text-zinc-400">
              {assets.length === 0 ? t.assets.emptyTitle : t.assets.emptyFilteredTitle}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">{t.assets.emptyDescription}</p>
          </div>
        ) : (
          filteredAssets.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              hasSelectedShot={Boolean(selectedShot)}
              isLinkedToSelectedShot={Boolean(selectedShot?.assetIds.includes(asset.id))}
              onToggleLink={(item) => {
                if (selectedShot) {
                  void toggleAssetOnShot(selectedShot.id, item.id);
                }
              }}
              onEdit={openEditModal}
              onDelete={(item) => setDeletingAsset(item)}
            />
          ))
        )}
      </div>

      {activeProject && (
        <AssetModal
          open={modalOpen}
          projectId={activeProject.id}
          editingAsset={editingAsset}
          defaultType={filter === 'all' ? 'character' : filter}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingAsset)}
        title={t.assets.deleteTitle}
        description={deletingAsset ? t.assets.deleteDescription(deletingAsset.name) : ''}
        confirmLabel={t.assets.deleteConfirm}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingAsset(null)}
      />
    </section>
  );
}
