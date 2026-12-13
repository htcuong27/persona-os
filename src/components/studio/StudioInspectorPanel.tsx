import { memo, type ReactNode, useMemo } from 'react';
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
import { Badge, SegmentedControl, type SegmentedOption } from '../ui';
import { SavedTakeCard } from './SavedTakeCard';

export type InspectorTab = 'shot' | 'compiler' | 'takes';

interface StudioInspectorPanelProps {
  children?: ReactNode;
  persona: Persona;
  activity: Activity;
  selectedShot: ActivityShot | undefined;
  selectedShotCode: string;
  selectedShotTakes: SavedTake[];
  vaultItems: VaultItem[];
  inspectorTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  onQuickSaveTake: (compiled?: ActiveCompiledPrompt) => void;
  onTriggerSaveTake: (compiled: ActiveCompiledPrompt) => void;
  onOpenSaveModal: (localEntry?: LocalMediaFileEntry) => void;
  onOpenSnapshot: (take: SavedTake) => void;
  onSetFinalTake: (takeId: string) => void;
  onDeleteTake: (takeId: string) => void;
  onUseAsRemoteKeyframe: (url: string) => void;
}

export const StudioInspectorPanel = memo(function StudioInspectorPanel({
  children,
  persona,
  activity,
  selectedShot,
  selectedShotCode,
  selectedShotTakes,
  vaultItems,
  inspectorTab,
  onChangeTab,
  onQuickSaveTake,
  onTriggerSaveTake,
  onOpenSaveModal,
  onOpenSnapshot,
  onSetFinalTake,
  onDeleteTake,
  onUseAsRemoteKeyframe,
}: StudioInspectorPanelProps) {
  const { t } = useTranslation();

  const tabOptions = useMemo<SegmentedOption<InspectorTab>[]>(
    () => [
      {
        value: 'shot',
        label: t.inspector.tabs.shot,
        icon: <SlidersHorizontal className="h-3 w-3 shrink-0" />,
      },
      {
        value: 'compiler',
        label: t.inspector.tabs.compiler,
        icon: <Sparkles className="h-3 w-3 shrink-0" />,
      },
      {
        value: 'takes',
        label: t.inspector.tabs.takes(selectedShotTakes.length),
        icon: <History className="h-3 w-3 shrink-0" />,
      },
    ],
    [selectedShotTakes.length, t.inspector.tabs],
  );

  return (
    <aside className="order-1 flex w-full shrink-0 flex-col overflow-hidden rounded-(--panel-radius) border border-zinc-800 bg-zinc-900 lg:order-none lg:w-[34%] xl:w-[30%]">
      {selectedShot ? (
        <>
          <div className="shrink-0 border-b border-zinc-800/80 bg-zinc-900 px-4 pt-4 pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant="cyan" size="sm" mono>
                  {selectedShotCode}
                </Badge>
                <h2 className="truncate text-base font-semibold text-zinc-100">
                  {selectedShot.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge>{t.studio.shotRoles[selectedShot.role]}</Badge>
                <span className="font-mono-code text-[11px] font-medium text-amber-300">
                  {formatDuration(selectedShot.durationSec)}
                </span>
              </div>
            </div>

            <SegmentedControl
              size="xs"
              fullWidth
              value={inspectorTab}
              onChange={onChangeTab}
              options={tabOptions}
              className="mt-2.5"
            />
          </div>

          <div className="min-h-0 flex-1 lg:overflow-y-auto">
            {inspectorTab === 'shot' && (
              <ShotEditor
                key={selectedShot.id}
                persona={persona}
                activity={activity}
                shot={selectedShot}
                onViewPrompt={() => onChangeTab('compiler')}
              >
                {children}
              </ShotEditor>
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
