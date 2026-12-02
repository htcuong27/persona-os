import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  STORY_ARC_COLORS,
  STORY_ARC_COLOR_STYLES,
  TEAM_ROLES,
} from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import type { StoryArcColor, TeamMember, TeamRole } from '../../types/models';
import type { TeamMemberInput } from '../../store/types';
import { Button, FormField, Input, Modal } from '../ui';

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
  const formId = useId();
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

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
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
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={editingMember ? t.v3.team.editMemberTitle : t.v3.team.newMemberTitle}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary" disabled={!name.trim()}>
            {editingMember ? t.common.save : t.common.create}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSave(e)} className="space-y-4">
        <FormField label={t.v3.team.nameLabel}>
          <Input
            type="text"
            size="md"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.v3.team.namePlaceholder}
            autoFocus
          />
        </FormField>

        <FormField label={`${t.v3.team.emailLabel} (${t.common.optional})`}>
          <Input
            type="email"
            size="md"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@studio.ai"
          />
        </FormField>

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
                    ? 'border-cyan-500 bg-cyan-500/12 text-zinc-100'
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
                aria-label={color}
              >
                <span className={`h-4 w-4 rounded-full ${STORY_ARC_COLOR_STYLES[color].dot}`} />
              </button>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
