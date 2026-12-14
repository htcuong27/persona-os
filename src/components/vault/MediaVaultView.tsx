import { isLocalWorkspace } from '../../utils/copilot/localDraft';
import { useCallback, useMemo, useRef, useState, type DragEvent } from 'react';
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
import { useImagePaste } from '../../hooks/useImagePaste';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { VaultItem, VaultItemType } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ImageLightbox } from '../common/ImageLightbox';
import { MediaImage } from '../common/MediaImage';
import { MemoryAndArcsView } from '../memory/MemoryAndArcsView';
import { IdentityDnaForm } from '../persona/IdentityDnaForm';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  type SegmentedOption,
} from '../ui';
import { VaultAutoImportModal } from './VaultAutoImportModal';
import { VaultItemCard } from './VaultItemCard';
import { VaultItemModal } from './VaultItemModal';

type VaultFilter = 'all' | VaultItemType;
type VaultViewMode = 'gallery' | 'detail';
type VaultSubTab = 'assets' | 'memory';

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

  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<VaultFilter>('all');
  const [viewMode, setViewMode] = useState<VaultViewMode>('gallery');
  const [modalOpen, setModalOpen] = useState(false);
  const [autoImportOpen, setAutoImportOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VaultItem | null>(null);
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);
  const [isBulkDragOver, setIsBulkDragOver] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const vaultSectionRef = useRef<HTMLElement | null>(null);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return vaultItems.filter((item) =>
      (filter === 'all' || item.type === filter) && item.name.toLocaleLowerCase().includes(query),
    );
  }, [vaultItems, filter, search]);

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

  useImagePaste({
    containerRef: vaultSectionRef,
    enabled:
      vaultSubTab === 'assets' &&
      !modalOpen &&
      !autoImportOpen &&
      !lightboxItemId &&
      !pendingDelete,
    priority: 10,
    onPasteFiles: (files) => {
      const accepted = files.filter((file) => ACCEPTED_IMAGE_TYPES.includes(file.type));
      if (accepted.length > 0) {
        void ingestImageFiles(accepted);
      }
    },
  });

  const memoryCount = storyArcs.length + continuityEntries.length;

  const subTabOptions = useMemo<SegmentedOption<VaultSubTab>[]>(
    () => [
      {
        value: 'assets',
        label: t.vaultTabs.assetsAndDna,
        icon: <UserCheck className="h-3.5 w-3.5" />,
      },
      {
        value: 'memory',
        label: t.vaultTabs.memoryAndArcs(memoryCount),
        icon: <BookOpen className="h-3.5 w-3.5" />,
      },
    ],
    [memoryCount, t.vaultTabs],
  );

  const viewModeOptions = useMemo<SegmentedOption<VaultViewMode>[]>(
    () => [
      {
        value: 'gallery',
        label: t.vault.viewModeGallery,
        icon: <LayoutGrid className="h-3 w-3" />,
      },
      {
        value: 'detail',
        label: t.vault.viewModeDetail,
        icon: <List className="h-3 w-3" />,
      },
    ],
    [t.vault.viewModeDetail, t.vault.viewModeGallery],
  );

  if (!persona) return null;

  const defaultSheetSet = new Set(persona.defaultCharacterSheetIds);
  const defaultSheets = vaultItems.filter((item) => defaultSheetSet.has(item.id) && item.referenceImageId);
  const profileImageId = persona.avatarMediaId ?? defaultSheets[0]?.referenceImageId;

  const handleBulkDropFiles = async (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsBulkDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((file) =>
      ACCEPTED_IMAGE_TYPES.includes(file.type),
    );
    await ingestImageFiles(files);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-3 sm:px-6">
        <h1 className="sr-only">{t.nav.vault.label}</h1>
        <SegmentedControl
          size="sm"
          className="flex-wrap"
          value={vaultSubTab}
          onChange={setVaultSubTab}
          options={subTabOptions}
        />
      </div>

      {vaultSubTab === 'memory' ? (
        <MemoryAndArcsView />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <section className="mx-4 border-b border-zinc-800 py-4 sm:mx-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-zinc-950 sm:size-20">
                <MediaImage
                  mediaId={profileImageId}
                  alt={persona.name}
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-zinc-100">{persona.name}</p>
                {persona.bio && <p className="line-clamp-2 text-xs text-zinc-400">{persona.bio}</p>}
              </div>
              {defaultSheets.filter((item) => item.referenceImageId !== profileImageId).slice(0, 3).map((item) => (
                <div key={item.id} className="hidden size-20 overflow-hidden rounded-lg lg:block">
                  <MediaImage mediaId={item.referenceImageId} alt={item.name} className="size-full object-cover" />
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setProfileOpen(true)}>
                {t.persona.editProfile}
              </Button>
            </div>
          </section>
          <Modal
            open={profileOpen}
            title={t.persona.editProfile}
            onClose={() => setProfileOpen(false)}
            bodyClassName="p-0"
          >
            {profileOpen && <IdentityDnaForm />}
          </Modal>

          <section
            ref={vaultSectionRef}
            tabIndex={-1}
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
            className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950 focus:outline-none focus-within:ring-1 focus-within:ring-inset focus-within:ring-cyan-500/30"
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
                <h2 className="text-lg font-semibold text-zinc-100">
                  {t.vault.heading(vaultItems.length)}
                </h2>
                {bulkProgress && (
                  <Badge
                    variant="cyan"
                    size="sm"
                    pill
                    icon={<Loader2 className="h-3 w-3 animate-spin" />}
                  >
                    {t.vault.bulkProgress(bulkProgress.done, bulkProgress.total)}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  size="xs"
                  variant="subtle"
                  value={viewMode}
                  onChange={setViewMode}
                  options={viewModeOptions}
                  className="bg-zinc-900"
                />

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setAutoImportOpen(true)}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                >
                  {t.vault.autoImportButton}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingItem(null);
                    setModalOpen(true);
                  }}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  className="bg-zinc-900"
                >
                  {isLocalWorkspace() ? t.v3.copilot.addAsset : t.vault.manualAddButton}
                </Button>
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
              <Input
                type="search"
                size="sm"
                aria-label={t.vault.searchAssets}
                placeholder={t.vault.searchAssets}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-48"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              {filteredItems.length === 0 && search.trim() ? (
                <p className="py-8 text-center text-sm text-zinc-400">{t.common.noOptions}</p>
              ) : filteredItems.length === 0 ? (
                <EmptyState
                  className="bg-zinc-900/30 py-16"
                  icon={<FolderOpen className="h-7 w-7 text-zinc-600" />}
                  title={<span className="text-sm">{t.vault.emptyTitle}</span>}
                  description={<span className="inline-block max-w-md">{t.vault.pasteHint}</span>}
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() => setAutoImportOpen(true)}
                        leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                      >
                        {t.vault.autoImportButton}
                      </Button>
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => {
                          setEditingItem(null);
                          setModalOpen(true);
                        }}
                        leftIcon={<Plus className="h-3.5 w-3.5" />}
                        className="bg-zinc-900"
                      >
                        {isLocalWorkspace() ? t.v3.copilot.addAsset : t.vault.manualAddButton}
                      </Button>
                    </div>
                  }
                />
              ) : (
                <div
                  className={
                    viewMode === 'gallery'
                      ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6'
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
