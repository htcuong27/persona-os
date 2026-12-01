import { useEffect, useMemo, useState } from 'react';
import { Check, Image as ImageIcon, Layers, RotateCcw, Search, X } from 'lucide-react';
import { VAULT_ITEM_TYPES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, ActivityShot, Persona, VaultItem, VaultItemType } from '../../types/models';
import { buildReferenceBoardSlots } from '../../utils/referenceBoard';
import { MediaImage } from '../common/MediaImage';

interface ReferencePinPopoverProps {
  open: boolean;
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  shotCode: string;
  vaultItems: VaultItem[];
  onClose: () => void;
}

const SLOT_BADGE_CLASSES: Record<VaultItemType, string> = {
  'character-sheet': 'bg-cyan-500 font-semibold text-zinc-950',
  wardrobe: 'bg-emerald-600 text-white',
  location: 'bg-blue-600 text-white',
  prop: 'bg-amber-600 text-white',
  'supporting-cast': 'bg-purple-600 text-white',
};

export function ReferencePinPopover({
  open,
  persona,
  activity,
  shot,
  shotCode,
  vaultItems,
  onClose,
}: ReferencePinPopoverProps) {
  const toggleShotCharacterSheet = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const toggleShotVaultItem = usePersonaStore((s) => s.toggleShotVaultItem);
  const toggleVaultItemOnActivity = usePersonaStore((s) => s.toggleVaultItemOnActivity);
  const updateShot = usePersonaStore((s) => s.updateShot);
  const { t } = useTranslation();

  const [typeFilter, setTypeFilter] = useState<'all' | VaultItemType>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeSlotMap = useMemo(() => {
    const slots = buildReferenceBoardSlots(persona, activity, shot, vaultItems);
    return new Map(slots.map((s) => [s.item.id, s]));
  }, [persona, activity, shot, vaultItems]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vaultItems.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.promptDescription.toLowerCase().includes(q) ||
        (item.sheetTag ? item.sheetTag.toLowerCase().includes(q) : false)
      );
    });
  }, [vaultItems, typeFilter, query]);

  if (!open) return null;

  const hasCustomSheets = shot.characterSheetIds.length > 0;
  const activitySet = new Set(activity.attachedVaultItemIds);
  const shotVaultSet = new Set(shot.vaultItemIds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.referenceBoard.pinModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                {t.referenceBoard.pinModalTitle}
              </h2>
              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
                {shotCode}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{t.referenceBoard.pinModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/60 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                typeFilter === 'all'
                  ? 'bg-cyan-500 font-semibold text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {t.referenceBoard.allTypesFilter} ({vaultItems.length})
            </button>
            {VAULT_ITEM_TYPES.map((type) => {
              const count = vaultItems.filter((item) => item.type === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    typeFilter === type
                      ? 'bg-cyan-500 font-semibold text-zinc-950'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {t.vault.typeShortLabels[type]} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {hasCustomSheets && (
              <button
                type="button"
                onClick={() => void updateShot(activity.id, shot.id, { characterSheetIds: [] })}
                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-400/20"
              >
                <RotateCcw className="h-3 w-3" />
                {t.inspector.resetToDefaultSheets}
              </button>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.referenceBoard.searchRefsPlaceholder}
                className="w-48 rounded-md border border-zinc-800 bg-zinc-950 py-1 pr-2.5 pl-8 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {vaultItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 py-14 text-center text-xs text-zinc-500">
              {t.referenceBoard.emptyVaultHint}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 py-12 text-center text-xs text-zinc-500">
              {t.referenceBoard.noMatchingRefs}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {filteredItems.map((item) => {
                const activeSlot = activeSlotMap.get(item.id);
                const isSheet = item.type === 'character-sheet';
                const isOnActivity = activitySet.has(item.id);
                const isOnShot = shotVaultSet.has(item.id);
                const isSelectedSheet = isSheet
                  ? hasCustomSheets
                    ? shot.characterSheetIds.includes(item.id)
                    : persona.defaultCharacterSheetIds.includes(item.id)
                  : false;
                const isActive = Boolean(activeSlot);

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-lg border transition-colors ${
                      isActive
                        ? 'border-cyan-500/80 bg-zinc-950 ring-1 ring-cyan-500/30'
                        : 'border-zinc-800 bg-zinc-950/75 hover:border-zinc-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isSheet) {
                          void toggleShotCharacterSheet(activity.id, shot.id, item.id);
                        } else if (!isOnActivity) {
                          void toggleShotVaultItem(activity.id, shot.id, item.id);
                        } else {
                          void toggleVaultItemOnActivity(activity.id, item.id);
                        }
                      }}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900 text-left"
                    >
                      {item.referenceImageId ? (
                        <MediaImage
                          mediaId={item.referenceImageId}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-700">
                          <ImageIcon className="h-6 w-6" />
                        </div>
                      )}

                      {activeSlot ? (
                        <span
                          className={`absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 font-mono-code text-[10px] font-bold shadow ${SLOT_BADGE_CLASSES[item.type]}`}
                        >
                          {activeSlot.slot}
                        </span>
                      ) : (
                        <span className="absolute top-1.5 left-1.5 rounded bg-zinc-950/85 px-1.5 py-0.5 text-[9px] font-medium text-zinc-300 ring-1 ring-zinc-700">
                          {t.vault.typeShortLabels[item.type]}
                        </span>
                      )}

                      {isActive && (
                        <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500 font-semibold text-zinc-950 shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col justify-between gap-2 p-2">
                      <div>
                        <p className="truncate text-xs font-medium text-zinc-100" title={item.name}>
                          {item.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-zinc-500">
                          {activeSlot
                            ? `${t.vault.typeShortLabels[item.type]} · ${t.referenceBoard.sources[activeSlot.source]}`
                            : t.vault.typeShortLabels[item.type]}
                        </p>
                      </div>

                      {isSheet ? (
                        <button
                          type="button"
                          onClick={() =>
                            void toggleShotCharacterSheet(activity.id, shot.id, item.id)
                          }
                          className={`w-full rounded px-2 py-1 text-[10px] font-medium transition-colors ${
                            isSelectedSheet
                              ? hasCustomSheets
                                ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-500/40 hover:bg-cyan-500/35'
                                : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                              : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                          }`}
                        >
                          {isSelectedSheet
                            ? hasCustomSheets
                              ? t.referenceBoard.sources['shot-override']
                              : t.referenceBoard.sources['persona-default']
                            : t.referenceBoard.scopeShotButton}
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={isOnActivity}
                            onClick={() => void toggleShotVaultItem(activity.id, shot.id, item.id)}
                            className={`rounded px-1.5 py-1 text-[10px] font-medium transition-colors ${
                              isOnShot && !isOnActivity
                                ? 'bg-cyan-500 font-semibold text-zinc-950 hover:bg-cyan-400'
                                : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40'
                            }`}
                          >
                            {t.referenceBoard.scopeShotButton}
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleVaultItemOnActivity(activity.id, item.id)}
                            className={`rounded px-1.5 py-1 text-[10px] font-medium transition-colors ${
                              isOnActivity
                                ? 'bg-emerald-600/25 text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-600/35'
                                : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                            }`}
                          >
                            {t.referenceBoard.scopeActivityButton}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end border-t border-zinc-800 bg-zinc-950/60 px-5 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
          >
            {t.common.close}
          </button>
        </div>
      </div>
    </div>
  );
}
