import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clapperboard,
  Lock,
  Pencil,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  STORY_ARC_COLOR_STYLES,
  TEAM_ROLES,
  TEAM_ROLE_STYLES,
  WORKFLOW_STAGES,
  WORKFLOW_STAGE_STYLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveMember, usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, TeamMember, WorkflowStage } from '../../types/models';
import {
  canRoleOperateStage,
  getActivityWorkflowStage,
  getNextWorkflowStage,
  getPrevWorkflowStage,
  getRolePermissions,
} from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { TeamMemberModal } from './TeamMemberModal';

type TeamSubTab = 'pipeline' | 'members';

export function TeamWorkflowView() {
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const teamMembers = usePersonaStore((s) => s.teamMembers);
  const activeMember = usePersonaStore(selectActiveMember);
  const setActiveMember = usePersonaStore((s) => s.setActiveMember);
  const addTeamMember = usePersonaStore((s) => s.addTeamMember);
  const updateTeamMember = usePersonaStore((s) => s.updateTeamMember);
  const deleteTeamMember = usePersonaStore((s) => s.deleteTeamMember);
  const assignActivityStageOwner = usePersonaStore((s) => s.assignActivityStageOwner);
  const handoffActivityStage = usePersonaStore((s) => s.handoffActivityStage);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const { t } = useTranslation();

  const [subTab, setSubTab] = useState<TeamSubTab>('pipeline');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<TeamMember | null>(null);
  const [handoffNotes, setHandoffNotes] = useState<Record<string, string>>({});

  const activeRole = activeMember?.role ?? 'admin';
  const permissions = useMemo(() => getRolePermissions(activeRole), [activeRole]);
  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const stageBuckets = useMemo(() => {
    const map: Record<WorkflowStage, Activity[]> = {
      script: [],
      'gen-ai': [],
      publishing: [],
    };
    for (const activity of activities) {
      const stage = getActivityWorkflowStage(activity);
      map[stage].push(activity);
    }
    return map;
  }, [activities]);

  const handleHandoff = async (activityId: string, toStage: WorkflowStage) => {
    const note = handoffNotes[activityId] ?? '';
    const ok = await handoffActivityStage(activityId, toStage, note);
    if (ok) {
      setHandoffNotes((prev) => ({ ...prev, [activityId]: '' }));
    }
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Users className="h-4 w-4 text-indigo-400" />
            {t.v3.team.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.v3.team.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSubTab('pipeline')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                subTab === 'pipeline'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.v3.team.pipelineTab}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('members')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                subTab === 'members'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.v3.team.membersTab(teamMembers.length)}
            </button>
          </div>

          <button
            type="button"
            disabled={!permissions.canManageTeam}
            onClick={() => {
              setEditingMember(null);
              setMemberModalOpen(true);
            }}
            title={!permissions.canManageTeam ? t.v3.team.adminOnlyHint : undefined}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.v3.team.addMemberButton}
          </button>
        </div>
      </div>

      {/* Active Operator Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/60 bg-zinc-900/30 px-6 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-500">{t.v3.team.actingAsLabel}:</span>
          <span className="font-medium text-zinc-100">{activeMember?.name ?? 'Admin'}</span>
          <span
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${TEAM_ROLE_STYLES[activeRole]}`}
          >
            {t.v3.roles[activeRole]}
          </span>
          <span className="text-[11px] text-zinc-500">· {t.v3.roleDescriptions[activeRole]}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {teamMembers.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => void setActiveMember(member.id)}
              className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                member.id === activeMember?.id
                  ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              {member.name}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {subTab === 'pipeline' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {WORKFLOW_STAGES.map((stage) => {
              const items = stageBuckets[stage];
              const stageStyle = WORKFLOW_STAGE_STYLES[stage];
              const canOperate = canRoleOperateStage(activeRole, stage);
              const nextStage = getNextWorkflowStage(stage);
              const prevStage = getPrevWorkflowStage(stage);

              return (
                <section
                  key={stage}
                  className={`flex min-h-[420px] flex-col rounded-xl border border-zinc-800/90 bg-zinc-900/40 ${stageStyle.headerBorder}`}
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
                            className="space-y-2.5 rounded-lg border border-zinc-800 bg-zinc-950/90 p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-mono-code text-[10px] text-zinc-500">
                                  {act.date} · {act.timeSlot}
                                </span>
                                <h3 className="mt-0.5 text-xs font-semibold text-zinc-100">
                                  {act.title}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => openActivityInStudio(act.id)}
                                title={t.planner.openStudio}
                                className="rounded border border-zinc-800 p-1 text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300"
                              >
                                <Clapperboard className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {arc && arcStyle && (
                              <span
                                className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                              >
                                {arc.title}
                              </span>
                            )}

                            {/* Assignee Picker */}
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-zinc-500">
                                {t.v3.team.assigneeLabel}:
                              </span>
                              <select
                                value={assignedId}
                                disabled={!canOperate && !permissions.canManageTeam}
                                onChange={(e) =>
                                  void assignActivityStageOwner(
                                    act.id,
                                    stage,
                                    e.target.value || undefined,
                                  )
                                }
                                className="min-w-0 flex-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                              >
                                <option value="">{t.v3.team.unassigned}</option>
                                {teamMembers.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({t.v3.roles[m.role]})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Handoff Controls */}
                            {canOperate && (
                              <div className="space-y-1.5 border-t border-zinc-800/80 pt-2">
                                <input
                                  type="text"
                                  value={handoffNotes[act.id] ?? ''}
                                  onChange={(e) =>
                                    setHandoffNotes((prev) => ({
                                      ...prev,
                                      [act.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={t.v3.team.handoffNotePlaceholder}
                                  className="w-full rounded border border-zinc-800 bg-zinc-900/70 px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                                />
                                <div className="flex items-center justify-between gap-1.5">
                                  {prevStage ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleHandoff(act.id, prevStage)}
                                      className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] font-medium text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                                    >
                                      <ArrowLeft className="h-3 w-3" />
                                      {t.v3.stages[prevStage]}
                                    </button>
                                  ) : (
                                    <span />
                                  )}

                                  {nextStage && (
                                    <button
                                      type="button"
                                      onClick={() => void handleHandoff(act.id, nextStage)}
                                      className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-indigo-500"
                                    >
                                      {t.v3.team.handoffTo(t.v3.stages[nextStage])}
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Latest Handoff Log */}
                            {lastLog && (
                              <div className="rounded bg-zinc-900/80 px-2 py-1.5 text-[10px] text-zinc-500">
                                <span className="font-medium text-zinc-300">
                                  {lastLog.actorName}
                                </span>{' '}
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
        ) : (
          <div className="space-y-6">
            {/* Roster Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {teamMembers.map((member) => {
                const isCurrent = member.id === activeMember?.id;
                const dotColor = STORY_ARC_COLOR_STYLES[member.avatarColor].dot;
                return (
                  <div
                    key={member.id}
                    className={`rounded-xl border p-4 ${
                      isCurrent
                        ? 'border-indigo-500/50 bg-indigo-500/8'
                        : 'border-zinc-800 bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-zinc-950 ${dotColor}`}
                        >
                          {member.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-zinc-100">{member.name}</p>
                          {member.email && (
                            <p className="text-[11px] text-zinc-500">{member.email}</p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${TEAM_ROLE_STYLES[member.role]}`}
                      >
                        {t.v3.roles[member.role]}
                      </span>
                    </div>

                    <p className="mt-2.5 text-[11px] text-zinc-400">
                      {t.v3.roleDescriptions[member.role]}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                      <button
                        type="button"
                        onClick={() => void setActiveMember(member.id)}
                        disabled={isCurrent}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          isCurrent
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-200'
                        }`}
                      >
                        <UserCheck className="h-3 w-3" />
                        {isCurrent ? t.v3.team.activeBadge : t.v3.team.switchToMember}
                      </button>

                      {permissions.canManageTeam && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMember(member);
                              setMemberModalOpen(true);
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={teamMembers.length <= 1}
                            onClick={() => setDeletingMember(member)}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-red-400 disabled:opacity-30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Permission Matrix */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <Shield className="h-3.5 w-3.5 text-indigo-400" />
                {t.v3.team.permissionMatrixTitle}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-[11px] text-zinc-500">
                      <th className="py-2 pr-4">{t.v3.team.roleLabel}</th>
                      <th className="px-3 py-2 text-center">{t.v3.stages.script}</th>
                      <th className="px-3 py-2 text-center">{t.v3.stages['gen-ai']}</th>
                      <th className="px-3 py-2 text-center">{t.v3.stages.publishing}</th>
                      <th className="px-3 py-2 text-center">{t.v3.team.colCopilot}</th>
                      <th className="px-3 py-2 text-center">{t.v3.team.colAdmin}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {TEAM_ROLES.map((role) => {
                      const p = getRolePermissions(role);
                      const cell = (ok: boolean) =>
                        ok ? (
                          <Check className="mx-auto h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <span className="text-zinc-700">—</span>
                        );
                      return (
                        <tr key={role}>
                          <td className="py-2.5 pr-4">
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${TEAM_ROLE_STYLES[role]}`}
                            >
                              {t.v3.roles[role]}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">{cell(p.canEditScriptStage)}</td>
                          <td className="px-3 py-2.5 text-center">{cell(p.canEditGenAiStage)}</td>
                          <td className="px-3 py-2.5 text-center">
                            {cell(p.canEditPublishingStage)}
                          </td>
                          <td className="px-3 py-2.5 text-center">{cell(p.canUseCopilot)}</td>
                          <td className="px-3 py-2.5 text-center">{cell(p.canManageTeam)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      <TeamMemberModal
        open={memberModalOpen}
        editingMember={editingMember}
        onClose={() => setMemberModalOpen(false)}
        onSubmit={async (input) => {
          if (editingMember) {
            await updateTeamMember(editingMember.id, input);
          } else {
            await addTeamMember(input);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingMember)}
        title={t.v3.team.deleteMemberTitle}
        description={deletingMember ? t.v3.team.deleteMemberDesc(deletingMember.name) : ''}
        confirmLabel={t.common.delete}
        onCancel={() => setDeletingMember(null)}
        onConfirm={() => {
          if (deletingMember) {
            void deleteTeamMember(deletingMember.id);
          }
          setDeletingMember(null);
        }}
      />
    </main>
  );
}
