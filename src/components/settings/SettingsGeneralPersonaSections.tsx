import { useState } from 'react';
import { Globe, LogOut, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { ImageCompilerTarget, VideoCompilerTarget } from '../../types/models';
import { COMPILER_METADATA } from '../../utils/compilers';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CopilotSettingsPanel } from '../copilot/CopilotSettingsPanel';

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

  return (
    <>
      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-cyan-400" />
          <h3 className="text-xs font-semibold text-zinc-100">{t.settings.languageHeading}</h3>
        </div>
        <p className="text-[11px] text-zinc-400">{t.settings.languageHint}</p>
        <div className="grid grid-cols-2 gap-2 sm:max-w-xs">
          {(
            [
              { id: 'vi', label: 'Tiếng Việt (VI)' },
              { id: 'en', label: 'English (EN)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => void setLanguage(opt.id)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                language === opt.id
                  ? 'border-cyan-500 bg-cyan-500/20 text-cyan-100'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-semibold text-zinc-100">{t.settings.teamModeHeading}</h3>
          </div>
          <p className="mt-1 text-[11px] text-zinc-400">{t.settings.teamModeHint}</p>
        </div>
        <button
          type="button"
          onClick={() => void setTeamModeEnabled(!teamModeEnabled)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            teamModeEnabled
              ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
              : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
          }`}
        >
          {teamModeEnabled ? t.settings.teamModeEnabledLabel : t.settings.teamModeDisabledLabel}
        </button>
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

            <button
              type="button"
              onClick={() => {
                closeSettingsModal();
                void logout();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-red-500/50 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.v3.auth.signOut}
            </button>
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

  if (!persona) return null;

  return (
    <>
      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">{t.settings.personaProfileHeading}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.personaNameLabel}</span>
            <input
              type="text"
              value={persona.name}
              onChange={(e) => void updatePersona({ name: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.personaNicheLabel}</span>
            <input
              type="text"
              value={persona.niche}
              onChange={(e) => void updatePersona({ niche: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            />
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">
          {t.settings.defaultCompilersHeading}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.defaultImageCompilerLabel}</span>
            <select
              value={persona.defaultImageCompiler}
              onChange={(e) =>
                void updatePersona({
                  defaultImageCompiler: e.target.value as ImageCompilerTarget,
                })
              }
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            >
              {IMAGE_COMPILER_TARGETS.map((target) => (
                <option key={target} value={target}>
                  {COMPILER_METADATA[target].label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.defaultVideoCompilerLabel}</span>
            <select
              value={persona.defaultVideoCompiler}
              onChange={(e) =>
                void updatePersona({
                  defaultVideoCompiler: e.target.value as VideoCompilerTarget,
                })
              }
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            >
              {VIDEO_COMPILER_TARGETS.map((target) => (
                <option key={target} value={target}>
                  {COMPILER_METADATA[target].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-red-500/30 bg-red-950/15 p-4">
        <h3 className="text-xs font-semibold text-red-300">{t.settings.dangerZoneHeading}</h3>
        <p className="text-[11px] text-zinc-400">{t.settings.dangerZoneDesc}</p>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/25"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t.topBar.deletePersonaConfirm}
        </button>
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
  const { t } = useTranslation();

  return (
    <>
      <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2.5 text-[11px] text-emerald-200/90">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>{t.settings.secretsSecurityNotice}</span>
      </div>

      <CopilotSettingsPanel
        settings={copilotSettings}
        onUpdate={(patch) => void updateCopilotSettings(patch)}
      />

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <h3 className="text-xs font-semibold text-zinc-100">{t.settings.renderKeysHeading}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.falKeyLabel}</span>
            <input
              type="password"
              value={automationSecrets.falKey ?? ''}
              onChange={(e) => void updateAutomationSecrets({ falKey: e.target.value })}
              placeholder="fal_..."
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-zinc-400">{t.settings.replicateTokenLabel}</span>
            <input
              type="password"
              value={automationSecrets.replicateToken ?? ''}
              onChange={(e) => void updateAutomationSecrets({ replicateToken: e.target.value })}
              placeholder="r8_..."
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
            />
          </label>
        </div>
      </section>
    </>
  );
}
