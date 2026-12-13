import { resolveShotPreview } from '../storyboard/shotDisplay';
import { AddImage } from '../common/AddImage';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { locksVideo } from '../../utils/publishing';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Position,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Film, Layers, Share2 } from 'lucide-react';
import type { LocalMediaFileEntry } from '../../db/localFolderService';
import { useTranslation } from '../../hooks/useTranslation';
import { getShotTakes, resolveEffectiveVaultItems } from '../../store/helpers';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ActivityShot, Activity, Persona, SocialPlatform, VaultItem } from '../../types/models';
import { formatDuration, formatShotCode } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { ChannelContentPackDrawer } from '../publishing/ChannelContentPackDrawer';
import { Button, Select, type SelectOption } from '../ui';

const CHANNELS: readonly SocialPlatform[] = ['tiktok', 'instagram', 'youtube', 'facebook'];

const CHANNEL_LABELS: Record<SocialPlatform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube Shorts',
  facebook: 'Facebook Reels',
};

interface EpisodeReferenceBoardProps {
  activity: Activity;
  persona: Persona;
  onOpenFolder: () => void;
  onFile: (shot: ActivityShot, file: File) => void;
  onEditRef: (id: string) => void;
  vaultItems: VaultItem[];
  files: LocalMediaFileEntry[];
  selectedShotId: string | null;
}

const NODE_BASE_STYLE = {
  width: 248,
  background: 'var(--color-zinc-900)',
  color: 'var(--color-zinc-100)',
  border: '1px solid var(--color-zinc-700)',
  borderRadius: 12,
  padding: 10,
  fontSize: 12,
  boxShadow: '0 8px 24px -8px rgba(0, 0, 0, 0.55)',
} as const;

const SELECTED_SHOT_NODE_STYLE = {
  ...NODE_BASE_STYLE,
  border: '1px solid var(--color-cyan-500)',
  boxShadow: '0 0 0 1px rgba(6, 182, 212, 0.35), 0 10px 28px -8px rgba(6, 182, 212, 0.25)',
} as const;

const DEFAULT_EDGE_OPTIONS = {
  style: { stroke: 'var(--color-cyan-500)', strokeWidth: 1.75 },
  animated: false,
} as const;

export const EpisodeReferenceBoard = memo(function EpisodeReferenceBoard({
  activity,
  persona,
  onOpenFolder,
  onFile,
  onEditRef,
  vaultItems,
  files,
  selectedShotId,
}: EpisodeReferenceBoardProps) {
  const { t } = useTranslation();
  const focusOutput = usePersonaStore((s) => s.focusOutput);
  const updateActivity = usePersonaStore((s) => s.updateActivity);
  const toggleRef = usePersonaStore((s) => s.toggleShotVaultItem);
  const toggleCharacter = usePersonaStore((s) => s.toggleShotCharacterSheet);
  const selectShot = usePersonaStore((s) => s.selectShot);

  const [platform, setPlatform] = useState<SocialPlatform | null>(null);

  const videoFiles = useMemo(() => files.filter((f) => f.kind === 'video'), [files]);

  const videoFileOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: '', label: t.studio.attachOutput },
      ...videoFiles.map((f) => ({
        value: f.relativePath,
        label: f.name,
      })),
    ],
    [t.studio.attachOutput, videoFiles],
  );

  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const handleOutputChange = useCallback(
    (relativePath: string) => {
      const file = videoFiles.find((f) => f.relativePath === relativePath);
      if (!relativePath && activity.productionStatus === 'ready' &&
          !Object.values(activity.publishing).some(locksVideo)) {
        setConfirmRemoval(true);
        return;
      }
      void updateActivity(activity.id, {
        outputVideo: file ? { relativePath: file.relativePath, fileName: file.name } : undefined,
      });
    },
    [videoFiles, updateActivity, activity],
  );

  const buildNodes = useCallback(
    (positions: Record<string, { x: number; y: number }>): Node[] => {
      const result: Node[] = [];

      vaultItems.forEach((item, i) => {
        const id = `ref-${item.id}`;
        result.push({
          id,
          type: 'input',
          sourcePosition: Position.Right,
          position: positions[id] ?? { x: 24, y: i * 164 },
          style: NODE_BASE_STYLE,
          data: {
            label: (
              <div className="space-y-2 text-left">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 truncate text-[11px] font-semibold text-zinc-100">
                    <Layers className="h-3 w-3 shrink-0 text-cyan-400" />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                    {t.vault.typeShortLabels[item.type]}
                  </span>
                </div>
                {item.referenceImageId ? (
                  <MediaImage
                    mediaId={item.referenceImageId}
                    alt={item.name}
                    className="h-24 w-full rounded-md border border-zinc-800 object-cover"
                  />
                ) : (
                  <AddImage name={item.name} className="h-16" onEdit={() => onEditRef(item.id)} />
                )}
              </div>
            ),
          },
        });
      });

      activity.shots.forEach((shot, i) => {
        const id = `shot-${shot.id}`;
        const { previewMediaId, remotePreviewUrl } = resolveShotPreview(shot);
        const takes = getShotTakes(shot);
        const hasRender = takes.some(
          (take) => take.mode === 'video' && (take.remoteMediaUrl || take.localMediaRelativePath),
        );
        const isSelected = selectedShotId === shot.id;

        result.push({
          id,
          sourcePosition: Position.Right,
          targetPosition: Position.Left,
          position: positions[id] ?? { x: 360, y: i * 210 },
          style: isSelected ? SELECTED_SHOT_NODE_STYLE : NODE_BASE_STYLE,
          data: {
            label: (
              <div className="space-y-2">
                <button
                  type="button"
                  className="nodrag w-full space-y-2 text-left"
                  onClick={() => selectShot(shot.id)}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-cyan-300">
                      {formatShotCode(i)}
                    </span>
                    <span className="font-mono-code text-[10px] text-amber-300">
                      {formatDuration(shot.durationSec)}
                    </span>
                  </div>
                  <p className="truncate text-xs font-semibold text-zinc-100">{shot.title}</p>
                  {previewMediaId ? (
                    <MediaImage
                      mediaId={previewMediaId}
                      alt={shot.title}
                      className="h-24 w-full rounded-md border border-zinc-800 object-cover"
                    />
                  ) : remotePreviewUrl ? (
                    <img
                      src={remotePreviewUrl}
                      alt={shot.title}
                      loading="lazy"
                      decoding="async"
                      className="h-24 w-full rounded-md object-cover"
                    />
                  ) : null}
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
                    {shot.action.trim() || t.studio.noActionYet}
                  </p>
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${hasRender
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                      }`}
                  >
                    {hasRender ? t.studio.render : takes.length ? t.studio.preview : t.studio.draft}
                  </span>
                </button>
                {!previewMediaId && !remotePreviewUrl && (
                  <AddImage name={shot.title} className="py-1.5" onFile={(file) => onFile(shot, file)} />
                )}
              </div>
            ),
          },
        });
      });

      result.push({
        id: 'output',
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        position: positions.output ?? { x: 720, y: 110 },
        style: NODE_BASE_STYLE,
        data: {
          label: (
            <div className="space-y-2.5 text-left">
              <div className="flex items-center gap-1.5">
                <Film className="h-3.5 w-3.5 text-emerald-400" />
                <strong className="text-xs font-semibold text-zinc-100">{t.studio.output}</strong>
              </div>
              <p className="truncate rounded bg-zinc-950 px-2 py-1 font-mono-code text-[10px] text-zinc-300">
                {activity.outputVideo?.fileName ?? t.studio.noOutput}
              </p>
              {videoFiles.length ? <Select
                size="xs"
                className="nodrag"
                menuClassName="nodrag nopan nowheel"
                aria-label={t.studio.attachOutput}
                value={activity.outputVideo?.relativePath ?? ''}
                onChange={handleOutputChange}
                options={videoFileOptions}
              /> : (
                <Button size="xs" variant="outline" className="nodrag" onClick={onOpenFolder}>
                  {t.localFolder.toolbarButton}
                </Button>
              )}
            </div>
          ),
        },
      });

      CHANNELS.forEach((channel, i) => {
        const { status, delivery } = activity.publishing[channel];
        result.push({
          id: channel,
          type: 'output',
          targetPosition: Position.Left,
          position: positions[channel] ?? { x: 1060, y: i * 116 },
          style: NODE_BASE_STYLE,
          data: {
            label: (
              <button
                type="button"
                className="nodrag flex w-full items-center justify-between gap-2 text-left"
                onClick={() => setPlatform(channel)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5 text-cyan-400" />
                  <strong className="text-xs font-semibold text-zinc-100">
                    {CHANNEL_LABELS[channel]}
                  </strong>
                </span>
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                  {delivery ? t.publishing[delivery] : t.publishing.statuses[status]}
                </span>
              </button>
            ),
          },
        });
      });

      return result;
    },
    [onEditRef, onFile, activity, vaultItems, videoFileOptions, videoFiles.length, selectedShotId, t, selectShot, handleOutputChange, onOpenFolder],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    buildNodes(activity.boardPositions ?? {}),
  );
  const nodesRef = useRef<Node[]>(nodes);
  nodesRef.current = nodes;

  // Sync node data/structure when activity or vault changes while preserving current dragged positions
  useEffect(() => {
    setNodes((current) => {
      const livePositions: Record<string, { x: number; y: number }> = {
        ...(activity.boardPositions ?? {}),
      };
      for (const n of current) {
        livePositions[n.id] = n.position;
      }
      return buildNodes(livePositions);
    });
  }, [buildNodes, activity.boardPositions, setNodes]);

  const edges = useMemo<Edge[]>(() => {
    const result: Edge[] = [];
    activity.shots.forEach((shot) => {
      for (const { id } of resolveEffectiveVaultItems(persona, activity, shot, vaultItems)) {
        result.push({
          id: `${id}-${shot.id}`,
          source: `ref-${id}`,
          target: `shot-${shot.id}`,
        });
      }
      result.push({
        id: `${shot.id}-output`,
        source: `shot-${shot.id}`,
        target: 'output',
      });
    });
    CHANNELS.forEach((channel) => {
      result.push({
        id: `output-${channel}`,
        source: 'output',
        target: channel,
      });
    });
    return result;
  }, [activity, persona, vaultItems]);

  const handleNodeDragStop = useCallback(
    (_: unknown, draggedNode: Node) => {
      const nextPositions: Record<string, { x: number; y: number }> = {
        ...(activity.boardPositions ?? {}),
      };
      for (const n of nodesRef.current) {
        nextPositions[n.id] = n.id === draggedNode.id ? draggedNode.position : n.position;
      }
      void updateActivity(activity.id, { boardPositions: nextPositions });
    },
    [activity.boardPositions, activity.id, updateActivity],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      const item = vaultItems.find((v) => `ref-${v.id}` === connection.source);
      const shot = activity.shots.find((s) => `shot-${s.id}` === connection.target);
      if (!item || !shot) return;
      if (item.type === 'character-sheet') {
        if (!shot.characterSheetIds.includes(item.id)) {
          void toggleCharacter(activity.id, shot.id, item.id);
        }
      } else if (!shot.vaultItemIds.includes(item.id)) {
        void toggleRef(activity.id, shot.id, item.id);
      }
    },
    [vaultItems, activity.id, activity.shots, toggleCharacter, toggleRef],
  );

  return (
    <div className="relative min-h-0 flex-1 bg-zinc-950" aria-label={t.studio.board}>
      <ReactFlow
        className="dark"
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.16, nodes: focusOutput ? [{ id: 'output' }] : undefined }}
        minZoom={0.3}
        maxZoom={1.5}
        nodesDraggable
        nodesConnectable
        onNodesChange={onNodesChange}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
      >
        <Background variant={BackgroundVariant.Dots} color="var(--color-zinc-800)" gap={20} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>

      <ConfirmDialog open={confirmRemoval} title={t.studio.output} description={t.publishing.removeOutput}
        onCancel={() => setConfirmRemoval(false)}
        onConfirm={() => {
          setConfirmRemoval(false);
          void updateActivity(activity.id, { outputVideo: undefined, productionStatus: 'post-production' });
        }}
      />
      <ChannelContentPackDrawer
        activity={activity}
        platform={platform}
        onClose={() => setPlatform(null)}
      />
    </div>
  );
});
