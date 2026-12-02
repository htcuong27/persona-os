import { useEffect } from 'react';
import { Database, KeyRound, Settings, Sliders, UserCheck, Webhook, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { SettingsSection } from '../../store/types';
import { usePersonaStore } from '../../store/usePersonaStore';
import { SettingsDataSection } from './SettingsDataSection';
import {
  SettingsAiKeysSection,
  SettingsGeneralSection,
  SettingsPersonaSection,
} from './SettingsGeneralPersonaSections';
import { SettingsWebhooksSection } from './SettingsWebhooksSection';

const SECTION_NAV: Array<{ id: SettingsSection; icon: typeof Sliders }> = [
  { id: 'general', icon: Sliders },
  { id: 'persona', icon: UserCheck },
  { id: 'ai-keys', icon: KeyRound },
  { id: 'webhooks', icon: Webhook },
  { id: 'data', icon: Database },
];

export function SettingsModal() {
  const settingsModalOpen = usePersonaStore((s) => s.settingsModalOpen);
  const settingsModalSection = usePersonaStore((s) => s.settingsModalSection);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const { t } = useTranslation();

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

  const activeSectionMeta = t.settings.sections[settingsModalSection];

  return (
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
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-400' : 'text-zinc-500'}`}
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
            {settingsModalSection === 'general' && <SettingsGeneralSection />}
            {settingsModalSection === 'persona' && <SettingsPersonaSection />}
            {settingsModalSection === 'ai-keys' && <SettingsAiKeysSection />}
            {settingsModalSection === 'webhooks' && <SettingsWebhooksSection />}
            {settingsModalSection === 'data' && <SettingsDataSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
