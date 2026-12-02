import { memo, useState } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { ArrowRight, Clapperboard, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { StoryArcGraphNode, VaultItem } from '../../types/models';
import { MediaImage } from '../common/MediaImage';

export interface SceneNodeData extends Record<string, unknown> {
  scene: StoryArcGraphNode;
  vaultMap: Map<string, VaultItem>;
  vaultItems: VaultItem[];
  hasLinkedActivity: boolean;
  onUpdateScene: (nodeId: string, patch: Partial<StoryArcGraphNode>) => void;
  onAddNextScene: (fromNodeId: string) => void;
  onDeleteScene: (nodeId: string) => void;
  onOpenOrCreateActivity: (nodeId: string) => void;
  onZoomMedia: (mediaId: string, alt: string) => void;
}

export type SceneFlowNodeType = Node<SceneNodeData, 'scene'>;

export const SceneFlowNode = memo(function SceneFlowNode({ data }: NodeProps<SceneFlowNodeType>) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);

  const attachedItems = data.scene.vaultItemIds
    .map((id) => data.vaultMap.get(id))
    .filter((item): item is VaultItem => Boolean(item));

  const toggleVaultItem = (itemId: string) => {
    const exists = data.scene.vaultItemIds.includes(itemId);
    const nextIds = exists
      ? data.scene.vaultItemIds.filter((id) => id !== itemId)
      : [...data.scene.vaultItemIds, itemId];
    data.onUpdateScene(data.scene.id, { vaultItemIds: nextIds });
  };

  return (
    <div className="w-72 rounded-xl border border-zinc-700/90 bg-zinc-900/95 shadow-xl backdrop-blur-xs">
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-zinc-950 !bg-cyan-400"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-zinc-950 !bg-cyan-400"
      />

      {/* Reference Images Strip */}
      <div className="border-b border-zinc-800/90 bg-zinc-950/70 p-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
            Reference ({attachedItems.length})
          </span>
          <div className="nodrag flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded border border-zinc-700/80 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 transition-colors hover:border-cyan-500/60 hover:bg-zinc-800"
            >
              <ImagePlus className="h-3 w-3" />
              {t.memory.flowAttachRefButton}
            </button>
            <button
              type="button"
              onClick={() => data.onDeleteScene(data.scene.id)}
              title={t.memory.flowDeleteNode}
              className="rounded p-0.5 text-zinc-500 transition-colors hover:bg-red-500/15 hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {attachedItems.length > 0 ? (
          <div className="nodrag flex flex-wrap gap-1.5">
            {attachedItems.map((item) => (
              <div
                key={item.id}
                className="group relative h-14 w-14 overflow-hidden rounded-md border border-zinc-700/80 bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (item.referenceImageId) {
                      data.onZoomMedia(item.referenceImageId, item.name);
                    }
                  }}
                  title={item.name}
                  className="h-full w-full cursor-zoom-in"
                >
                  <MediaImage
                    mediaId={item.referenceImageId}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => toggleVaultItem(item.id)}
                  className="absolute top-0.5 right-0.5 rounded-full bg-black/75 p-0.5 text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-400"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-black/75 px-1 py-0.5 text-[9px] text-zinc-200">
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-2 text-center text-[10px] text-zinc-500">{t.memory.flowNoRefImages}</p>
        )}

        {pickerOpen && (
          <div className="nodrag nowheel mt-2 max-h-36 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950 p-1.5">
            <div className="grid grid-cols-3 gap-1.5">
              {data.vaultItems.map((item) => {
                const selected = data.scene.vaultItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleVaultItem(item.id)}
                    className={`relative overflow-hidden rounded border text-left transition-colors ${
                      selected
                        ? 'border-cyan-400 ring-1 ring-cyan-400/50'
                        : 'border-zinc-800 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-square w-full bg-zinc-900">
                      <MediaImage
                        mediaId={item.referenceImageId}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="truncate bg-zinc-950/90 px-1 py-0.5 text-[9px] text-zinc-200">
                      {item.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Title & Note */}
      <div className="nodrag space-y-2 p-2.5">
        <input
          type="text"
          value={data.scene.title}
          onChange={(e) => data.onUpdateScene(data.scene.id, { title: e.target.value })}
          placeholder={t.memory.flowSceneTitlePlaceholder}
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs font-semibold text-zinc-100 placeholder-zinc-500 focus:border-cyan-500 focus:outline-none"
        />
        <textarea
          rows={2}
          value={data.scene.note ?? ''}
          onChange={(e) => data.onUpdateScene(data.scene.id, { note: e.target.value })}
          placeholder={t.memory.flowSceneNotePlaceholder}
          className="w-full resize-none rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] leading-relaxed text-zinc-300 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      {/* Footer Actions */}
      <div className="nodrag flex items-center justify-between gap-1.5 border-t border-zinc-800/80 px-2.5 py-2">
        <button
          type="button"
          onClick={() => data.onOpenOrCreateActivity(data.scene.id)}
          className="inline-flex items-center gap-1 rounded border border-zinc-700/80 bg-zinc-950 px-2 py-1 text-[10px] font-medium text-zinc-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
        >
          <Clapperboard className="h-3 w-3" />
          {data.hasLinkedActivity ? t.memory.flowOpenStudio : t.memory.flowCreateActivity}
        </button>

        <button
          type="button"
          onClick={() => data.onAddNextScene(data.scene.id)}
          className="inline-flex items-center gap-1 rounded bg-cyan-500 px-2 py-1 text-[10px] font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
        >
          <Plus className="h-3 w-3" />
          {t.memory.flowNextSceneButton}
          <ArrowRight className="h-2.5 w-2.5" />
        </button>
      </div>
    </div>
  );
});
