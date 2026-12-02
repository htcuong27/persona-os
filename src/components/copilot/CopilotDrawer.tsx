import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { CopilotSuggestionKind, WorkspaceTab } from '../../types/models';
import { Drawer } from '../ui';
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

  return (
    <Drawer
      open={copilotDrawerOpen}
      onClose={() => setCopilotDrawerOpen(false)}
      size="xl"
      ariaLabel={t.v3.copilot.heading}
    >
      <CopilotView
        compact
        defaultKind={resolveDefaultKind(activeTab)}
        onClose={() => setCopilotDrawerOpen(false)}
      />
    </Drawer>
  );
}
