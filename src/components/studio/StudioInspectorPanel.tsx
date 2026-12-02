import { memo } from 'react';
import { History, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { LocalMediaFileEntry } from '../../db/localFolderService';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, ActivityShot, Persona, SavedTake, VaultItem } from '../../types/models';
import { formatDuration } from '../../utils/format';
import {
  DualPromptCompilerPanel,
  type ActiveCompiledPrompt,
} from '../inspector/DualPromptCompilerPanel';
import { ShotEditor } from '../inspector/ShotEditor';
import { SavedTakeCard } from './SavedTakeCard';

export type InspectorTab = 'shot' | 'compiler' | 'takes';

interface StudioInspectorPanelProps {
  persona: Persona;
  activity: Activity;
  selectedShot: ActivityShot | undefined;
  selectedShotCode: string;
  selectedShotTakes: SavedTake[];
  vaultItems: VaultItem[];
  inspectorTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  onOpenPinPicker: () => void;
  onQuickSaveTake: (compiled?: ActiveCompiledPrompt) => void;
  onTriggerSaveTake: (compiled: ActiveCompiledPrompt) => void;
  onOpenSaveModal: (localEntry?: LocalMediaFileEntry) => void;
  onOpenSnapshot: (take: SavedTake) => void;
  onSetFinalTake: (takeId: string) => void;
  onDeleteTake: (takeId: string) => void;
  onUseAsRemoteKeyframe: (url: string) => void;
}

export const StudioInspectorPanel = memo(function StudioInspectorPanel({
  persona,
  activity,
  selectedShot,
  selectedShotCode,
  selectedShotTakes,
  vaultItems,
  inspectorTab,
  onChangeTab,
  onOpenPinPicker,
  onQuickSaveTake,
  onTriggerSaveTake,
  onOpenSaveModal,
  onOpenSnapshot,
  onSetFinalTake,
  onDeleteTake,
  onUseAsRemoteKeyframe,
}: StudioInspectorPanelProps) {
  const { t } = useTranslation();

  return (
    <aside className="flex w-[360px] shrink-0 flex-col overflow-hidden border-l border-zinc-800/80 bg-zinc-900/60 xl:w-[420px]">
      {selectedShot ? (
        <>
          <div className="shrink-0 border-b border-zinc-800/80 bg-zinc-950/75 px-4 pt-3 pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono-code text-[11px] font-semibold text-cyan-300 ring-1 ring-cyan-500/35">
                  {selectedShotCode}
                </span>
                <h2 className="truncate text-xs font-semibold text-zinc-100">
                  {selectedShot.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                  {t.studio.shotRoles[selectedShot.role]}
                </span>
                <span className="font-mono-code text-[11px] font-medium text-amber-300">
                  {formatDuration(selectedShot.durationSec)}
                </span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
              {(
                [
                  { id: 'shot', label: t.inspector.tabs.shot, icon: SlidersHorizontal },
                  { id: 'compiler', label: t.inspector.tabs.compiler, icon: Sparkles },
                  {
                    id: 'takes',
                    label: t.inspector.tabs.takes(selectedShotTakes.length),
                    icon: History,
                  },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = inspectorTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeTab(id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-cyan-500 font-semibold text-zinc-950 shadow-xs'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {inspectorTab === 'shot' && (
              <ShotEditor
                persona={persona}
                activity={activity}
                shot={selectedShot}
                vaultItems={vaultItems}
                onOpenPinPicker={onOpenPinPicker}
              />
            )}

            {inspectorTab === 'compiler' && (
              <DualPromptCompilerPanel
                persona={persona}
                activity={activity}
                shot={selectedShot}
                vaultItems={vaultItems}
                onQuickSaveTake={onQuickSaveTake}
                onTriggerSaveTake={onTriggerSaveTake}
              />
            )}

            {inspectorTab === 'takes' && (
              <SavedTakeCard
                takes={selectedShotTakes}
                activeRemoteKeyframeUrl={selectedShot.remoteKeyframeUrl}
                onQuickSaveTake={onQuickSaveTake}
                onOpenSaveModal={onOpenSaveModal}
                onOpenSnapshot={onOpenSnapshot}
                onSetFinalTake={onSetFinalTake}
                onDeleteTake={onDeleteTake}
                onUseAsRemoteKeyframe={onUseAsRemoteKeyframe}
              />
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-xs font-medium text-zinc-300">{t.inspector.noShotSelected}</p>
          <p className="mt-1 text-[11px] text-zinc-500">{t.inspector.noShotDescription}</p>
        </div>
      )}
    </aside>
  );
});
