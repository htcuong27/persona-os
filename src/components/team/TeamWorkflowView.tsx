import { useCallback, useMemo, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { TEAM_ROLE_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveMember, usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, TeamMember, WorkflowStage } from '../../types/models';
import { getActivityWorkflowStage, getRolePermissions } from '../../utils/permissions';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Button, SegmentedControl } from '../ui';
import { TeamMemberModal } from './TeamMemberModal';
import { TeamPipelineBoard } from './TeamPipelineBoard';
import { TeamRosterPanel } from './TeamRosterPanel';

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

  const handleHandoffNoteChange = useCallback((activityId: string, note: string) => {
    setHandoffNotes((prev) => ({ ...prev, [activityId]: note }));
  }, []);

  const handleAssignOwner = useCallback(
    (activityId: string, stage: WorkflowStage, memberId?: string) => {
      void assignActivityStageOwner(activityId, stage, memberId);
    },
    [assignActivityStageOwner],
  );

  const handleHandoff = useCallback(
    (activityId: string, toStage: WorkflowStage) => {
      const note = handoffNotes[activityId] ?? '';
      void handoffActivityStage(activityId, toStage, note).then((ok) => {
        if (ok) {
          setHandoffNotes((prev) => ({ ...prev, [activityId]: '' }));
        }
      });
    },
    [handoffActivityStage, handoffNotes],
  );

  const handleSwitchMember = useCallback(
    (memberId: string) => {
      void setActiveMember(memberId);
    },
    [setActiveMember],
  );

  const handleEditMember = useCallback((member: TeamMember) => {
    setEditingMember(member);
    setMemberModalOpen(true);
  }, []);

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Users className="h-4 w-4 text-cyan-400" />
            {t.v3.team.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.v3.team.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={subTab}
            onChange={setSubTab}
            variant="subtle"
            size="sm"
            options={[
              { value: 'pipeline', label: t.v3.team.pipelineTab },
              { value: 'members', label: t.v3.team.membersTab(teamMembers.length) },
            ]}
          />

          <Button
            size="sm"
            variant="primary"
            disabled={!permissions.canManageTeam}
            onClick={() => {
              setEditingMember(null);
              setMemberModalOpen(true);
            }}
            title={!permissions.canManageTeam ? t.v3.team.adminOnlyHint : undefined}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            {t.v3.team.addMemberButton}
          </Button>
        </div>
      </div>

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
            <Button
              key={member.id}
              size="xs"
              variant={member.id === activeMember?.id ? 'accent-subtle' : 'outline'}
              onClick={() => handleSwitchMember(member.id)}
              className={
                member.id === activeMember?.id
                  ? ''
                  : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }
            >
              {member.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {subTab === 'pipeline' ? (
          <TeamPipelineBoard
            stageBuckets={stageBuckets}
            arcMap={arcMap}
            teamMembers={teamMembers}
            activeRole={activeRole}
            canManageTeam={permissions.canManageTeam}
            handoffNotes={handoffNotes}
            onHandoffNoteChange={handleHandoffNoteChange}
            onAssignOwner={handleAssignOwner}
            onHandoff={handleHandoff}
            onOpenStudio={openActivityInStudio}
          />
        ) : (
          <TeamRosterPanel
            teamMembers={teamMembers}
            activeMemberId={activeMember?.id}
            canManageTeam={permissions.canManageTeam}
            onSwitchMember={handleSwitchMember}
            onEditMember={handleEditMember}
            onDeleteMember={setDeletingMember}
          />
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
