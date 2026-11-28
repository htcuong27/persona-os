import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  STORY_ARC_COLORS,
  STORY_ARC_COLOR_STYLES,
  TEAM_ROLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { StoryArcColor, TeamMember, TeamRole } from '../../types/models';
import type { TeamMemberInput } from '../../store/types';

interface TeamMemberModalProps {
  open: boolean;
  editingMember: TeamMember | null;
  onClose: () => void;
  onSubmit: (input: TeamMemberInput) => Promise<void>;
}

export function TeamMemberModal({
  open,
  editingMember,
  onClose,
  onSubmit,
}: TeamMemberModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('script');
  const [avatarColor, setAvatarColor] = useState<StoryArcColor>('indigo');

  useEffect(() => {
    if (!open) return;
    if (editingMember) {
      setName(editingMember.name);
      setEmail(editingMember.email ?? '');
      setRole(editingMember.role);
      setAvatarColor(editingMember.avatarColor);
    } else {
      setName('');
      setEmail('');
      setRole('script');
      setAvatarColor('amber');
    }
  }, [open, editingMember]);

  if (!open) return null;

  const handleSave = async () => {
    if (!name.trim()) return;
    await onSubmit({
      name: name.trim(),
      email: email.trim() || undefined,
      role,
      avatarColor,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-100">
            {editingMember ? t.v3.team.editMemberTitle : t.v3.team.newMemberTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.v3.team.nameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.v3.team.namePlaceholder}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.v3.team.emailLabel}{' '}
              <span className="text-zinc-500">({t.common.optional})</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@studio.ai"
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.v3.team.roleLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TEAM_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    role === r
                      ? 'border-indigo-500 bg-indigo-500/12 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-xs font-semibold">{t.v3.roles[r]}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">
                    {t.v3.roleDescriptions[r]}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              {t.v3.team.colorLabel}
            </label>
            <div className="flex items-center gap-2">
              {STORY_ARC_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                    avatarColor === color
                      ? 'scale-110 border-white'
                      : 'border-zinc-700 opacity-75 hover:opacity-100'
                  }`}
                >
                  <span className={`h-4 w-4 rounded-full ${STORY_ARC_COLOR_STYLES[color].dot}`} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => void handleSave()}
            className="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            {editingMember ? t.common.save : t.common.create}
          </button>
        </div>
      </div>
    </div>
  );
}
