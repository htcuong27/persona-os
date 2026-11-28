import { useMemo, useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';
import { VAULT_ITEM_TYPES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { VaultItem, VaultItemType } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { IdentityDnaForm } from '../persona/IdentityDnaForm';
import { VaultItemCard } from './VaultItemCard';
import { VaultItemModal } from './VaultItemModal';

type VaultFilter = 'all' | VaultItemType;

export function MediaVaultView() {
  const persona = usePersonaStore(selectActivePersona);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const deleteVaultItem = usePersonaStore((s) => s.deleteVaultItem);
  const toggleDefaultCharacterSheet = usePersonaStore((s) => s.toggleDefaultCharacterSheet);
  const { t } = useTranslation();

  const [filter, setFilter] = useState<VaultFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VaultItem | null>(null);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return vaultItems;
    return vaultItems.filter((item) => item.type === filter);
  }, [vaultItems, filter]);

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

  if (!persona) return null;

  const defaultSheetSet = new Set(persona.defaultCharacterSheetIds);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <IdentityDnaForm />

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-5 py-3.5">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
              {t.vault.heading(vaultItems.length)}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.vault.addItem}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-800/70 bg-zinc-900/30 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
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
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {t.vault.typeLabels[itemType]} ({countsByType[itemType]})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
              <FolderOpen className="mb-3 h-7 w-7 text-zinc-600" />
              <p className="text-sm font-medium text-zinc-300">{t.vault.emptyTitle}</p>
              <p className="mt-1 max-w-md text-xs text-zinc-500">{t.vault.emptyDescription}</p>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.vault.addItem}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <VaultItemCard
                  key={item.id}
                  item={item}
                  isDefaultSheet={defaultSheetSet.has(item.id)}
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

      <VaultItemModal
        open={modalOpen}
        personaId={persona.id}
        editingItem={editingItem}
        defaultType={filter === 'all' ? 'character-sheet' : filter}
        onClose={() => setModalOpen(false)}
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
  );
}
