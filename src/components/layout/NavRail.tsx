import {
  CalendarClock,
  Clapperboard,
  Settings,
  Share2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { RouteLink, getTabDefaultPath, navigateTo, useRouterLocation } from '../../router';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { WorkspaceTab } from '../../types/models';
import { PersonaSwitcher } from './PersonaSwitcher';

const CORE_NAV_ITEMS: Array<{
  tab: WorkspaceTab;
  icon: typeof UserCheck;
}> = [
  { tab: 'vault', icon: UserCheck },
  { tab: 'planner', icon: CalendarClock },
  { tab: 'studio', icon: Clapperboard },
  { tab: 'publishing', icon: Share2 },
];

export function NavRail() {
  const activeTab = usePersonaStore((s) => s.activeTab);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const location = useRouterLocation();
  const { t } = useTranslation();

  const navItems = teamModeEnabled
    ? [...CORE_NAV_ITEMS, { tab: 'team' as const, icon: Users }]
    : CORE_NAV_ITEMS;

  return (
    <aside className="flex w-48 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-900/70 p-2.5">
      <PersonaSwitcher />

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {navItems.map(({ tab, icon: Icon }) => {
          const to = getTabDefaultPath(tab);
          const isCurrentPath =
            location.pathname === to ||
            location.pathname.startsWith(`${to}/`) ||
            (tab === 'vault' && location.pathname === '/memory');
          const isActive =
            isCurrentPath &&
            (activeTab === tab || (tab === 'vault' && activeTab === 'memory'));
          const meta = t.nav[tab];
          return (
            <RouteLink
              key={tab}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              onNavigate={() => {
                navigateTo(to);
                void setActiveTab(tab);
              }}
              title={meta.description}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                isActive
                  ? 'border-cyan-500/40 bg-cyan-500/12 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-cyan-400' : 'text-zinc-500'
                }`}
              />
              <span className="truncate text-xs font-medium">{meta.label}</span>
            </RouteLink>
          );
        })}
      </nav>

      <div className="mt-2 border-t border-zinc-800/80 pt-2">
        <button
          type="button"
          onClick={() => openSettingsModal('general')}
          title={t.settings.navButtonDesc}
          className="flex w-full items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-left text-zinc-400 transition-colors hover:border-zinc-800 hover:bg-zinc-900 hover:text-zinc-100"
        >
          <Settings className="h-4 w-4 shrink-0 text-zinc-500" />
          <span className="truncate text-xs font-medium">{t.settings.navButtonLabel}</span>
        </button>
      </div>
    </aside>
  );
}
