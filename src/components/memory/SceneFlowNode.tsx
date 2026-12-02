import { memo, useState } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { ArrowRight, Clapperboard, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { StoryArcGraphNode, VaultItem } from '../../types/models';
import { MediaImage } from '../common/MediaImage';
import { Button, IconButton, Input, Textarea } from '../ui';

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

      <div className="border-b border-zinc-800/90 bg-zinc-950/70 p-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
            Reference ({attachedItems.length})
          </span>
          <div className="nodrag flex items-center gap-1">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setPickerOpen((prev) => !prev)}
              leftIcon={<ImagePlus className="h-3 w-3" />}
              className="h-6 border-zinc-700/80 bg-zinc-900 px-1.5 text-[10px] text-cyan-300 hover:border-cyan-500/60"
            >
              {t.memory.flowAttachRefButton}
            </Button>
            <IconButton
              aria-label={t.memory.flowDeleteNode}
              title={t.memory.flowDeleteNode}
              variant="ghost"
              size="xs"
              onClick={() => data.onDeleteScene(data.scene.id)}
              icon={<Trash2 className="h-3 w-3" />}
              className="h-5 w-5 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
            />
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
                  aria-label={t.common.remove}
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

      <div className="nodrag space-y-2 p-2.5">
        <Input
          type="text"
          size="xs"
          value={data.scene.title}
          onChange={(e) => data.onUpdateScene(data.scene.id, { title: e.target.value })}
          placeholder={t.memory.flowSceneTitlePlaceholder}
          className="nodrag h-7 font-semibold placeholder-zinc-500"
        />
        <Textarea
          rows={2}
          size="sm"
          value={data.scene.note ?? ''}
          onChange={(e) => data.onUpdateScene(data.scene.id, { note: e.target.value })}
          placeholder={t.memory.flowSceneNotePlaceholder}
          className="nodrag nowheel px-2 py-1 text-[11px] leading-relaxed text-zinc-300"
        />
      </div>

      <div className="nodrag flex items-center justify-between gap-1.5 border-t border-zinc-800/80 px-2.5 py-2">
        <Button
          variant="outline"
          size="xs"
          onClick={() => data.onOpenOrCreateActivity(data.scene.id)}
          leftIcon={<Clapperboard className="h-3 w-3" />}
          className="h-6 border-zinc-700/80 px-2 text-[10px] text-zinc-200 hover:border-cyan-500/50 hover:text-cyan-300"
        >
          {data.hasLinkedActivity ? t.memory.flowOpenStudio : t.memory.flowCreateActivity}
        </Button>

        <Button
          variant="primary"
          size="xs"
          onClick={() => data.onAddNextScene(data.scene.id)}
          leftIcon={<Plus className="h-3 w-3" />}
          rightIcon={<ArrowRight className="h-2.5 w-2.5" />}
          className="h-6 px-2 text-[10px]"
        >
          {t.memory.flowNextSceneButton}
        </Button>
      </div>
    </div>
  );
});
