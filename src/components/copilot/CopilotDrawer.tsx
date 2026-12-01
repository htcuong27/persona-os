import { useEffect } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CopilotSuggestionKind, WorkspaceTab } from '../../types/models';
import { CopilotView } from './CopilotView';

function resolveDefaultKind(activeTab: WorkspaceTab): CopilotSuggestionKind {
  if (activeTab === 'planner') return 'daily-plan';
  if (activeTab === 'publishing') return 'content-pack';
  return 'episode-script';
}

export function CopilotDrawer() {
  const copilotDrawerOpen = usePersonaStore((s) => s.copilotDrawerOpen);
  const setCopilotDrawerOpen = usePersonaStore((s) => s.setCopilotDrawerOpen);
  const activeTab = usePersonaStore((s) => s.activeTab);
  const { t } = useTranslation();

  useEffect(() => {
    if (!copilotDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCopilotDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [copilotDrawerOpen, setCopilotDrawerOpen]);

  if (!copilotDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.v3.copilot.heading}
      onClick={() => setCopilotDrawerOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl"
      >
        <CopilotView
          compact
          defaultKind={resolveDefaultKind(activeTab)}
          onClose={() => setCopilotDrawerOpen(false)}
        />
      </div>
    </div>
  );
}
