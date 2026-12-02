import { memo, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Clapperboard, GripVertical, Lock } from 'lucide-react';
import { DND_TEAM_ACTIVITY } from '../../constants/dnd';
import {
  STORY_ARC_COLOR_STYLES,
  WORKFLOW_STAGES,
  WORKFLOW_STAGE_STYLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { Activity, StoryArc, TeamMember, TeamRole, WorkflowStage } from '../../types/models';
import {
  canRoleOperateStage,
  getNextWorkflowStage,
  getPrevWorkflowStage,
} from '../../utils/permissions';
import { Button, IconButton, Input, Select, type SelectOption } from '../ui';

interface TeamPipelineBoardProps {
  stageBuckets: Record<WorkflowStage, Activity[]>;
  arcMap: Map<string, StoryArc>;
  teamMembers: TeamMember[];
  activeRole: TeamRole;
  canManageTeam: boolean;
  handoffNotes: Record<string, string>;
  onHandoffNoteChange: (activityId: string, note: string) => void;
  onAssignOwner: (activityId: string, stage: WorkflowStage, memberId?: string) => void;
  onHandoff: (activityId: string, toStage: WorkflowStage) => void;
  onOpenStudio: (activityId: string) => void;
}

export const TeamPipelineBoard = memo(function TeamPipelineBoard({
  stageBuckets,
  arcMap,
  teamMembers,
  activeRole,
  canManageTeam,
  handoffNotes,
  onHandoffNoteChange,
  onAssignOwner,
  onHandoff,
  onOpenStudio,
}: TeamPipelineBoardProps) {
  const { t } = useTranslation();
  const [dragOverStage, setDragOverStage] = useState<WorkflowStage | null>(null);

  const memberOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: '', label: t.v3.team.unassigned },
      ...teamMembers.map((m) => ({
        value: m.id,
        label: `${m.name} (${t.v3.roles[m.role]})`,
      })),
    ],
    [t.v3.roles, t.v3.team.unassigned, teamMembers],
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {WORKFLOW_STAGES.map((stage) => {
        const items = stageBuckets[stage];
        const stageStyle = WORKFLOW_STAGE_STYLES[stage];
        const canOperate = canRoleOperateStage(activeRole, stage);
        const nextStage = getNextWorkflowStage(stage);
        const prevStage = getPrevWorkflowStage(stage);
        const isDragOver = dragOverStage === stage;

        return (
          <section
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverStage !== stage) setDragOverStage(stage);
            }}
            onDragLeave={() => {
              if (dragOverStage === stage) setDragOverStage(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverStage(null);
              const raw = e.dataTransfer.getData(DND_TEAM_ACTIVITY);
              if (!raw) return;
              try {
                const parsed: unknown = JSON.parse(raw);
                if (typeof parsed !== 'object' || parsed === null) return;
                const rec = parsed as Record<string, unknown>;
                if (
                  typeof rec.id === 'string' &&
                  typeof rec.fromStage === 'string' &&
                  rec.fromStage !== stage
                ) {
                  onHandoff(rec.id, stage);
                }
              } catch {
                // ignore malformed drag payload
              }
            }}
            className={`flex min-h-[420px] flex-col rounded-xl border transition-colors ${stageStyle.headerBorder} ${
              isDragOver
                ? 'border-cyan-400 bg-cyan-500/8'
                : 'border-zinc-800/90 bg-zinc-900/40'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className={`text-xs font-semibold ${stageStyle.accent}`}>
                    {t.v3.stages[stage]}
                  </h2>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono-code text-[10px] text-zinc-400">
                    {items.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-zinc-500">
                  {t.v3.stageDescriptions[stage]}
                </p>
              </div>
              {!canOperate && (
                <span
                  title={t.v3.team.readOnlyStageHint}
                  className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-500"
                >
                  <Lock className="h-3 w-3" />
                  {t.v3.team.readOnlyBadge}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-3 p-3">
              {items.length === 0 ? (
                <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-800 text-xs text-zinc-600">
                  {t.v3.team.emptyStage}
                </div>
              ) : (
                items.map((act) => {
                  const arc = act.storyArcId ? arcMap.get(act.storyArcId) : undefined;
                  const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;
                  const assignedId = act.stageAssignees?.[stage] ?? '';
                  const lastLog = act.handoffLogs?.[0];

                  return (
                    <article
                      key={act.id}
                      draggable={canOperate}
                      onDragStart={(e) => {
                        if (!canOperate) return;
                        e.dataTransfer.setData(
                          DND_TEAM_ACTIVITY,
                          JSON.stringify({ id: act.id, fromStage: stage }),
                        );
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      className={`space-y-2.5 rounded-lg border border-zinc-800 bg-zinc-950/90 p-3 ${
                        canOperate ? 'cursor-grab active:cursor-grabbing' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 font-mono-code text-[10px] text-zinc-500">
                            {canOperate && <GripVertical className="h-3 w-3 text-zinc-600" />}
                            {act.date} · {act.timeSlot}
                          </span>
                          <h3 className="mt-0.5 text-xs font-semibold text-zinc-100">
                            {act.title}
                          </h3>
                        </div>
                        <IconButton
                          aria-label={t.planner.openStudio}
                          title={t.planner.openStudio}
                          variant="outline"
                          size="xs"
                          onClick={() => onOpenStudio(act.id)}
                          icon={<Clapperboard className="h-3.5 w-3.5" />}
                          className="bg-transparent hover:border-cyan-500/40 hover:text-cyan-300"
                        />
                      </div>

                      {arc && arcStyle && (
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                        >
                          {arc.title}
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-zinc-500">
                          {t.v3.team.assigneeLabel}:
                        </span>
                        <Select
                          size="xs"
                          align="end"
                          menuMinWidth={190}
                          className="min-w-0 flex-1"
                          aria-label={t.v3.team.assigneeLabel}
                          value={assignedId}
                          disabled={!canOperate && !canManageTeam}
                          onChange={(memberId) =>
                            onAssignOwner(act.id, stage, memberId || undefined)
                          }
                          options={memberOptions}
                          triggerClassName="bg-zinc-900 text-zinc-200"
                        />
                      </div>

                      {canOperate && (
                        <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
                          <Input
                            type="text"
                            size="xs"
                            value={handoffNotes[act.id] ?? ''}
                            onChange={(e) => onHandoffNoteChange(act.id, e.target.value)}
                            placeholder={t.v3.team.handoffNotePlaceholder}
                            className="h-6 bg-zinc-900/70 text-zinc-200"
                          />
                          <div className="flex items-center justify-between gap-1.5">
                            {prevStage ? (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => onHandoff(act.id, prevStage)}
                                leftIcon={<ArrowLeft className="h-3 w-3" />}
                                className="h-6 bg-zinc-900 px-2 text-[10px] text-zinc-400"
                              >
                                {t.v3.stages[prevStage]}
                              </Button>
                            ) : (
                              <span />
                            )}

                            {nextStage && (
                              <Button
                                variant="primary"
                                size="xs"
                                onClick={() => onHandoff(act.id, nextStage)}
                                rightIcon={<ArrowRight className="h-3 w-3" />}
                                className="h-6 px-2.5 text-[10px]"
                              >
                                {t.v3.team.handoffTo(t.v3.stages[nextStage])}
                              </Button>
                            )}
                          </div>
                        </div>
                      )}

                      {lastLog && (
                        <div className="rounded bg-zinc-900/80 px-2 py-1.5 text-[10px] text-zinc-500">
                          <span className="font-medium text-zinc-300">{lastLog.actorName}</span>{' '}
                          {t.v3.stages[lastLog.fromStage]} → {t.v3.stages[lastLog.toStage]}
                          {lastLog.note ? `: "${lastLog.note}"` : ''}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
});
