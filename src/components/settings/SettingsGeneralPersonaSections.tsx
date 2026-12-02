import { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Globe, LogOut, RotateCcw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { CopilotSettings, ImageCompilerTarget, VideoCompilerTarget } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import {
  areCopilotSettingsEqual,
  mergeCopilotSettingsPatch,
  normalizeCopilotSettings,
} from '../../utils/copilot/settings';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CopilotSettingsPanel } from '../copilot/CopilotSettingsPanel';
import {
  Button,
  FormField,
  Input,
  SegmentedControl,
  Select,
  Switch,
  type SegmentedOption,
  type SelectOption,
} from '../ui';

const IMAGE_COMPILER_TARGETS: ImageCompilerTarget[] = ['flux', 'midjourney', 'nano-banana'];
const VIDEO_COMPILER_TARGETS: VideoCompilerTarget[] = [
  'kling-3.0',
  'veo-3.1',
  'runway-gen-4.5',
  'wan-ltx',
];

export function SettingsGeneralSection() {
  const authUser = usePersonaStore((s) => s.authUser);
  const logout = usePersonaStore((s) => s.logout);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const setTeamModeEnabled = usePersonaStore((s) => s.setTeamModeEnabled);
  const { t, language, setLanguage } = useTranslation();

  const languageOptions = useMemo<SegmentedOption<'vi' | 'en'>[]>(
    () => [
      { value: 'vi', label: 'Tiếng Việt (VI)' },
      { value: 'en', label: 'English (EN)' },
    ],
    [],
  );

  return (
    <>
      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-cyan-400" />
          <h3 className="text-xs font-semibold text-zinc-100">{t.settings.languageHeading}</h3>
        </div>
        <p className="text-[11px] text-zinc-400">{t.settings.languageHint}</p>
        <SegmentedControl
          size="sm"
          variant="subtle"
          fullWidth
          value={language}
          onChange={(next) => void setLanguage(next)}
          options={languageOptions}
          ariaLabel={t.settings.languageHeading}
          className="sm:max-w-xs"
        />
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-semibold text-zinc-100">{t.settings.teamModeHeading}</h3>
          </div>
          <p className="mt-1 text-[11px] text-zinc-400">{t.settings.teamModeHint}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-zinc-300">
            {teamModeEnabled ? t.settings.teamModeEnabledLabel : t.settings.teamModeDisabledLabel}
          </span>
          <Switch
            checked={teamModeEnabled}
            onChange={(next) => void setTeamModeEnabled(next)}
            ariaLabel={t.settings.teamModeHeading}
          />
        </div>
      </section>

      {authUser && (
        <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
          <h3 className="text-xs font-semibold text-zinc-100">{t.settings.accountHeading}</h3>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {authUser.avatarUrl ? (
                <img
                  src={authUser.avatarUrl}
                  alt={authUser.name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full border border-zinc-700 object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-xs font-semibold text-zinc-200">
                  {authUser.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div>
                <p className="text-xs font-semibold text-zinc-100">{authUser.name}</p>
                <p className="text-[11px] text-zinc-400">{authUser.email}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                closeSettingsModal();
                void logout();
              }}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
              className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-red-500/50 hover:text-red-300"
            >
              {t.v3.auth.signOut}
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

export function SettingsPersonaSection() {
  const persona = usePersonaStore(selectActivePersona);
  const updatePersona = usePersonaStore((s) => s.updatePersona);
  const deletePersona = usePersonaStore((s) => s.deletePersona);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const { t } = useTranslation();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const imageCompilerOptions = useMemo<SelectOption<ImageCompilerTarget>[]>(
    () =>
      IMAGE_COMPILER_TARGETS.map((target) => ({
        value: target,
        label: COMPILER_METADATA[target].label,
      })),
    [],
  );

  const videoCompilerOptions = useMemo<SelectOption<VideoCompilerTarget>[]>(
    () =>
      VIDEO_COMPILER_TARGETS.map((target) => ({
        value: target,
        label: COMPILER_METADATA[target].label,
      })),
    [],
  );

  if (!persona) return null;

  return (
    <>
      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">{t.settings.personaProfileHeading}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={t.settings.personaNameLabel} compact>
            <Input
              type="text"
              size="md"
              value={persona.name}
              onChange={(e) => void updatePersona({ name: e.target.value })}
              className="bg-zinc-900"
            />
          </FormField>
          <FormField label={t.settings.personaNicheLabel} compact>
            <Input
              type="text"
              size="md"
              value={persona.niche}
              onChange={(e) => void updatePersona({ niche: e.target.value })}
              className="bg-zinc-900"
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">
          {t.settings.defaultCompilersHeading}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label={t.settings.defaultImageCompilerLabel} compact>
            <Select
              size="md"
              value={persona.defaultImageCompiler}
              onChange={(defaultImageCompiler) => void updatePersona({ defaultImageCompiler })}
              options={imageCompilerOptions}
              aria-label={t.settings.defaultImageCompilerLabel}
              triggerClassName="bg-zinc-900"
            />
          </FormField>
          <FormField label={t.settings.defaultVideoCompilerLabel} compact>
            <Select
              size="md"
              value={persona.defaultVideoCompiler}
              onChange={(defaultVideoCompiler) => void updatePersona({ defaultVideoCompiler })}
              options={videoCompilerOptions}
              aria-label={t.settings.defaultVideoCompilerLabel}
              triggerClassName="bg-zinc-900"
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-red-500/30 bg-red-950/15 p-4">
        <h3 className="text-xs font-semibold text-red-300">{t.settings.dangerZoneHeading}</h3>
        <p className="text-[11px] text-zinc-400">{t.settings.dangerZoneDesc}</p>
        <Button
          variant="danger-outline"
          size="sm"
          onClick={() => setConfirmDeleteOpen(true)}
          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
        >
          {t.topBar.deletePersonaConfirm}
        </Button>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={t.topBar.deletePersonaTitle}
        description={t.topBar.deletePersonaDesc(persona.name)}
        confirmLabel={t.topBar.deletePersonaConfirm}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          closeSettingsModal();
          void deletePersona(persona.id);
        }}
      />
    </>
  );
}

export function SettingsAiKeysSection() {
  const copilotSettings = usePersonaStore((s) => s.copilotSettings);
  const updateCopilotSettings = usePersonaStore((s) => s.updateCopilotSettings);
  const automationSecrets = usePersonaStore((s) => s.automationSecrets);
  const updateAutomationSecrets = usePersonaStore((s) => s.updateAutomationSecrets);
  const addToast = usePersonaStore((s) => s.addToast);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const { t } = useTranslation();
  const guide = t.settings.aiSetup;

  const [copilotDraft, setCopilotDraft] = useState<CopilotSettings>(() =>
    normalizeCopilotSettings(copilotSettings),
  );
  const [falKeyDraft, setFalKeyDraft] = useState(() => automationSecrets.falKey ?? '');
  const [replicateTokenDraft, setReplicateTokenDraft] = useState(
    () => automationSecrets.replicateToken ?? '',
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCopilotDraft(normalizeCopilotSettings(copilotSettings));
  }, [copilotSettings]);

  useEffect(() => {
    setFalKeyDraft(automationSecrets.falKey ?? '');
    setReplicateTokenDraft(automationSecrets.replicateToken ?? '');
  }, [automationSecrets.falKey, automationSecrets.replicateToken]);

  const hasChanges = useMemo(() => {
    const copilotChanged = !areCopilotSettingsEqual(copilotDraft, copilotSettings);
    const falChanged = falKeyDraft.trim() !== (automationSecrets.falKey ?? '').trim();
    const replicateChanged =
      replicateTokenDraft.trim() !== (automationSecrets.replicateToken ?? '').trim();
    return copilotChanged || falChanged || replicateChanged;
  }, [
    copilotDraft,
    copilotSettings,
    falKeyDraft,
    automationSecrets.falKey,
    replicateTokenDraft,
    automationSecrets.replicateToken,
  ]);

  const handleDiscard = () => {
    setCopilotDraft(normalizeCopilotSettings(copilotSettings));
    setFalKeyDraft(automationSecrets.falKey ?? '');
    setReplicateTokenDraft(automationSecrets.replicateToken ?? '');
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    try {
      const normalizedCopilot = normalizeCopilotSettings(copilotDraft, { trim: true });
      const trimmedFalKey = falKeyDraft.trim();
      const trimmedReplicateToken = replicateTokenDraft.trim();

      await updateCopilotSettings(normalizedCopilot);
      await updateAutomationSecrets({
        falKey: trimmedFalKey,
        replicateToken: trimmedReplicateToken,
      });

      setCopilotDraft(normalizedCopilot);
      setFalKeyDraft(trimmedFalKey);
      setReplicateTokenDraft(trimmedReplicateToken);
      addToast(t.settings.aiKeysSavedToast, 'success');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2.5 text-[11px] text-emerald-200/90">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>{t.settings.secretsSecurityNotice}</span>
      </div>

      <CopilotSettingsPanel
        settings={copilotDraft}
        onUpdate={(patch) => setCopilotDraft((prev) => mergeCopilotSettingsPatch(prev, patch))}
        controlled
      />

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">{t.settings.renderKeysHeading}</h3>
        <p id="render-key-help" className="text-xs leading-relaxed text-zinc-400">{guide.renderHint}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              id: 'fal-api-key',
              label: t.settings.falKeyLabel,
              value: falKeyDraft,
              saved: automationSecrets.falKey,
              onChange: setFalKeyDraft,
              url: 'https://fal.ai/dashboard/keys',
              linkLabel: guide.openFalKeys,
            },
            {
              id: 'replicate-api-token',
              label: t.settings.replicateTokenLabel,
              value: replicateTokenDraft,
              saved: automationSecrets.replicateToken,
              onChange: setReplicateTokenDraft,
              url: 'https://replicate.com/account/api-tokens',
              linkLabel: guide.openReplicateTokens,
            },
          ].map(({ id, label, value, saved, onChange, url, linkLabel }) => (
            <FormField key={id} label={label} htmlFor={id} compact>
              <Input
                id={id}
                aria-describedby="render-key-help"
                type="password"
                autoComplete="off"
                size="md"
                mono
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="bg-zinc-900"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-cyan-300 hover:underline">
                  {linkLabel}<ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
                {saved.trim() && value.trim() === saved.trim() && (
                  <span className="text-emerald-300">{guide.savedKey}</span>
                )}
              </div>
            </FormField>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3">
        <div className="space-y-1 text-xs text-zinc-400">
          <p aria-live="polite" className={hasChanges ? 'text-amber-300' : undefined}>
            {hasChanges ? t.settings.unsavedKeysHint : t.settings.keysUpToDateHint}
          </p>
          {!hasChanges && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p>{guide.tryCopilot}</p>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  closeSettingsModal();
                  void setActiveTab('copilot');
                }}
              >
                {t.topBar.copilotButton}
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={handleDiscard}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              {t.settings.discardKeyChangesButton}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            loading={isSaving}
            disabled={!hasChanges || isSaving}
            onClick={() => void handleConfirmSave()}
            leftIcon={<Check className="h-3.5 w-3.5" />}
          >
            {t.settings.confirmSaveKeysButton}
          </Button>
        </div>
      </div>
    </>
  );
}
