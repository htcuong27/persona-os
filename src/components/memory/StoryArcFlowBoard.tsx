import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowRight,
  Clapperboard,
  GitBranch,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  Activity,
  StoryArc,
  StoryArcGraphEdge,
  StoryArcGraphNode,
  VaultItem,
} from '../../types/models';
import { getTodayDateString } from '../../utils/format';
import { createId } from '../../utils/id';
import { ImageLightbox } from '../common/ImageLightbox';
import { MediaImage } from '../common/MediaImage';

interface SceneNodeData extends Record<string, unknown> {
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

type SceneFlowNodeType = Node<SceneNodeData, 'scene'>;

function SceneFlowNode({ data }: NodeProps<SceneFlowNodeType>) {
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
}

const NODE_TYPES = {
  scene: SceneFlowNode,
};

interface StoryArcFlowBoardProps {
  arc: StoryArc;
  arcActivities: Activity[];
}

export function StoryArcFlowBoard({ arc, arcActivities }: StoryArcFlowBoardProps) {
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const updateStoryArc = usePersonaStore((s) => s.updateStoryArc);
  const addActivity = usePersonaStore((s) => s.addActivity);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [lightboxMedia, setLightboxMedia] = useState<{ mediaId: string; alt: string } | null>(null);

  const vaultMap = useMemo(() => new Map(vaultItems.map((v) => [v.id, v])), [vaultItems]);
  const activityIdSet = useMemo(() => new Set(arcActivities.map((a) => a.id)), [arcActivities]);

  const storedNodes = useMemo(() => arc.graphNodes ?? [], [arc.graphNodes]);
  const storedEdges = useMemo(() => arc.graphEdges ?? [], [arc.graphEdges]);

  const persistGraph = useCallback(
    (nextNodes: StoryArcGraphNode[], nextEdges: StoryArcGraphEdge[]) => {
      void updateStoryArc(arc.id, {
        graphNodes: nextNodes,
        graphEdges: nextEdges,
      });
    },
    [arc.id, updateStoryArc],
  );

  const handleUpdateScene = useCallback(
    (nodeId: string, patch: Partial<StoryArcGraphNode>) => {
      const nextNodes = storedNodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n));
      persistGraph(nextNodes, storedEdges);
    },
    [storedNodes, storedEdges, persistGraph],
  );

  const handleAddNextScene = useCallback(
    (fromNodeId: string) => {
      const source = storedNodes.find((n) => n.id === fromNodeId);
      if (!source) return;

      const outgoingCount = storedEdges.filter((e) => e.source === fromNodeId).length;
      const newNode: StoryArcGraphNode = {
        id: createId('scene'),
        title: t.memory.flowDefaultNextScene(source.title || t.memory.flowDefaultFirstScene),
        note: '',
        x: source.x + 350,
        y: source.y + outgoingCount * 220,
        vaultItemIds: [...source.vaultItemIds],
      };
      const newEdge: StoryArcGraphEdge = {
        id: createId('edge'),
        source: source.id,
        target: newNode.id,
      };
      persistGraph([...storedNodes, newNode], [...storedEdges, newEdge]);
    },
    [storedNodes, storedEdges, persistGraph, t],
  );

  const handleDeleteScene = useCallback(
    (nodeId: string) => {
      const nextNodes = storedNodes.filter((n) => n.id !== nodeId);
      const nextEdges = storedEdges.filter((e) => e.source !== nodeId && e.target !== nodeId);
      persistGraph(nextNodes, nextEdges);
    },
    [storedNodes, storedEdges, persistGraph],
  );

  const handleOpenOrCreateActivity = useCallback(
    (nodeId: string) => {
      const node = storedNodes.find((n) => n.id === nodeId);
      if (!node) return;
      if (node.activityId && activityIdSet.has(node.activityId)) {
        openActivityInStudio(node.activityId);
        return;
      }

      void (async () => {
        const created = await addActivity({
          date: getTodayDateString(),
          timeSlot: '10:00',
          title: node.title.trim() || t.memory.flowDefaultFirstScene,
          summary: node.note?.trim() || undefined,
          storyArcId: arc.id,
          attachedVaultItemIds: [...node.vaultItemIds],
          continuityNote: node.note?.trim() || '',
        });
        if (!created) return;
        const nextNodes = storedNodes.map((n) =>
          n.id === nodeId ? { ...n, activityId: created.id } : n,
        );
        persistGraph(nextNodes, storedEdges);
        addToast(t.memory.flowActivityCreatedToast(created.title), 'success');
        openActivityInStudio(created.id);
      })();
    },
    [
      storedNodes,
      storedEdges,
      activityIdSet,
      openActivityInStudio,
      addActivity,
      arc.id,
      persistGraph,
      addToast,
      t,
    ],
  );

  const handleZoomMedia = useCallback((mediaId: string, alt: string) => {
    setLightboxMedia({ mediaId, alt });
  }, []);

  const flowNodes = useMemo<SceneFlowNodeType[]>(
    () =>
      storedNodes.map((scene) => ({
        id: scene.id,
        type: 'scene',
        position: { x: scene.x, y: scene.y },
        data: {
          scene,
          vaultMap,
          vaultItems,
          hasLinkedActivity: Boolean(scene.activityId && activityIdSet.has(scene.activityId)),
          onUpdateScene: handleUpdateScene,
          onAddNextScene: handleAddNextScene,
          onDeleteScene: handleDeleteScene,
          onOpenOrCreateActivity: handleOpenOrCreateActivity,
          onZoomMedia: handleZoomMedia,
        },
      })),
    [
      storedNodes,
      vaultMap,
      vaultItems,
      activityIdSet,
      handleUpdateScene,
      handleAddNextScene,
      handleDeleteScene,
      handleOpenOrCreateActivity,
      handleZoomMedia,
    ],
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      storedEdges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        animated: true,
        style: { stroke: '#22d3ee', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#22d3ee' },
      })),
    [storedEdges],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<SceneFlowNodeType>(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(flowEdges);

  useEffect(() => {
    setNodes(flowNodes);
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const alreadyExists = storedEdges.some(
        (e) => e.source === connection.source && e.target === connection.target,
      );
      if (alreadyExists) return;

      const newEdge: StoryArcGraphEdge = {
        id: createId('edge'),
        source: connection.source,
        target: connection.target,
      };
      setEdges((eds) => addEdge(connection, eds));
      persistGraph(storedNodes, [...storedEdges, newEdge]);
    },
    [storedNodes, storedEdges, persistGraph, setEdges],
  );

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: SceneFlowNodeType) => {
      const nextNodes = storedNodes.map((n) =>
        n.id === draggedNode.id
          ? {
              ...n,
              x: Math.round(draggedNode.position.x),
              y: Math.round(draggedNode.position.y),
            }
          : n,
      );
      persistGraph(nextNodes, storedEdges);
    },
    [storedNodes, storedEdges, persistGraph],
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      const deletedIds = new Set(deletedEdges.map((e) => e.id));
      persistGraph(
        storedNodes,
        storedEdges.filter((e) => !deletedIds.has(e.id)),
      );
    },
    [storedNodes, storedEdges, persistGraph],
  );

  const handleAddStandaloneNode = () => {
    const rightmostX = storedNodes.reduce((max, n) => Math.max(max, n.x), -310);
    const newNode: StoryArcGraphNode = {
      id: createId('scene'),
      title: t.memory.flowDefaultFirstScene,
      note: '',
      x: storedNodes.length === 0 ? 40 : rightmostX + 350,
      y: 60,
      vaultItemIds: [],
    };
    persistGraph([...storedNodes, newNode], storedEdges);
  };

  const handleSeedFromActivities = () => {
    if (arcActivities.length === 0) return;
    const seededNodes: StoryArcGraphNode[] = arcActivities.map((act, idx) => ({
      id: createId('scene'),
      title: act.title,
      note: act.continuityNote || act.summary || '',
      x: 40 + idx * 350,
      y: 60,
      vaultItemIds: [...act.attachedVaultItemIds],
      activityId: act.id,
    }));
    const seededEdges: StoryArcGraphEdge[] = [];
    for (let i = 0; i < seededNodes.length - 1; i += 1) {
      seededEdges.push({
        id: createId('edge'),
        source: seededNodes[i].id,
        target: seededNodes[i + 1].id,
      });
    }
    persistGraph(seededNodes, seededEdges);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-900/60 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
          <span className="text-xs font-semibold text-zinc-100">{arc.title}</span>
          <span className="hidden text-[11px] text-zinc-500 md:inline">
            · {t.memory.flowDragHint}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {storedNodes.length === 0 && arcActivities.length > 0 && (
            <button
              type="button"
              onClick={handleSeedFromActivities}
              className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
            >
              <Sparkles className="h-3 w-3" />
              {t.memory.flowSeedFromActivities} ({arcActivities.length})
            </button>
          )}
          <button
            type="button"
            onClick={handleAddStandaloneNode}
            className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.memory.flowAddSceneNode}
          </button>
        </div>
      </div>

      <div className="relative h-[520px] w-full bg-zinc-950">
        {storedNodes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <GitBranch className="mb-3 h-8 w-8 text-zinc-700" />
            <p className="max-w-md text-xs leading-relaxed text-zinc-400">
              {t.memory.flowEmptyHint}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleAddStandaloneNode}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.memory.flowAddSceneNode}
              </button>
              {arcActivities.length > 0 && (
                <button
                  type="button"
                  onClick={handleSeedFromActivities}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                  {t.memory.flowSeedFromActivities} ({arcActivities.length})
                </button>
              )}
            </div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onNodeDragStop={handleNodeDragStop}
            onEdgesDelete={handleEdgesDelete}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#27272a" gap={20} size={1} />
            <Controls className="!border-zinc-800 !bg-zinc-900" />
            <MiniMap
              nodeColor="#06b6d4"
              maskColor="rgba(9, 9, 11, 0.75)"
              className="!border-zinc-800 !bg-zinc-900"
            />
          </ReactFlow>
        )}
      </div>

      <ImageLightbox
        open={Boolean(lightboxMedia)}
        mediaId={lightboxMedia?.mediaId}
        alt={lightboxMedia?.alt ?? ''}
        onClose={() => setLightboxMedia(null)}
      />
    </div>
  );
}
