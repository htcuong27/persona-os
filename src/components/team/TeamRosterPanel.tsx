import { memo } from 'react';
import { Check, Pencil, Shield, Trash2, UserCheck } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES, TEAM_ROLES, TEAM_ROLE_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { TeamMember } from '../../types/models';
import { getRolePermissions } from '../../utils/permissions';

interface TeamRosterPanelProps {
  teamMembers: TeamMember[];
  activeMemberId?: string;
  canManageTeam: boolean;
  onSwitchMember: (memberId: string) => void;
  onEditMember: (member: TeamMember) => void;
  onDeleteMember: (member: TeamMember) => void;
}

export const TeamRosterPanel = memo(function TeamRosterPanel({
  teamMembers,
  activeMemberId,
  canManageTeam,
  onSwitchMember,
  onEditMember,
  onDeleteMember,
}: TeamRosterPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {teamMembers.map((member) => {
          const isCurrent = member.id === activeMemberId;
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
                  onClick={() => onSwitchMember(member.id)}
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

                {canManageTeam && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditMember(member)}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={teamMembers.length <= 1}
                      onClick={() => onDeleteMember(member)}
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
                    <td className="px-3 py-2.5 text-center">{cell(p.canEditPublishingStage)}</td>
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
  );
});
