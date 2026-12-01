import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Cloud,
  Copy,
  Database,
  Download,
  FolderOpen,
  Globe,
  KeyRound,
  LogOut,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { useLocalMediaFolder } from '../../hooks/useLocalMediaFolder';
import { useTranslation } from '../../hooks/useTranslation';
import type { SettingsSection } from '../../store/types';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { ImageCompilerTarget, VideoCompilerTarget } from '../../types/models';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';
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

const SECTION_NAV: Array<{ id: SettingsSection; icon: typeof Sliders }> = [
  { id: 'general', icon: Sliders },
  { id: 'persona', icon: UserCheck },
  { id: 'ai-keys', icon: KeyRound },
  { id: 'webhooks', icon: Webhook },
  { id: 'data', icon: Database },
];

export function SettingsModal() {
  const persona = usePersonaStore(selectActivePersona);
  const authUser = usePersonaStore((s) => s.authUser);
  const logout = usePersonaStore((s) => s.logout);
  const settingsModalOpen = usePersonaStore((s) => s.settingsModalOpen);
  const settingsModalSection = usePersonaStore((s) => s.settingsModalSection);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const setTeamModeEnabled = usePersonaStore((s) => s.setTeamModeEnabled);
  const updatePersona = usePersonaStore((s) => s.updatePersona);
  const deletePersona = usePersonaStore((s) => s.deletePersona);
  const copilotSettings = usePersonaStore((s) => s.copilotSettings);
  const updateCopilotSettings = usePersonaStore((s) => s.updateCopilotSettings);
  const automationSecrets = usePersonaStore((s) => s.automationSecrets);
  const updateAutomationSecrets = usePersonaStore((s) => s.updateAutomationSecrets);
  const webhookBridge = usePersonaStore((s) => s.webhookBridge);
  const updateWebhookBridge = usePersonaStore((s) => s.updateWebhookBridge);
  const testWebhookBridgeNow = usePersonaStore((s) => s.testWebhookBridgeNow);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const cloudSyncConfig = usePersonaStore((s) => s.cloudSyncConfig);
  const cloudSyncStatus = usePersonaStore((s) => s.cloudSyncStatus);
  const setCloudSyncModalOpen = usePersonaStore((s) => s.setCloudSyncModalOpen);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const routineTemplates = usePersonaStore((s) => s.routineTemplates);
  const teamMembers = usePersonaStore((s) => s.teamMembers);
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const automationRules = usePersonaStore((s) => s.automationRules);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t, language, setLanguage } = useTranslation();

  const localFolder = useLocalMediaFolder(persona?.id ?? null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!settingsModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSettingsModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsModalOpen, closeSettingsModal]);

  if (!settingsModalOpen) return null;

  const callbackUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/callback`
      : '/api/webhooks/callback';

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast(t.automation.toasts.copied(label), 'success');
    } catch {
      addToast(t.automation.toasts.clipboardDenied, 'error');
    }
  };

  const handleExport = async () => {
    if (!persona) return;
    try {
      const { exportPersonaToJson } = await import('../../utils/exportImport');
      const fileName = await exportPersonaToJson(persona, vaultItems, activities, {
        storyArcs,
        continuityEntries,
        routineTemplates,
        teamMembers,
        automationConfig: automationConfig ?? undefined,
        automationRules,
        webhookBridge: webhookBridge ?? undefined,
      });
      addToast(t.topBar.exportedToast(fileName), 'success');
    } catch {
      addToast(t.topBar.exportFailed, 'error');
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { parseAndPreparePersonaImport } = await import('../../utils/exportImport');
      const bundle = await parseAndPreparePersonaImport(file);
      await importPersonaPayload(
        bundle.persona,
        bundle.vaultItems,
        bundle.activities,
        bundle.mediaRecords,
        {
          storyArcs: bundle.storyArcs,
          continuityEntries: bundle.continuityEntries,
          routineTemplates: bundle.routineTemplates,
          teamMembers: bundle.teamMembers,
          automationConfig: bundle.automationConfig,
          automationRules: bundle.automationRules,
          webhookBridge: bundle.webhookBridge,
        },
      );
      closeSettingsModal();
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.importFailed, 'error');
    }
  };

  const handleDownloadN8n = () => {
    if (!persona) return;
    const file = downloadN8nWorkflowBlueprint(persona, automationSecrets.inboundCallbackToken);
    addToast(t.automation.toasts.downloaded(file), 'success');
  };

  const activeSectionMeta = t.settings.sections[settingsModalSection];

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        onClick={closeSettingsModal}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.settings.modalTitle}
          onClick={(e) => e.stopPropagation()}
          className="flex h-[82vh] max-h-[760px] w-full max-w-4xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl"
        >
          {/* Left Settings Sidebar */}
          <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950/80 p-3.5">
            <div className="mb-4 flex items-center gap-2 px-2">
              <Settings className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-semibold tracking-tight text-zinc-100">
                {t.settings.modalTitle}
              </span>
            </div>

            <nav className="space-y-1">
              {SECTION_NAV.map(({ id, icon: Icon }) => {
                const active = settingsModalSection === id;
                const meta = t.settings.sections[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openSettingsModal(id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-cyan-400' : 'text-zinc-500'
                      }`}
                    />
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-auto border-t border-zinc-800/80 pt-3">
              <p className="px-2 text-[10px] leading-relaxed text-zinc-500">
                {t.settings.modalSubtitle}
              </p>
            </div>
          </aside>

          {/* Right Settings Content */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-900/95">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-6 py-4">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">{activeSectionMeta.label}</h2>
                <p className="mt-0.5 text-xs text-zinc-400">{activeSectionMeta.description}</p>
              </div>
              <button
                type="button"
                onClick={closeSettingsModal}
                aria-label={t.common.close}
                className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {settingsModalSection === 'general' && (
                <>
                  <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-cyan-400" />
                      <h3 className="text-xs font-semibold text-zinc-100">
                        {t.settings.languageHeading}
                      </h3>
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
                        <h3 className="text-xs font-semibold text-zinc-100">
                          {t.settings.teamModeHeading}
                        </h3>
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
                      {teamModeEnabled
                        ? t.settings.teamModeEnabledLabel
                        : t.settings.teamModeDisabledLabel}
                    </button>
                  </section>

                  {authUser && (
                    <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                      <h3 className="text-xs font-semibold text-zinc-100">
                        {t.settings.accountHeading}
                      </h3>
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
              )}

              {settingsModalSection === 'persona' && persona && (
                <>
                  <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <h3 className="text-xs font-semibold text-zinc-100">
                      {t.settings.personaProfileHeading}
                    </h3>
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
                        <span className="text-zinc-400">
                          {t.settings.defaultImageCompilerLabel}
                        </span>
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
                        <span className="text-zinc-400">
                          {t.settings.defaultVideoCompilerLabel}
                        </span>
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
                    <h3 className="text-xs font-semibold text-red-300">
                      {t.settings.dangerZoneHeading}
                    </h3>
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
                </>
              )}

              {settingsModalSection === 'ai-keys' && (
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
                    <h3 className="text-xs font-semibold text-zinc-100">
                      {t.settings.renderKeysHeading}
                    </h3>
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
                          onChange={(e) =>
                            void updateAutomationSecrets({ replicateToken: e.target.value })
                          }
                          placeholder="r8_..."
                          className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                        />
                      </label>
                    </div>
                  </section>
                </>
              )}

              {settingsModalSection === 'webhooks' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                    <div className="flex items-center gap-2 text-xs text-zinc-300">
                      <Webhook className="h-4 w-4 text-cyan-400" />
                      <span className="font-medium">{t.automation.webhooks.bridgeHeading}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void testWebhookBridgeNow()}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                      >
                        <Send className="h-3 w-3 text-cyan-400" />
                        {t.automation.webhooks.testPingButton}
                      </button>
                      <button
                        type="button"
                        onClick={() => void syncInboundWebhookEventsNow()}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                      >
                        <RefreshCw className="h-3 w-3 text-emerald-400" />
                        {t.automation.webhooks.syncEventsButton}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadN8n}
                        className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-cyan-400"
                      >
                        <Download className="h-3 w-3" />
                        {t.automation.webhooks.exportN8nButton}
                      </button>
                    </div>
                  </div>

                  <section className="grid grid-cols-1 gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 md:grid-cols-2">
                    <label className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.outboundRenderLabel}
                      </span>
                      <input
                        type="url"
                        value={webhookBridge?.outboundRenderUrl ?? ''}
                        onChange={(e) =>
                          void updateWebhookBridge({ outboundRenderUrl: e.target.value })
                        }
                        placeholder="https://your-r2-site.com/api/webhook/gpt-image"
                        className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.outboundVideoRenderLabel}
                      </span>
                      <input
                        type="url"
                        value={webhookBridge?.outboundVideoRenderUrl ?? ''}
                        onChange={(e) =>
                          void updateWebhookBridge({ outboundVideoRenderUrl: e.target.value })
                        }
                        placeholder="https://your-r2-site.com/api/webhook/meta-ai-video"
                        className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.outboundPublishLabel}
                      </span>
                      <input
                        type="url"
                        value={webhookBridge?.outboundPublishUrl ?? ''}
                        onChange={(e) =>
                          void updateWebhookBridge({ outboundPublishUrl: e.target.value })
                        }
                        placeholder="https://n8n.your-domain.com/webhook/persona-os-publish"
                        className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </label>

                    <div className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.inboundCallbackUrlLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          readOnly
                          value={callbackUrl}
                          className="w-full rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-2 font-mono-code text-[11px] text-zinc-300"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopy(callbackUrl, 'Callback URL')}
                          className="rounded-md border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 hover:bg-zinc-800"
                          title={t.common.copy}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <label className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.signingSecretLabel}
                      </span>
                      <input
                        type="password"
                        value={automationSecrets.webhookSigningSecret ?? ''}
                        onChange={(e) =>
                          void updateAutomationSecrets({ webhookSigningSecret: e.target.value })
                        }
                        placeholder="whsec_..."
                        className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 text-xs">
                      <span className="text-zinc-400">
                        {t.automation.webhooks.inboundTokenLabel}
                      </span>
                      <input
                        type="password"
                        value={automationSecrets.inboundCallbackToken ?? ''}
                        onChange={(e) =>
                          void updateAutomationSecrets({ inboundCallbackToken: e.target.value })
                        }
                        placeholder="cb_..."
                        className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </label>
                  </section>
                </>
              )}

              {settingsModalSection === 'data' && (
                <>
                  <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4 text-cyan-400" />
                        <h3 className="text-xs font-semibold text-zinc-100">
                          {t.settings.cloudSyncHeading}
                        </h3>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            cloudSyncStatus === 'syncing'
                              ? 'animate-pulse bg-amber-400'
                              : cloudSyncStatus === 'error'
                                ? 'bg-red-400'
                                : cloudSyncConfig.mode === 'remote'
                                  ? 'bg-emerald-400'
                                  : 'bg-zinc-600'
                          }`}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {cloudSyncConfig.mode === 'local'
                          ? t.v3.sync.topBarLocal
                          : cloudSyncConfig.autoPushEnabled
                            ? t.v3.sync.topBarAutoPush
                            : t.v3.sync.topBarRemote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        closeSettingsModal();
                        setCloudSyncModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25"
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      {t.settings.openCloudSyncButton}
                    </button>
                  </section>

                  <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <div>
                      <h3 className="text-xs font-semibold text-zinc-100">
                        {t.settings.backupHeading}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{t.settings.backupDesc}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {persona && (
                        <button
                          type="button"
                          onClick={() => void handleExport()}
                          className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {t.topBar.export}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {t.topBar.import}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={(e) => void handleImport(e)}
                        className="hidden"
                      />
                    </div>
                  </section>

                  <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-emerald-400" />
                      <h3 className="text-xs font-semibold text-zinc-100">
                        {t.settings.localFolderHeading}
                      </h3>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      {localFolder.folderName
                        ? t.settings.localFolderConnected(
                            localFolder.folderName,
                            localFolder.files.length,
                          )
                        : t.settings.localFolderDisconnected}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void localFolder.connectDirectory()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        {localFolder.folderName
                          ? t.localFolder.changeButton
                          : t.localFolder.connectButton}
                      </button>
                      {localFolder.folderName && (
                        <button
                          type="button"
                          onClick={() => void localFolder.disconnect()}
                          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-red-500/40 hover:text-red-300"
                        >
                          {t.localFolder.disconnectButton}
                        </button>
                      )}
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {persona && (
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
      )}
    </>
  );
}
