import { Database, KeyRound, Settings, Sliders, UserCheck, Webhook, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import type { SettingsSection } from '../../store/types';
import { usePersonaStore } from '../../store/usePersonaStore';
import { IconButton, Modal } from '../ui';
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

  const activeSectionMeta = t.settings.sections[settingsModalSection];

  return (
    <Modal
      open={settingsModalOpen}
      onClose={closeSettingsModal}
      size="2xl"
      showCloseButton={false}
      ariaLabel={t.settings.modalTitle}
      className="h-[82vh] max-h-[760px] overflow-hidden rounded-xl"
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0! sm:flex-row"
    >
      <aside className="flex shrink-0 flex-col border-b border-zinc-800 bg-zinc-950/80 p-2.5 sm:w-52 sm:border-r sm:border-b-0 sm:p-3.5">
        <div className="mb-4 hidden items-center gap-2 px-2 sm:flex">
          <Settings className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-semibold tracking-tight text-zinc-100">
            {t.settings.modalTitle}
          </span>
        </div>

        <nav className="grid grid-cols-5 gap-1 sm:block sm:space-y-1">
          {SECTION_NAV.map(({ id, icon: Icon }) => {
            const active = settingsModalSection === id;
            const meta = t.settings.sections[id];
            return (
              <button
                key={id}
                type="button"
                aria-label={meta.label}
                aria-pressed={active}
                title={meta.label}
                onClick={() => openSettingsModal(id)}
                className={`flex min-h-9 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-[10px] font-medium leading-tight transition-colors sm:w-full sm:flex-row sm:justify-start sm:gap-2.5 sm:px-2.5 sm:text-left sm:text-xs ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-400' : 'text-zinc-500'}`}
                />
                <span className="sm:truncate">{meta.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden border-t border-zinc-800/80 pt-3 sm:block">
          <p className="px-2 text-[10px] leading-relaxed text-zinc-500">
            {t.settings.modalSubtitle}
          </p>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-zinc-900/95">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">{activeSectionMeta.label}</h2>
            <p className="mt-0.5 text-xs text-zinc-400">{activeSectionMeta.description}</p>
          </div>
          <IconButton
            aria-label={t.common.close}
            variant="ghost"
            size="sm"
            onClick={closeSettingsModal}
            icon={<X className="h-4 w-4" />}
          />
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {settingsModalSection === 'general' && <SettingsGeneralSection />}
          {settingsModalSection === 'persona' && <SettingsPersonaSection />}
          {settingsModalSection === 'ai-keys' && <SettingsAiKeysSection />}
          {settingsModalSection === 'webhooks' && <SettingsWebhooksSection />}
          {settingsModalSection === 'data' && <SettingsDataSection />}
        </div>
      </div>
    </Modal>
  );
}
