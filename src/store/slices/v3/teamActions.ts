import { db } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import type { StageHandoffLog, TeamMember } from '../../../types/models';
import { createId } from '../../../utils/id';
import {
  canRoleOperateStage,
  getActivityWorkflowStage,
  getDefaultStatusForStage,
} from '../../../utils/permissions';
import { META_ACTIVE_MEMBER } from '../../helpers';
import type { SliceCreator, V3Slice } from '../../types';

type TeamSlicePart = Pick<
  V3Slice,
  | 'teamMembers'
  | 'activeMemberId'
  | 'setActiveMember'
  | 'addTeamMember'
  | 'updateTeamMember'
  | 'deleteTeamMember'
  | 'assignActivityStageOwner'
  | 'handoffActivityStage'
>;

export const createTeamSlicePart: SliceCreator<TeamSlicePart> = (set, get) => ({
  teamMembers: [],
  activeMemberId: null,

  setActiveMember: async (memberId) => {
    const member = get().teamMembers.find((m) => m.id === memberId);
    if (!member) return;
    set({ activeMemberId: memberId });
    await db.meta.put({ key: META_ACTIVE_MEMBER, value: memberId });
    get().addToast(getTranslations(get().language).v3.toastSwitchedRole(member.name), 'info');
  },

  addTeamMember: async (input) => {
    const trimmedName = input.name.trim();
    if (!trimmedName) return;
    const now = Date.now();
    const member: TeamMember = {
      id: createId('member'),
      name: trimmedName,
      email: input.email?.trim() || undefined,
      role: input.role,
      avatarColor: input.avatarColor,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await db.teamMembers.put(member);
    const shouldSetActive = !get().activeMemberId;
    if (shouldSetActive) {
      await db.meta.put({ key: META_ACTIVE_MEMBER, value: member.id });
    }

    set((state) => ({
      teamMembers: [...state.teamMembers, member],
      activeMemberId: shouldSetActive ? member.id : state.activeMemberId,
    }));

    get().addToast(getTranslations(get().language).v3.toastAddedMember(member.name), 'success');
  },

  updateTeamMember: async (memberId, patch) => {
    const existing = get().teamMembers.find((m) => m.id === memberId);
    if (!existing) return;

    const updated: TeamMember = {
      ...existing,
      ...patch,
      name: patch.name !== undefined ? patch.name.trim() || existing.name : existing.name,
      email: patch.email !== undefined ? patch.email.trim() || undefined : existing.email,
      updatedAt: Date.now(),
    };

    await db.teamMembers.put(updated);
    set((state) => ({
      teamMembers: state.teamMembers.map((m) => (m.id === memberId ? updated : m)),
    }));
  },

  deleteTeamMember: async (memberId) => {
    const target = get().teamMembers.find((m) => m.id === memberId);
    if (!target) return;

    await db.teamMembers.delete(memberId);
    const remaining = get().teamMembers.filter((m) => m.id !== memberId);
    const nextActiveId =
      get().activeMemberId === memberId ? (remaining[0]?.id ?? null) : get().activeMemberId;

    if (nextActiveId) {
      await db.meta.put({ key: META_ACTIVE_MEMBER, value: nextActiveId });
    } else {
      await db.meta.delete(META_ACTIVE_MEMBER);
    }

    set({
      teamMembers: remaining,
      activeMemberId: nextActiveId,
    });

    get().addToast(getTranslations(get().language).v3.toastDeletedMember(target.name), 'info');
  },

  assignActivityStageOwner: async (activityId, stage, memberId) => {
    const existing = get().activities.find((a) => a.id === activityId);
    if (!existing) return;

    const nextAssignees = { ...(existing.stageAssignees ?? {}) };
    if (memberId) {
      nextAssignees[stage] = memberId;
    } else {
      delete nextAssignees[stage];
    }

    await get().updateActivity(activityId, { stageAssignees: nextAssignees });
  },

  handoffActivityStage: async (activityId, toStage, note) => {
    const { activities, teamMembers, activeMemberId, language } = get();
    const existing = activities.find((a) => a.id === activityId);
    if (!existing) return false;

    const fromStage = getActivityWorkflowStage(existing);
    if (fromStage === toStage) return false;

    const activeMember = teamMembers.find((m) => m.id === activeMemberId);
    const activeRole = activeMember?.role ?? 'admin';
    const t = getTranslations(language);

    if (!canRoleOperateStage(activeRole, fromStage)) {
      get().addToast(t.v3.toastPermissionDenied, 'error');
      return false;
    }

    const logEntry: StageHandoffLog = {
      id: createId('handoff'),
      fromStage,
      toStage,
      actorName: activeMember?.name ?? 'Admin',
      actorRole: activeRole,
      note: note?.trim() || undefined,
      createdAt: Date.now(),
    };

    const nextStatus = getDefaultStatusForStage(toStage);
    await get().updateActivity(activityId, {
      workflowStage: toStage,
      productionStatus: nextStatus,
      handoffLogs: [logEntry, ...(existing.handoffLogs ?? [])],
    });

    get().addToast(
      t.v3.toastHandoffSuccess(existing.title, t.v3.stages[toStage]),
      'success',
    );
    return true;
  },
});
