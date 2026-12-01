import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import {
  BookOpen,
  FolderOpen,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import { ACCEPTED_IMAGE_TYPES } from '../../constants/dnd';
import { VAULT_ITEM_TYPES } from '../../constants/persona';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { VaultItem, VaultItemType } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ImageLightbox } from '../common/ImageLightbox';
import { MemoryAndArcsView } from '../memory/MemoryAndArcsView';
import { IdentityDnaForm } from '../persona/IdentityDnaForm';
import { VaultAutoImportModal } from './VaultAutoImportModal';
import { VaultItemCard } from './VaultItemCard';
import { VaultItemModal } from './VaultItemModal';

type VaultFilter = 'all' | VaultItemType;
type VaultViewMode = 'gallery' | 'detail';

export function MediaVaultView() {
  const persona = usePersonaStore(selectActivePersona);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const vaultSubTab = usePersonaStore((s) => s.vaultSubTab);
  const setVaultSubTab = usePersonaStore((s) => s.setVaultSubTab);
  const addVaultItem = usePersonaStore((s) => s.addVaultItem);
  const autoDescribeVaultImage = usePersonaStore((s) => s.autoDescribeVaultImage);
  const deleteVaultItem = usePersonaStore((s) => s.deleteVaultItem);
  const toggleDefaultCharacterSheet = usePersonaStore((s) => s.toggleDefaultCharacterSheet);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [filter, setFilter] = useState<VaultFilter>('all');
  const [viewMode, setViewMode] = useState<VaultViewMode>('gallery');
  const [modalOpen, setModalOpen] = useState(false);
  const [autoImportOpen, setAutoImportOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VaultItem | null>(null);
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);
  const [isBulkDragOver, setIsBulkDragOver] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return vaultItems;
    return vaultItems.filter((item) => item.type === filter);
  }, [vaultItems, filter]);

  const zoomableItems = useMemo(
    () => filteredItems.filter((item) => Boolean(item.referenceImageId)),
    [filteredItems],
  );

  const lightboxIndex = useMemo(() => {
    if (!lightboxItemId) return -1;
    return zoomableItems.findIndex((item) => item.id === lightboxItemId);
  }, [lightboxItemId, zoomableItems]);

  const lightboxItem = lightboxIndex >= 0 ? zoomableItems[lightboxIndex] : null;

  const countsByType = useMemo(() => {
    const counts: Record<VaultItemType, number> = {
      'character-sheet': 0,
      wardrobe: 0,
      location: 0,
      prop: 0,
      'supporting-cast': 0,
    };
    for (const item of vaultItems) {
      counts[item.type] += 1;
    }
    return counts;
  }, [vaultItems]);

  const ingestImageFiles = useCallback(
    async (files: File[]) => {
      if (!persona || files.length === 0) return;
      const hintType = filter === 'all' ? undefined : filter;
      setBulkProgress({ done: 0, total: files.length });
      let createdCount = 0;

      try {
        for (let i = 0; i < files.length; i += 1) {
          const file = files[i];
          try {
            const saved = await saveMediaFile(persona.id, file);
            const vision = await autoDescribeVaultImage(file, hintType);
            const resolvedType = hintType ?? vision.suggestedType;
            await addVaultItem({
              type: resolvedType,
              sheetTag:
                resolvedType === 'character-sheet'
                  ? vision.suggestedSheetTag ?? 'front'
                  : undefined,
              name: vision.name,
              promptDescription: vision.promptDescription,
              notes: vision.notes,
              referenceImageId: saved.id,
            });
            createdCount += 1;
          } catch (err) {
            addToast(err instanceof Error ? err.message : t.vault.saveFailed, 'error');
          }
          setBulkProgress({ done: i + 1, total: files.length });
        }
        if (createdCount > 0) {
          addToast(t.vault.bulkDoneToast(createdCount), 'success');
        }
      } finally {
        setBulkProgress(null);
      }
    },
    [persona, filter, autoDescribeVaultImage, addVaultItem, addToast, t],
  );

  // Ctrl+V / Cmd+V dán ảnh trực tiếp vào Vault để tự thêm qua AI Vision
  useEffect(() => {
    if (vaultSubTab !== 'assets' || modalOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && ACCEPTED_IMAGE_TYPES.includes(item.type)) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        void ingestImageFiles(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [vaultSubTab, modalOpen, ingestImageFiles]);

  if (!persona) return null;

  const defaultSheetSet = new Set(persona.defaultCharacterSheetIds);
  const memoryCount = storyArcs.length + continuityEntries.length;

  const handleBulkDropFiles = async (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsBulkDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((file) =>
      ACCEPTED_IMAGE_TYPES.includes(file.type),
    );
    await ingestImageFiles(files);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-800/80 bg-zinc-900/50 px-5 py-2">
        <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setVaultSubTab('assets')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition-colors ${
              vaultSubTab === 'assets'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'font-medium text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            {t.vaultTabs.assetsAndDna}
          </button>
          <button
            type="button"
            onClick={() => setVaultSubTab('memory')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition-colors ${
              vaultSubTab === 'memory'
                ? 'bg-cyan-500 font-semibold text-zinc-950'
                : 'font-medium text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {t.vaultTabs.memoryAndArcs(memoryCount)}
          </button>
        </div>
      </div>

      {vaultSubTab === 'memory' ? (
        <MemoryAndArcsView />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          <IdentityDnaForm />

          <section
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                if (!isBulkDragOver) setIsBulkDragOver(true);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsBulkDragOver(false);
              }
            }}
            onDrop={(e) => void handleBulkDropFiles(e)}
            className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950"
          >
            {isBulkDragOver && (
              <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-cyan-400 bg-cyan-950/60 p-6 text-center backdrop-blur-xs">
                <Upload className="mb-2 h-8 w-8 text-cyan-300" />
                <p className="text-sm font-semibold text-cyan-100">{t.vault.bulkDropTitle}</p>
                <p className="mt-1 text-xs text-cyan-200/80">{t.vault.bulkDropHint}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-800/80 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
                  {t.vault.heading(vaultItems.length)}
                </h2>
                {bulkProgress && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t.vault.bulkProgress(bulkProgress.done, bulkProgress.total)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('gallery')}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      viewMode === 'gallery'
                        ? 'bg-zinc-800 text-cyan-300'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" />
                    {t.vault.viewModeGallery}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('detail')}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      viewMode === 'detail'
                        ? 'bg-zinc-800 text-cyan-300'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <List className="h-3 w-3" />
                    {t.vault.viewModeDetail}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setAutoImportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.vault.autoImportButton}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.vault.manualAddButton}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/70 bg-zinc-900/30 px-5 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-cyan-500 font-semibold text-zinc-950'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {t.common.all} ({vaultItems.length})
                </button>

                {VAULT_ITEM_TYPES.map((itemType) => (
                  <button
                    key={itemType}
                    type="button"
                    onClick={() => setFilter(itemType)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      filter === itemType
                        ? 'bg-cyan-500 font-semibold text-zinc-950'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {t.vault.typeLabels[itemType]} ({countsByType[itemType]})
                  </button>
                ))}
              </div>
              <span className="hidden text-[10px] text-zinc-500 xl:inline">
                {t.vault.pasteHint}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
                  <FolderOpen className="mb-3 h-7 w-7 text-zinc-600" />
                  <p className="text-sm font-medium text-zinc-300">{t.vault.emptyTitle}</p>
                  <p className="mt-1 max-w-md text-xs text-zinc-500">{t.vault.pasteHint}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAutoImportOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {t.vault.autoImportButton}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.vault.manualAddButton}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={
                    viewMode === 'gallery'
                      ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
                      : 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
                  }
                >
                  {filteredItems.map((item) => (
                    <VaultItemCard
                      key={item.id}
                      item={item}
                      isDefaultSheet={defaultSheetSet.has(item.id)}
                      compact={viewMode === 'gallery'}
                      onZoom={(target) => setLightboxItemId(target.id)}
                      onEdit={(target) => {
                        setEditingItem(target);
                        setModalOpen(true);
                      }}
                      onDelete={(target) => setPendingDelete(target)}
                      onToggleDefaultSheet={(id) => void toggleDefaultCharacterSheet(id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <VaultAutoImportModal
            open={autoImportOpen}
            personaId={persona.id}
            hintType={filter === 'all' ? undefined : filter}
            onClose={() => setAutoImportOpen(false)}
            onImportFiles={ingestImageFiles}
          />

          <VaultItemModal
            open={modalOpen}
            personaId={persona.id}
            editingItem={editingItem}
            defaultType={filter === 'all' ? 'character-sheet' : filter}
            onClose={() => setModalOpen(false)}
          />

          <ImageLightbox
            open={Boolean(lightboxItem)}
            mediaId={lightboxItem?.referenceImageId}
            alt={lightboxItem?.name ?? ''}
            onClose={() => setLightboxItemId(null)}
            onPrev={
              zoomableItems.length > 1
                ? () => {
                    const prevIdx =
                      (lightboxIndex - 1 + zoomableItems.length) % zoomableItems.length;
                    setLightboxItemId(zoomableItems[prevIdx].id);
                  }
                : undefined
            }
            onNext={
              zoomableItems.length > 1
                ? () => {
                    const nextIdx = (lightboxIndex + 1) % zoomableItems.length;
                    setLightboxItemId(zoomableItems[nextIdx].id);
                  }
                : undefined
            }
            counterLabel={
              lightboxIndex >= 0 ? `${lightboxIndex + 1} / ${zoomableItems.length}` : undefined
            }
          />

          <ConfirmDialog
            open={Boolean(pendingDelete)}
            title={t.vault.deleteTitle}
            description={pendingDelete ? t.vault.deleteDescription(pendingDelete.name) : ''}
            onCancel={() => setPendingDelete(null)}
            onConfirm={() => {
              if (pendingDelete) {
                void deleteVaultItem(pendingDelete.id);
              }
              setPendingDelete(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
