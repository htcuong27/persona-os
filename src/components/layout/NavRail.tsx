import {
  CalendarClock,
  Clapperboard,
  Settings,
  Share2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { RouteLink, buildPath, getTabDefaultPath, useRouterLocation } from '../../router';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { WorkspaceTab } from '../../types/models';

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
  const activityId = usePersonaStore((s) => s.activeActivityId);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);
  const location = useRouterLocation();
  const { t } = useTranslation();

  const navItems = teamModeEnabled
    ? [...CORE_NAV_ITEMS, { tab: 'team' as const, icon: Users }]
    : CORE_NAV_ITEMS;

  return (
    <aside className="flex shrink-0 items-stretch border-zinc-800 bg-zinc-900 px-1.5 max-md:order-last max-md:border-t max-md:pb-[max(.25rem,env(safe-area-inset-bottom))] md:border-b md:px-3 xl:h-full">
      <nav aria-label="Workspace" className="flex min-w-0 flex-1 items-stretch gap-1 md:justify-center">
        {navItems.map(({ tab, icon: Icon }) => {
          const base = getTabDefaultPath(tab);
          const to = tab === 'publishing' && activeTab === 'studio' && activityId
            ? buildPath({ kind: 'publishing', activityId }) : base;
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
              aria-label={meta.label}
              title={meta.label}
              className={`flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 py-1.5 transition-colors duration-150 md:min-h-0 md:flex-none md:flex-row md:gap-2 md:border-t-0 md:border-b-2 md:px-3.5 md:py-2.5 ${
                isActive
                  ? 'border-cyan-500 text-cyan-300'
                  : 'border-transparent text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100'
              }`}
            >
              <Icon
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? 'text-cyan-400' : 'text-zinc-500'
                }`}
              />
              <span className="max-w-full truncate text-[11px] font-medium md:text-[13px]">{meta.label}</span>
            </RouteLink>
          );
        })}
      </nav>

      <div className="hidden items-center md:flex md:pl-2">
        <button
          type="button"
          onClick={() => openSettingsModal('general')}
          aria-label={t.settings.navButtonLabel}
          title={t.settings.navButtonDesc}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-zinc-400 transition-all duration-150 hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 active:scale-[0.96]"
        >
          <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">{t.settings.navButtonLabel}</span>
        </button>
      </div>
    </aside>
  );
}
